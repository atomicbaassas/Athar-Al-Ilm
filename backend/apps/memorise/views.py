import logging
from datetime import datetime, timedelta, timezone

from django.conf import settings
from django.utils.dateparse import parse_datetime
from mongoengine.errors import NotUniqueError
from pymongo.errors import DuplicateKeyError
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.progress.models import activity_today, request_timezone
from .ayah_counts import AYAH_COUNTS
from .models import DAILY_GOALS, AyahMemory, MemorisePlan, ReviewLog

STATES = ('new', 'memorised', 'review')
logger = logging.getLogger(__name__)


def _bad(detail):
    return Response({'detail': detail}, status=status.HTTP_400_BAD_REQUEST)


def _body(request):
    return request.data if isinstance(request.data, dict) else {}


def _plan(user):
    def upsert():
        return MemorisePlan.objects(user=user).modify(
            upsert=True, new=True, set_on_insert__surahs=[], set_on_insert__daily_goal=2,
        )
    try:
        return upsert()
    except (DuplicateKeyError, NotUniqueError):
        return upsert()


def _summary(surah, states):
    """`states` maps ayah number to state for the marked ayat of one surah."""
    total = AYAH_COUNTS[surah - 1]
    known = [a for a, s in states.items() if s != 'new']
    return {
        'surah': surah,
        'total': total,
        'memorised': len(known),
        'review': sum(1 for s in states.values() if s == 'review'),
        'next_ayah': next((a for a in range(1, total + 1) if states.get(a, 'new') == 'new'), None),
    }


def _states(user, today, **where):
    result = {}
    for row in AyahMemory.objects(user=user, **where):
        result.setdefault(row.surah, {})[row.ayah] = row.state(today)
    return result


def _overview(request, plan):
    states = _states(request.user, activity_today(tz=request_timezone(request)), surah__in=plan.surahs)
    return Response({
        'daily_goal': plan.daily_goal,
        'surahs': [_summary(s, states.get(s, {})) for s in plan.surahs],
    })


def _log_review(user, row, was, state, changed_at, today, tz):
    """Add to the history if the accepted tap says whether the learner remembered the ayah.

    `row` is the record as it was before the tap.
    kept: a due ayah marked memorised ("Still know it?", or "Mark as memorised" after practice).
    forgot: the learner takes a memorised ayah back for revision ("Review today"), or
    takes the mark off a due one ("Not yet memorised"). Both are taps on the memorising grid.
    Nothing is recorded on the day of memorising (there was nothing to forget yet, and such
    taps are mostly undoing a mistake), and one forgetting is recorded only once, although
    the grid can show it as "Review today" and then "Not yet".
    """
    if (was, state) == ('review', 'memorised'):
        result = 'kept'
    elif (was, state) in (('memorised', 'review'), ('review', 'new')):
        result = 'forgot'
    else:
        return

    def day(stored):
        return activity_today(stored.replace(tzinfo=timezone.utc), tz)

    if day(row.memorised_at) >= today:
        return
    last = ReviewLog.objects(
        user=user, surah=row.surah, ayah=row.ayah, reviewed_at__gt=row.memorised_at,
    ).order_by('-reviewed_at').first()
    if result == 'forgot' and last and last.result == 'forgot':
        return
    since = max(filter(None, (row.memorised_at, row.last_reviewed_at, last and last.reviewed_at)))
    gaps = settings.MEMORISE_REVIEW_GAPS
    ReviewLog(
        user=user, surah=row.surah, ayah=row.ayah, reviewed_at=changed_at, result=result,
        days_since=(today - day(since)).days, gap=gaps[min(row.review_step or 0, len(gaps) - 1)],
    ).save()


def apply_mark(user, surah, ayah, state, changed_at, today, tz):
    """Store one mark unless a later change to the same ayah is already saved."""
    gaps = settings.MEMORISE_REVIEW_GAPS
    for _ in range(5):
        row = AyahMemory.objects(user=user, surah=surah, ayah=ayah).first()
        if row and row.changed_at.replace(tzinfo=timezone.utc) > changed_at:
            return
        fields = {'changed_at': changed_at}
        was = row.state(today) if row else 'new'
        if state == 'new':
            fields.update(memorised=False, memorised_at=None, last_reviewed_at=None, review_step=0, due_on=None)
        elif was == 'new':
            fields.update(memorised=True, memorised_at=changed_at, last_reviewed_at=None, review_step=0,
                          due_on=today if state == 'review' else today + timedelta(days=gaps[0]))
        elif state == 'review':
            fields.update(due_on=min(today, row.due_on or today))
        elif was == 'review':
            # Reviewed and still known: the next review moves one gap further out.
            step = min((row.review_step or 0) + 1, len(gaps) - 1)
            fields.update(last_reviewed_at=changed_at, review_step=step, due_on=today + timedelta(days=gaps[step]))
        if row is None:
            try:
                AyahMemory(user=user, surah=surah, ayah=ayah, **fields).save()
                return
            except (NotUniqueError, DuplicateKeyError):
                continue    # another device created it first
        # Only write over the row we read; otherwise read it again.
        if AyahMemory.objects(id=row.id, changed_at=row.changed_at).update_one(
            **{f'set__{k}': v for k, v in fields.items()}
        ):
            # The same tap sent again carries the same time: it is already in the history.
            if row.changed_at.replace(tzinfo=timezone.utc) != changed_at:
                try:
                    _log_review(user, row, was, state, changed_at, today, tz)
                except Exception:   # the history must never cost the learner their mark
                    logger.exception('Review history was not written.')
            return


class SignedIn(APIView):
    permission_classes = [IsAuthenticated]


class OverviewView(SignedIn):
    def get(self, request):
        return _overview(request, _plan(request.user))

    def patch(self, request):
        goal = _body(request).get('daily_goal')
        if isinstance(goal, bool) or goal not in DAILY_GOALS:
            return _bad('daily_goal must be 1, 2, 3 or 5.')
        plan = _plan(request.user)
        plan.modify(set__daily_goal=goal)
        return _overview(request, plan)


class SurahView(SignedIn):
    def get(self, request, surah):
        if not 1 <= surah <= 114:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        today = activity_today(tz=request_timezone(request))
        states = _states(request.user, today, surah=surah).get(surah, {})
        return Response({
            **_summary(surah, states),
            'daily_goal': _plan(request.user).daily_goal,
            'marks': {str(a): s for a, s in sorted(states.items()) if s != 'new'},
        })

    def put(self, request, surah):
        """Add the surah to the learner's list."""
        if not 1 <= surah <= 114:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        plan = _plan(request.user)
        plan.modify(add_to_set__surahs=surah)
        return _overview(request, plan)

    def delete(self, request, surah):
        """Take it off the list. The marks stay, so adding it again brings them back."""
        plan = _plan(request.user)
        plan.modify(pull__surahs=surah)
        return _overview(request, plan)

    def post(self, request, surah):
        """Save marks: {"marks": [{"ayah": 1, "state": "memorised", "changed_at": "..."}]}"""
        if not 1 <= surah <= 114:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        total = AYAH_COUNTS[surah - 1]
        marks = _body(request).get('marks')
        if not isinstance(marks, list) or not 1 <= len(marks) <= total:
            return _bad('marks must be a list.')
        now = datetime.now(timezone.utc)
        clean = []
        for mark in marks:
            ayah = mark.get('ayah') if isinstance(mark, dict) else None
            if not isinstance(ayah, int) or isinstance(ayah, bool) or not 1 <= ayah <= total:
                return _bad('Unknown ayah.')
            if mark.get('state') not in STATES:
                return _bad('state must be new, memorised or review.')
            try:
                changed_at = parse_datetime(str(mark.get('changed_at') or '')) or now
                if changed_at.tzinfo is None:
                    changed_at = changed_at.replace(tzinfo=timezone.utc)
                changed_at = changed_at.astimezone(timezone.utc)
            except (ValueError, OverflowError):
                return _bad('changed_at is not a date.')
            if changed_at.year < 2020:
                return _bad('changed_at is not a date.')
            # A device clock running ahead must not block later changes.
            clean.append((ayah, mark['state'], min(changed_at, now)))
        tz = request_timezone(request)
        for ayah, state, changed_at in clean:
            # Mongo keeps milliseconds; trim so stored and new values compare equal.
            changed_at = changed_at.replace(microsecond=changed_at.microsecond // 1000 * 1000)
            # The day of the tap counts, also when it is sent later.
            apply_mark(request.user, surah, ayah, state, changed_at, activity_today(changed_at, tz), tz)
        return self.get(request, surah)
