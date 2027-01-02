"""Compare today's fixed review gaps with FSRS on the history of reviews (ReviewLog).

Read-only: nothing is stored, no review date changes and no learner sees anything.
It prints totals only. FSRS is the `fsrs` package (MIT,
https://github.com/open-spaced-repetition/py-fsrs), imported inside the command so that
nothing a learner's request loads needs it.
"""
import math
from collections import Counter
from datetime import datetime, timedelta, timezone
from importlib.metadata import version
from itertools import groupby

from django.conf import settings
from django.core.management.base import BaseCommand

from apps.memorise.models import ReviewLog

MIN_REVIEWS, MIN_LEARNERS = 400, 20
NEW_FOR_DAYS = 30       # how long after memorising an ayah still counts as new
LONGEST_NEW_WAIT = 7    # the plan: FSRS may not leave a new ayah longer than this
SUREST = 0.99           # so that one surprise at "100%" cannot make the log loss infinite
START = datetime(2000, 1, 1, tzinfo=timezone.utc)    # only the days between reviews matter


def _histories():
    """Each learner's rows for one ayah, in time order. Read with pymongo: a mongoengine
    query creates missing indexes first, and this command must write nothing."""
    rows = ReviewLog._get_db()[ReviewLog._get_collection_name()].find().sort(
        [('user', 1), ('surah', 1), ('ayah', 1), ('reviewed_at', 1)])
    return groupby(rows, key=lambda r: (r['user'], r['surah'], r['ayah']))


def _replay(fsrs, scheduler, rows):
    """Give FSRS one ayah's history.

    Returns the reviews as (days since, predicted chance, planned gap, kept), and the
    waits FSRS would have set while the ayah was new (none if the ayah was memorised
    before the history began).
    """
    def review(card, kept, when):
        return scheduler.review_card(card, fsrs.Rating.Good if kept else fsrs.Rating.Again, when)[0]

    card, now, previous, memorised = None, START, None, None
    reviews, waits = [], []
    for row in rows:
        # No review since memorising: the app is on its first gap.
        first_gap = row['gap'] == settings.MEMORISE_REVIEW_GAPS[0]
        # Calendar days differ from the real time between two taps by less than one day. A
        # whole day more than days_since means the ayah was memorised again in between.
        again = previous and first_gap and (
            (row['reviewed_at'] - previous) / timedelta(days=1) - row['days_since'] >= 1)
        if previous is None or again:    # the app starts the gaps again, so FSRS starts again
            card = review(fsrs.Card(card_id=1), True, now)
            if first_gap:
                memorised = now
                waits.append((card.due - now).days)
        now += timedelta(days=row['days_since'])
        kept = row['result'] == 'kept'
        reviews.append((row['days_since'], scheduler.get_card_retrievability(card, now), row['gap'], kept))
        card = review(card, kept, now)
        if memorised and (now - memorised).days < NEW_FOR_DAYS:
            waits.append((card.due - now).days)
        previous = row['reviewed_at']
    return reviews, waits


def _others_kept(reviews):
    """For each (learner, gap, kept): the share kept at that gap by the other learners."""
    total, kept_at, own, own_kept = Counter(), Counter(), Counter(), Counter()
    for learner, gap, kept in reviews:
        for key in (gap, None):    # None: at any gap
            total[key] += 1
            kept_at[key] += kept
            own[learner, key] += 1
            own_kept[learner, key] += kept
    shares = []
    for learner, gap, _ in reviews:
        key = gap if total[gap] > own[learner, gap] else None    # nobody else was at this gap
        shares.append((kept_at[key] - own_kept[learner, key]) / (total[key] - own[learner, key]))
    return shares


def _log_loss(predictions, outcomes):
    losses = []
    for chance, kept in zip(predictions, outcomes):
        chance = min(max(chance, 1 - SUREST), SUREST)
        losses.append(-math.log(chance if kept else 1 - chance))
    return sum(losses) / len(losses)


def _calibration(predictions, outcomes):
    total, kept_in = Counter(), Counter()
    for chance, kept in zip(predictions, outcomes):
        band = min(int(chance * 10), 9)
        total[band] += 1
        kept_in[band] += kept
    return [f'  predicted {band * 10}-{band * 10 + 10}%: kept {kept_in[band]} of {total[band]}'
            for band in sorted(total, reverse=True)]


class Command(BaseCommand):
    help = 'Compare the fixed review gaps with FSRS on the review history. Reads only; prints totals.'

    def handle(self, *args, **options):
        import fsrs

        # The default settings, but the same result every run and whole days only.
        scheduler = fsrs.Scheduler(learning_steps=(), relearning_steps=(), enable_fuzzing=False)
        reviews, predicted = [], []    # (learner, gap, kept) and FSRS's chance, side by side
        ayat = same_day = began_before = first_wait = 0
        new_waits = []                 # the longest wait of each newly memorised ayah
        for (learner, _, _), rows in _histories():
            rows = list(rows)
            began_before += rows[0]['gap'] > settings.MEMORISE_REVIEW_GAPS[0]
            replayed, waits = _replay(fsrs, scheduler, rows)
            compared = 0
            for days_since, chance, gap, kept in replayed:
                if not days_since:    # a second tap the same day says nothing about forgetting
                    same_day += 1
                    continue
                compared += 1
                reviews.append((learner, gap, kept))
                predicted.append(chance)
            ayat += bool(compared)
            if waits:
                first_wait = waits[0]    # the same for every ayah: each starts with one Good
                new_waits.append(max(waits))
        learners = len({learner for learner, _, _ in reviews})

        lines = [
            f'Review timing: the fixed gaps and FSRS (fsrs {version("fsrs")}, default settings, '
            'no fuzzing, no short steps)',
            '',
            f'Learners: {learners}',
            f'Ayat (counted once for each learner): {ayat}',
            f'Reviews compared: {len(reviews)}',
            f'Same-day reviews, replayed but not compared: {same_day}',
            f'Ayat with reviews from before the history began: {began_before}',
            '',
        ]
        if len(reviews) < MIN_REVIEWS or learners < MIN_LEARNERS:
            lines.append(f'Too early to compare: it takes at least {MIN_REVIEWS} reviews '
                         f'from at least {MIN_LEARNERS} learners.')
        else:
            outcomes = [kept for _, _, kept in reviews]
            fixed = _others_kept(reviews)
            fsrs_loss, fixed_loss = _log_loss(predicted, outcomes), _log_loss(fixed, outcomes)
            lines += [
                f'Log loss (lower is better; no prediction counts as surer than {SUREST:.0%})',
                f'  FSRS: {fsrs_loss:.3f}',
                f'  Fixed gaps: {fixed_loss:.3f}',
                '  (for the fixed gaps: the share the other learners kept at the same gap)',
                'FSRS predicted better than the fixed gaps.' if fsrs_loss < fixed_loss
                else 'The fixed gaps predicted at least as well as FSRS.',
                '',
                'FSRS calibration', *_calibration(predicted, outcomes),
                'Fixed gaps calibration', *_calibration(fixed, outcomes),
                '',
                f'Newly memorised ayat (waits FSRS would have set in the first {NEW_FOR_DAYS} days)',
            ]
            if new_waits:
                longer = sum(wait > LONGEST_NEW_WAIT for wait in new_waits)
                lines += [
                    f'  Right after memorising, FSRS would wait {first_wait} days, the same for every ayah.',
                    f'  Longest wait: {max(new_waits)} days',
                    f'  Would at some point wait more than {LONGEST_NEW_WAIT} days: '
                    f'{longer} of {len(new_waits)} ayat',
                ]
            else:
                lines.append('  None yet.')
        lines += ['', 'A qualified teacher decides. The history leans towards "kept": '
                      'a forgotten ayah that is never tapped is not recorded.']
        self.stdout.write('\n'.join(lines))
