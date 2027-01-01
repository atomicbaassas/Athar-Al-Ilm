from datetime import datetime, timedelta, timezone

import pytest
from rest_framework.test import APIClient

from apps.analytics.models import VitalDaily
from apps.users.models import User
from apps.users.utils import generate_tokens

SEND = '/api/v1/analytics/vitals/'
READ = '/api/v1/analytics/admin/vitals/'


@pytest.fixture(autouse=True)
def _clean():
    VitalDaily.objects.delete()
    yield
    VitalDaily.objects.delete()


@pytest.fixture
def client():
    return APIClient()


def _user(role):
    email = f'vitals-{role}@example.com'
    User.objects(email=email).delete()
    u = User(email=email, username=f'vitals{role}', role=role, is_verified=True)
    u.set_password('strongpass123')
    return u.save()


def _bearer(user):
    return f"Bearer {generate_tokens(user)['access']}"


def _send(client, **body):
    return client.post(SEND, {'page': 'home', 'device': 'phone', 'lcp': 1200, 'inp': None, 'cls': None, **body}, format='json')


def _read(client, query=''):
    client.credentials(HTTP_AUTHORIZATION=_bearer(_user('admin')))
    r = client.get(READ + query)
    assert r.status_code == 200
    return {(row['page'], row['device']): row for row in r.data['results']}


class TestSend:
    def test_stores_daily_totals_and_nothing_else(self, client):
        assert _send(client, lcp=1200, cls=0.05, url='/lesson/x', user='u1').status_code == 204
        assert _send(client, lcp=1200).status_code == 204
        docs = list(VitalDaily._get_collection().find({}, {'_id': 0}))
        today = datetime.now(timezone.utc).date().isoformat()
        assert sorted(d['metric'] for d in docs) == ['cls', 'lcp']
        lcp = next(d for d in docs if d['metric'] == 'lcp')
        assert set(lcp) == {'date', 'page', 'device', 'metric', 'buckets'}
        assert (lcp['date'], lcp['page'], lcp['device']) == (today, 'home', 'phone')
        assert list(lcp['buckets'].values()) == [2]

    def test_the_daily_total_is_unique(self):
        indexes = VitalDaily._get_collection().index_information().values()
        assert any(i.get('unique') and [k for k, _ in i['key']] == ['date', 'page', 'device', 'metric'] for i in indexes)

    def test_authentication_is_never_read(self, client):
        client.credentials(HTTP_AUTHORIZATION='Bearer not-a-token')
        assert _send(client).status_code == 204

    @pytest.mark.parametrize('body', [
        {'page': '/lesson/x'}, {'page': None}, {'page': ['home']}, {'device': 'tv'},
        {'lcp': None}, {'lcp': -1}, {'lcp': '1200'}, {'lcp': True}, {'lcp': 60001}, {'lcp': 10 ** 400},
        {'inp': 60001}, {'cls': 11}, {'cls': {}},
    ])
    def test_rejects_bad_bodies(self, client, body):
        assert _send(client, **body).status_code == 400
        assert VitalDaily.objects.count() == 0

    @pytest.mark.parametrize('raw', ['[1]', '"x"', 'null', '{', '{"page":"home","device":"phone","lcp":1e999}',
                                     '{"page":"home","device":"phone","lcp":NaN}'])
    def test_rejects_bad_json(self, client, raw):
        assert client.post(SEND, raw, content_type='application/json').status_code == 400
        assert VitalDaily.objects.count() == 0

    def test_is_throttled(self, client):
        codes = [_send(client).status_code for _ in range(11)]
        assert codes == [204] * 10 + [429]


class TestRead:
    def test_admin_guard(self, client):
        assert client.get(READ).status_code in (401, 403)
        client.credentials(HTTP_AUTHORIZATION=_bearer(_user('student')))
        assert client.get(READ).status_code == 403

    def test_75th_percentile_by_page_and_overall(self, client):
        for lcp in (1000, 2000, 2500):
            _send(client, page='home', lcp=lcp, inp=200, cls=0.1)
        _send(client, page='quran', lcp=9000)
        _send(client, device='desktop', lcp=2501)
        rows = _read(client)
        assert rows['home', 'phone']['lcp'] == {'p75': 2500, 'count': 3}
        assert rows['home', 'phone']['inp'] == {'p75': 200, 'count': 3}
        assert rows['home', 'phone']['cls'] == {'p75': 0.1, 'count': 3}
        assert rows['quran', 'phone']['lcp'] == {'p75': 9000, 'count': 1}
        assert rows['quran', 'phone']['inp'] == {'p75': None, 'count': 0}
        # 1000, 2000, 2500, 9000: the third of four.
        assert rows['all', 'phone']['lcp'] == {'p75': 2500, 'count': 4}
        # Above the target stays above it.
        assert rows['all', 'desktop']['lcp'] == {'p75': 2600, 'count': 1}

    def test_days_window(self, client):
        old = (datetime.now(timezone.utc).date() - timedelta(days=28)).isoformat()
        VitalDaily._get_collection().insert_one(
            {'date': old, 'page': 'home', 'device': 'phone', 'metric': 'lcp', 'buckets': {'0': 1}})
        assert _read(client) == {}
        assert _read(client, '?days=29')['home', 'phone']['lcp']['count'] == 1
