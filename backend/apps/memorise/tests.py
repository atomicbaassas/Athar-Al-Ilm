from datetime import datetime, timedelta, timezone

import pytest
from django.conf import settings
from rest_framework.test import APIClient

from apps.progress.models import SavedHadith, UserProgress, activity_today
from apps.users.models import User
from apps.users.utils import generate_tokens
from .ayah_counts import AYAH_COUNTS
from .models import AyahMemory, MemorisePlan, ReviewLog
from .views import apply_mark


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
        for model in (AyahMemory, MemorisePlan, ReviewLog, SavedHadith, UserProgress):
            model.objects(user=user).delete()
        user.delete()


def _mark(client, surah, ayah, state, at=None, **headers):
    at = at or datetime.now(timezone.utc)
    return client.post(f'/api/v1/memorise/{surah}/', {
        'marks': [{'ayah': ayah, 'state': state, 'changed_at': at.isoformat()}],
    }, format='json', **headers)


def _at(day, hour=9, minute=0):
    return datetime(2026, 3, day, hour, minute, tzinfo=timezone.utc)


def _history(user):
    return [(r.ayah, r.result, r.days_since, r.gap)
            for r in ReviewLog.objects(user=user).order_by('reviewed_at', 'ayah')]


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


def test_history_keeps_kept_and_forgot_with_days_and_planned_gap(learners):
    user, client = learners[0]
    _mark(client, 78, 1, 'memorised', _at(1))
    _mark(client, 78, 1, 'memorised', _at(2))   # due: still known
    _mark(client, 78, 1, 'memorised', _at(7))   # two days late
    _mark(client, 78, 1, 'review', _at(8))      # not due: the learner asks to revise it
    _mark(client, 78, 1, 'memorised', _at(10))  # the plan itself does not change for the history
    assert _history(user) == [(1, 'kept', 1, 1), (1, 'kept', 5, 3), (1, 'forgot', 1, 7), (1, 'kept', 2, 7)]
    first = ReviewLog.objects(user=user).order_by('reviewed_at').first()
    assert (first.surah, first.reviewed_at.replace(tzinfo=timezone.utc)) == (78, _at(2))


def test_history_a_due_ayah_unmarked_is_forgot(learners):
    user, client = learners[0]
    _mark(client, 78, 2, 'memorised', _at(1))
    assert _mark(client, 78, 2, 'new', _at(4)).json()['marks'] == {}
    assert _history(user) == [(2, 'forgot', 3, 1)]


def test_history_skips_taps_that_say_nothing_about_remembering(learners):
    user, client = learners[0]
    _mark(client, 78, 3, 'memorised', _at(1))        # first memorising
    # Stepping round the grid on the day of memorising undoes a tap; nothing was forgotten.
    _mark(client, 78, 3, 'review', _at(1, 10))
    _mark(client, 78, 3, 'memorised', _at(1, 11))    # and neither is this a review
    _mark(client, 78, 3, 'review', _at(1, 12))
    _mark(client, 78, 3, 'new', _at(1, 13))
    _mark(client, 78, 4, 'memorised', _at(5))
    _mark(client, 78, 4, 'memorised', _at(5, 10))    # not due
    _mark(client, 78, 5, 'new', _at(5))              # never memorised
    _mark(client, 78, 6, 'memorised', _at(5))
    _mark(client, 78, 6, 'new', _at(5, 10))
    assert _history(user) == []


def test_history_records_one_forgetting_once(learners):
    user, client = learners[0]
    _mark(client, 78, 7, 'memorised', _at(1))
    _mark(client, 78, 7, 'memorised', _at(2))
    _mark(client, 78, 7, 'review', _at(3))
    _mark(client, 78, 7, 'new', _at(3, 10))      # the same grid tile, tapped on
    assert _history(user) == [(7, 'kept', 1, 1), (7, 'forgot', 1, 3)]
    # Memorised afresh, it can be forgotten afresh.
    _mark(client, 78, 7, 'memorised', _at(4))
    _mark(client, 78, 7, 'new', _at(6))
    assert _history(user)[2:] == [(7, 'forgot', 2, 1)]


def test_history_same_tap_sent_twice_gives_one_row(learners):
    user, client = learners[0]
    _mark(client, 78, 8, 'memorised', _at(1))
    _mark(client, 78, 8, 'memorised', _at(1, 22))    # the ayah is due on the 2nd
    for zone in ('UTC', 'Pacific/Kiritimati', 'Pacific/Kiritimati'):
        _mark(client, 78, 8, 'memorised', _at(2), HTTP_X_TIMEZONE=zone)
    assert _history(user) == [(8, 'kept', 1, 1)]
    _mark(client, 78, 8, 'review', _at(3))      # due on the 5th
    _mark(client, 78, 8, 'review', _at(3))
    assert [r[1] for r in _history(user)] == ['kept', 'forgot']


def test_history_ignores_a_refused_older_change(learners):
    user, client = learners[0]
    _mark(client, 78, 9, 'memorised', _at(1))
    _mark(client, 78, 9, 'memorised', _at(5))
    _mark(client, 78, 9, 'new', _at(4))
    _mark(client, 78, 9, 'review', _at(3))
    assert _history(user) == [(9, 'kept', 4, 1)]


@pytest.mark.parametrize('other_minute', [1, 59])    # the other device tapped before us, or after
def test_history_two_devices_at_once_give_one_row(learners, monkeypatch, other_minute):
    user, client = learners[0]
    _mark(client, 78, 10, 'memorised', _at(1))
    real_state = AyahMemory.state

    def other_device_saves_between_our_read_and_write(row, today):
        monkeypatch.setattr(AyahMemory, 'state', real_state)
        apply_mark(user, 78, 10, 'memorised', _at(3, 9, other_minute), _at(3).date(), timezone.utc)
        return real_state(row, today)

    monkeypatch.setattr(AyahMemory, 'state', other_device_saves_between_our_read_and_write)
    _mark(client, 78, 10, 'memorised', _at(3, 9, 30))
    assert _history(user) == [(10, 'kept', 2, 1)]


def test_history_failure_leaves_the_mark_saved(learners, monkeypatch):
    user, client = learners[0]
    _mark(client, 78, 11, 'memorised', _at(1))

    def broken(*args, **kwargs):
        raise RuntimeError('history is down')

    monkeypatch.setattr(ReviewLog, 'save', broken)
    response = _mark(client, 78, 11, 'memorised', _at(2))
    assert response.status_code == 200
    row = AyahMemory.objects(user=user, surah=78, ayah=11).first()
    assert row.review_step == 1 and row.last_reviewed_at
    assert _history(user) == []


@pytest.mark.parametrize('zone, rows', [
    ('Africa/Dar_es_Salaam', [(12, 'kept', 1, 1), (13, 'forgot', 1, 1)]),    # midnight passed here
    ('UTC', []),                                                             # but not here
])
def test_history_days_are_the_learners_calendar_days(learners, zone, rows):
    user, client = learners[0]
    for ayah, later in ((12, 'memorised'), (13, 'new')):
        _mark(client, 78, ayah, 'memorised', _at(10, 20, 59), HTTP_X_TIMEZONE=zone)
        _mark(client, 78, ayah, later, _at(10, 21, 1), HTTP_X_TIMEZONE=zone)
    assert sorted(_history(user)) == rows
