"""The silent comparison of review timing, on made-up histories worked out by hand.

With FSRS's default settings the first memorising gives a stability of 2.3065 days, so a
first review one day later is predicted at 94.7% and two days later at 90.9%. The next
wait after keeping it is then 7 days (reviewed after one day) or 11 days (after two).
"""
import io
import re
from datetime import datetime, timedelta

import pytest
from bson import ObjectId
from django.core.management import call_command

from apps.users.models import User
from .models import ReviewLog

START = datetime(2026, 1, 1, 9)
ONCE = ((1, 'kept', 1, 1),)    # (days after memorising, result, days since, planned gap)


@pytest.fixture(autouse=True)
def _empty_history():
    ReviewLog.objects.delete()
    yield
    ReviewLog.objects.delete()


def _add(user, ayah, reviews, hours=None):
    ReviewLog.objects.insert([
        ReviewLog(user=user, surah=78, ayah=ayah, result=result, days_since=since, gap=gap,
                  reviewed_at=START + timedelta(days=day, hours=hours[i] if hours else 0))
        for i, (day, result, since, gap) in enumerate(reviews)
    ])


def _many(reviews=ONCE, learners=20, ayat=20, first_ayah=1, hours=None, users=None):
    users = users or [ObjectId() for _ in range(learners)]
    for user in users:
        for ayah in range(first_ayah, first_ayah + ayat):
            _add(user, ayah, reviews, hours)
    return users


def _report():
    out = io.StringIO()
    call_command('compare_review_timing', stdout=out)
    return out.getvalue()


def _database():
    db = ReviewLog._get_db()
    return {name: (sorted(map(repr, db[name].find())), sorted(db[name].index_information()))
            for name in db.list_collection_names()}


@pytest.mark.parametrize('learners, ayat, extra', [(0, 0, 0), (19, 22, 0), (20, 19, 19)])
def test_too_little_data_gives_counts_and_no_verdict(learners, ayat, extra):
    users = _many(learners=learners, ayat=ayat) if learners else []
    for user in users[:extra]:    # 399 reviews from 20 learners
        _add(user, 100, ONCE)
    report = _report()
    assert f'Learners: {learners}\n' in report
    assert f'Reviews compared: {learners * ayat + extra}\n' in report
    assert 'Too early to compare' in report
    for word in ('log loss', 'calibration', 'predicted', 'wait'):
        assert word not in report.lower()
    assert 'qualified teacher decides' in report.splitlines()[-1]


def test_a_learner_who_always_keeps():
    _many()
    report = _report()
    assert 'Learners: 20\n' in report
    assert 'Ayat (counted once for each learner): 400\n' in report
    assert 'Reviews compared: 400\n' in report
    assert 'FSRS: 0.055\n' in report          # -ln(0.947)
    assert 'Fixed gaps: 0.010\n' in report    # the others kept all; never surer than 99%
    assert 'The fixed gaps predicted at least as well as FSRS.' in report
    assert report.count('predicted 90-100%: kept 400 of 400') == 2
    assert 'Right after memorising, FSRS would wait 2 days' in report
    assert 'Longest wait: 7 days\n' in report
    assert 'more than 7 days: 0 of 400 ayat' in report
    last = report.splitlines()[-1]
    assert 'qualified teacher decides' in last and 'leans towards "kept"' in last


def test_a_learner_who_forgets():
    _many(((1, 'forgot', 1, 1),))
    report = _report()
    assert 'FSRS: 2.935\n' in report          # -ln(1 - 0.947)
    assert 'Fixed gaps: 0.010\n' in report
    assert 'predicted 90-100%: kept 0 of 400' in report
    assert 'predicted 0-10%: kept 0 of 400' in report
    assert 'Longest wait: 2 days\n' in report    # forgot: back the next day


def test_the_yardstick_leaves_out_the_learners_own_reviews():
    _many(((1, 'forgot', 1, 1),), learners=1)
    _many(learners=19)
    report = _report()
    # The one who forgets is predicted from the others (100%, so 99%): 20 x -ln(0.01).
    # Each of the others is predicted 360 of 380: 380 x -ln(0.947). Together / 400 = 0.282.
    # With the learner's own reviews left in it would be 0.199.
    assert 'Fixed gaps: 0.282\n' in report


def test_ayat_that_would_wait_more_than_seven_days():
    users = _many(ayat=10)
    _many(((2, 'kept', 2, 1),), ayat=10, first_ayah=11, users=users)
    report = _report()
    assert 'Longest wait: 11 days\n' in report
    assert 'more than 7 days: 200 of 400 ayat' in report


def test_waits_after_the_first_thirty_days_are_not_a_new_ayahs():
    _many(((2, 'kept', 2, 1), (42, 'kept', 40, 3)))
    assert 'Longest wait: 11 days\n' in _report()


def test_an_ayah_memorised_before_the_history_began_is_not_newly_memorised():
    users = _many()
    _many(((20, 'kept', 20, 14),), ayat=1, first_ayah=50, users=users)
    report = _report()
    assert 'Ayat with reviews from before the history began: 20\n' in report
    assert 'Reviews compared: 420\n' in report
    assert 'of 400 ayat' in report and 'Longest wait: 7 days\n' in report


def test_memorising_again_starts_from_the_new_day():
    # Forgotten on day 2, memorised again on day 30, kept a day later.
    _many(((1, 'kept', 1, 1), (2, 'forgot', 1, 3), (31, 'kept', 1, 1)))
    report = _report()
    # All three are predicted from one day's absence. Counted from day 2, the third
    # would be 29 days and far below 80%.
    assert 'predicted 90-100%: kept 800 of 1200' in report
    assert 'predicted 80-90%' not in report and 'predicted 70-80%' not in report
    assert 'Longest wait: 7 days\n' in report    # the app starts the gaps again, and so does FSRS


def test_the_hour_of_the_tap_does_not_matter():
    reviews = ((1, 'kept', 1, 1), (2, 'forgot', 1, 3))
    users = _many(reviews)
    at_nine = _report()
    ReviewLog.objects.delete()
    # Just after midnight, then just before the next one: 47 hours, still one calendar day apart.
    _many(reviews, users=users, hours=(-9, 14))
    assert _report() == at_nine


def test_same_day_reviews_are_replayed_but_not_compared():
    _many(((1, 'kept', 1, 1), (1, 'forgot', 0, 3)), hours=(0, 1))
    report = _report()
    assert 'Reviews compared: 400\n' in report
    assert 'Same-day reviews, replayed but not compared: 400\n' in report
    assert 'Longest wait: 7 days\n' in report


def test_the_same_output_on_a_second_run():
    _many(((1, 'kept', 1, 1), (4, 'forgot', 3, 3), (6, 'kept', 2, 7), (20, 'kept', 14, 7)))
    assert _report() == _report()


def test_no_name_id_or_email_in_the_output():
    User.objects(email__startswith='trialsecret').delete()
    user = User(email='trialsecret@example.com', username='trialsecretname',
                full_name='Trial Secret Person', password_hash='x').save()
    try:
        users = _many(learners=19) + _many(learners=1, users=[user])
        report = _report()
        assert 'FSRS calibration' in report
        assert '@' not in report and 'secret' not in report.lower()
        assert not re.search(r'[0-9a-f]{24}', report)
        assert not any(str(getattr(u, 'id', u)) in report for u in users)
    finally:
        user.delete()


def test_nothing_is_written_to_the_database():
    _many()
    ReviewLog._get_collection().drop_indexes()    # a command that only reads must not rebuild them
    before = _database()
    _report()
    assert _database() == before
