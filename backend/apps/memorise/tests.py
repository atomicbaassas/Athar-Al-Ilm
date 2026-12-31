from datetime import datetime, timedelta, timezone

import pytest
from django.conf import settings
from rest_framework.test import APIClient

from apps.progress.models import SavedHadith, UserProgress, activity_today
from apps.users.models import User
from apps.users.utils import generate_tokens
from .ayah_counts import AYAH_COUNTS
from .models import AyahMemory, MemorisePlan


def _learner(name):
    User.objects(email=f'{name}@example.com').delete()
    user = User(email=f'{name}@example.com', username=name, is_verified=True)
    user.set_password('strongpass123')
    user.save()
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {generate_tokens(user)['access']}")
    return user, client


@pytest.fixture
def learners():
    pair = [_learner('memone'), _learner('memtwo')]
    yield pair
    for user, _ in pair:
        for model in (AyahMemory, MemorisePlan, SavedHadith, UserProgress):
            model.objects(user=user).delete()
        user.delete()


def _mark(client, surah, ayah, state, at=None):
    at = at or datetime.now(timezone.utc)
    return client.post(f'/api/v1/memorise/{surah}/', {
        'marks': [{'ayah': ayah, 'state': state, 'changed_at': at.isoformat()}],
    }, format='json')


def test_ayah_counts_add_up():
    assert len(AYAH_COUNTS) == 114
    assert sum(AYAH_COUNTS) == 6236
    assert AYAH_COUNTS[1] == 286


def test_signed_out_is_refused():
    assert APIClient().get('/api/v1/memorise/').status_code == 401
    assert APIClient().get('/api/v1/progress/saved-hadith/').status_code == 401


def test_added_surah_starts_empty_and_cycles_through_three_states(learners):
    _, client = learners[0]
    body = client.put('/api/v1/memorise/78/').json()
    assert body['surahs'] == [{'surah': 78, 'total': 40, 'memorised': 0, 'review': 0, 'next_ayah': 1}]
    assert client.put('/api/v1/memorise/115/').status_code == 404

    assert _mark(client, 78, 1, 'memorised').json()['marks'] == {'1': 'memorised'}
    review = _mark(client, 78, 1, 'review').json()
    assert (review['marks'], review['memorised'], review['review'], review['next_ayah']) == ({'1': 'review'}, 1, 1, 2)
    assert _mark(client, 78, 1, 'new').json()['marks'] == {}


def test_review_gaps_grow_then_stay_at_the_longest(learners):
    user, client = learners[0]
    _mark(client, 2, 286, 'memorised')
    row = AyahMemory.objects(user=user, surah=2, ayah=286).first()
    gaps = [(row.due_on - activity_today()).days]
    for _ in range(5):
        row.modify(set__due_on=activity_today())
        assert client.get('/api/v1/memorise/2/').json()['marks'] == {'286': 'review'}
        _mark(client, 2, 286, 'memorised')
        row.reload()
        gaps.append((row.due_on - activity_today()).days)
    assert gaps == [1, 3, 7, 14, 30, 30] == [*settings.MEMORISE_REVIEW_GAPS, 30]
    assert row.last_reviewed_at


def test_marking_memorised_twice_does_not_count_as_a_review(learners):
    user, client = learners[0]
    _mark(client, 78, 5, 'memorised')
    _mark(client, 78, 5, 'memorised')
    row = AyahMemory.objects(user=user, surah=78, ayah=5).first()
    assert row.review_step == 0 and (row.due_on - activity_today()).days == 1


def test_whole_of_al_baqarah(learners):
    _, client = learners[0]
    client.put('/api/v1/memorise/2/')
    marks = [{'ayah': a, 'state': 'memorised'} for a in range(1, 287)]
    body = client.post('/api/v1/memorise/2/', {'marks': marks}, format='json').json()
    assert (body['memorised'], body['total'], body['next_ayah']) == (286, 286, None)
    assert _mark(client, 2, 287, 'memorised').status_code == 400


def test_latest_change_wins_across_devices(learners):
    _, client = learners[0]
    now = datetime.now(timezone.utc)
    _mark(client, 78, 3, 'memorised', now - timedelta(minutes=1))
    late = _mark(client, 78, 3, 'new', now - timedelta(minutes=5))
    assert late.json()['marks'] == {'3': 'memorised'}
    # A clock running ahead cannot lock the ayah.
    _mark(client, 78, 3, 'review', now + timedelta(days=9))
    assert _mark(client, 78, 3, 'new').json()['marks'] == {}


def test_daily_goal(learners):
    _, client = learners[0]
    assert client.patch('/api/v1/memorise/', {'daily_goal': 5}, format='json').json()['daily_goal'] == 5
    for bad in (4, True, '2', None):
        assert client.patch('/api/v1/memorise/', {'daily_goal': bad}, format='json').status_code == 400


def test_review_day_follows_the_learners_zone(learners):
    user, client = learners[0]
    east, west = 'Pacific/Kiritimati', 'Pacific/Pago_Pago'    # always a different calendar day
    client.post('/api/v1/memorise/78/', {'marks': [{'ayah': 1, 'state': 'memorised'}]},
                format='json', HTTP_X_TIMEZONE=west)
    assert client.get('/api/v1/memorise/78/', HTTP_X_TIMEZONE=west).json()['review'] == 0
    assert client.get('/api/v1/memorise/78/', HTTP_X_TIMEZONE=east).json()['review'] == 1
    assert client.get('/api/v1/memorise/78/', HTTP_X_TIMEZONE='../etc/passwd').status_code == 200


def test_nobody_sees_another_learners_data(learners):
    (_, one), (_, two) = learners
    one.put('/api/v1/memorise/78/')
    _mark(one, 78, 1, 'memorised')
    one.put('/api/v1/progress/quran-position/', {'chapter': 2, 'verse': 142}, format='json')
    one.post('/api/v1/progress/saved-hadith/', {'items': [{'id': '1', 'title': 'Intentions'}]}, format='json')

    assert two.get('/api/v1/memorise/').json()['surahs'] == []
    assert two.get('/api/v1/memorise/78/').json()['marks'] == {}
    assert two.get('/api/v1/progress/').json()['quran_position'] is None
    assert two.get('/api/v1/progress/saved-hadith/').json() == []
    two.delete('/api/v1/progress/saved-hadith/?id=1')
    assert one.get('/api/v1/progress/saved-hadith/').json() == [{'id': '1', 'title': 'Intentions'}]


def test_saved_hadith_merge_keeps_order_and_removes(learners):
    _, client = learners[0]
    items = [{'id': 'b', 'title': 'B'}, {'id': 'a', 'title': 'A'}]
    url = '/api/v1/progress/saved-hadith/'
    assert client.post(url, {'items': items}, format='json').json() == items
    assert client.post(url, {'items': items}, format='json').json() == items
    assert client.delete(f'{url}?id=b').json() == items[1:]
    many = [{'id': str(n)} for n in range(300)]
    assert client.post(url, {'items': many}, format='json').status_code == 400


def test_quran_position_checks_the_ayah(learners):
    _, client = learners[0]
    url = '/api/v1/progress/quran-position/'
    assert client.put(url, {'chapter': 1, 'verse': 8}, format='json').status_code == 400
    client.put(url, {'chapter': 2, 'verse': 286}, format='json')
    body = client.get('/api/v1/progress/').json()
    assert body['quran_position'] == {'chapter': 2, 'verse': 286}
    assert body['week'] == [0] * 7


def test_late_sync_counts_from_the_day_of_the_tap(learners):
    user, client = learners[0]
    now = datetime.now(timezone.utc)
    _mark(client, 78, 7, 'memorised', now - timedelta(days=3))
    row = AyahMemory.objects(user=user, surah=78, ayah=7).first()
    assert (activity_today() - row.due_on).days == 2
    # Tapped again two days ago, before any later sync: one review, scheduled from that day.
    _mark(client, 78, 7, 'memorised', now - timedelta(days=2))
    row.reload()
    assert row.review_step == 1 and (row.due_on - activity_today()).days == 1


def test_malformed_input_is_refused_not_an_error(learners):
    _, client = learners[0]
    saved, quran = '/api/v1/progress/saved-hadith/', '/api/v1/progress/quran-position/'
    for method, url in ((client.patch, '/api/v1/memorise/'), (client.post, '/api/v1/memorise/78/'),
                        (client.post, saved), (client.put, quran)):
        assert method(url, [1], format='json').status_code == 400
    for bad in ('0001-01-01T00:00:00+05:00', '2026-13-40T00:00:00Z'):
        marks = [{'ayah': 1, 'state': 'new', 'changed_at': bad}]
        assert client.post('/api/v1/memorise/78/', {'marks': marks}, format='json').status_code == 400
    lone = client.post(saved, '{"items": [{"id": "9", "title": "\\ud800ok"}]}', content_type='application/json')
    assert lone.json() == [{'id': '9', 'title': 'ok'}]
