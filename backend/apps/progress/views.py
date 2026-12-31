import logging
from datetime import datetime, time, timedelta, timezone
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from mongoengine.errors import NotUniqueError
from pymongo.errors import DuplicateKeyError

from apps.lessons.models import Lesson
from apps.curriculum.models import Track, Subject
from apps.common.permissions import section_required
from apps.curriculum.visibility import lesson_is_visible_to
from apps.memorise.ayah_counts import AYAH_COUNTS
from .models import (
    LessonProgress, UserProgress, QuizAttempt, SavedHadith, activity_today, effective_streak, request_timezone,
)
from .completion import (
    track_is_complete, track_completion, completed_lesson_slugs, published_lesson_slugs,
)

logger = logging.getLogger(__name__)


def _retry_on_duplicate(write):
    """Concurrent first writes race on a unique index; the retry finds the winner's row."""
    try:
        return write()
    except (DuplicateKeyError, NotUniqueError):
        return write()


def _get_or_create_user_progress(user):
    now = datetime.now(timezone.utc)
    return _retry_on_duplicate(lambda: UserProgress.objects(user=user).modify(
        upsert=True,
        new=True,
        set_on_insert__enrolled_tracks=[],
        set_on_insert__updated_at=now,
    ))


def _valid_language(code):
    """Return code if it's a currently-enabled translation language, else ''."""
    code = (code or '').strip()
    if not code:
        return ''
    from apps.translations.models import TranslationSettings
    enabled = {l.code for l in TranslationSettings.get_solo().enabled_languages()}
    return code if code in enabled else ''


def _set_track_language(up, track_slug, code):
    """Store (or clear) the per-track reading language. Returns the stored value."""
    langs = dict(up.track_languages or {})
    valid = _valid_language(code)
    if valid:
        langs[track_slug] = valid
    else:
        langs.pop(track_slug, None)
    up.track_languages = langs
    return langs.get(track_slug, '')


class MarkCompleteView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, slug):
        lesson = Lesson.objects(slug=slug, status='published').first()
        if not lesson:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        if not lesson_is_visible_to(lesson, request.user):
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

        subject_slug = lesson.subject.slug
        track_slug = lesson.subject.track.slug if lesson.subject.track else ''

        # Atomic upsert: `prev` is the row before this request (None when it was created here).
        prev = _retry_on_duplicate(lambda: LessonProgress.objects(
            user=request.user, lesson=lesson,
        ).modify(
            upsert=True,
            new=False,
            set__completed=True,
            set__completed_at=datetime.now(timezone.utc),
            set_on_insert__lesson_slug=slug,
            set_on_insert__subject_slug=subject_slug,
            set_on_insert__track_slug=track_slug,
        ))
        already_done = bool(prev and prev.completed)

        if not already_done:
            up = _get_or_create_user_progress(request.user)
            up.update_streak(request_timezone(request))
            up.save()

        # Evaluate badge awards (track/lessons/streak criteria). Never let a
        # badge bug break completion — it's a no-op when the feature is off.
        try:
            from apps.badges.awards import evaluate_awards
            evaluate_awards(request.user)
        except Exception:
            logger.exception('badge evaluate_awards failed for user=%s lesson=%s', request.user.id, slug)

        # Evaluate email automation rules (lesson_completed always; also
        # track_completed the moment the last lesson in the track is done).
        # Never let an automation bug break completion.
        try:
            from apps.automations.engine import handle_trigger
            handle_trigger(request.user, 'lesson_completed', track_slug)
            if not already_done and track_slug and track_is_complete(request.user, track_slug):
                handle_trigger(request.user, 'track_completed', track_slug)
        except Exception:
            logger.exception('automation handle_trigger failed for user=%s lesson=%s', request.user.id, slug)

        return Response({'lesson_slug': slug, 'completed': True})


def _continue_target(user, last_lp, completed_set):
    """Where to resume after `last_lp`: the next uncompleted visible lesson in order,
    across the track's subjects. If nothing follows, the earliest uncompleted one."""
    last_lesson = last_lp.lesson
    if not lesson_is_visible_to(last_lesson, user):
        return None
    track = last_lesson.subject.track

    ordered = []
    for subj in Subject.objects(track=track, is_published=True).order_by('order'):
        for lesson in Lesson.objects(subject=subj, status='published').only('slug', 'title').order_by('order'):
            ordered.append((subj, lesson))

    pos = next((i for i, (_, l) in enumerate(ordered) if l.slug == last_lesson.slug), -1)
    target = (
        next(((s, l) for s, l in ordered[pos + 1:] if l.slug not in completed_set), None)
        or next(((s, l) for s, l in ordered if l.slug not in completed_set), None)
    )
    if not target:
        return None
    subj, lesson = target
    return {
        'lesson_slug': lesson.slug,
        'lesson_title': lesson.title,
        'subject_title': subj.title,
        'subject_slug': subj.slug,
        'track_slug': track.slug,
    }


def _week(user, tz):
    """Lessons finished on each day of the learner's current week, Monday first."""
    monday = activity_today(tz=tz)
    monday -= timedelta(days=monday.weekday())
    start = datetime.combine(monday, time.min, tz).astimezone(timezone.utc)
    days = [0] * 7
    for done_at in LessonProgress.objects(user=user, completed=True, completed_at__gte=start).scalar('completed_at'):
        index = (activity_today(done_at.replace(tzinfo=timezone.utc), tz) - monday).days
        if 0 <= index < 7:
            days[index] += 1
    return days


def _body(request):
    return request.data if isinstance(request.data, dict) else {}


def _clean_text(value, limit):
    """Plain text the database can store; lone surrogates cannot be encoded."""
    return str(value or '').encode('utf-8', 'ignore').decode()[:limit]


class QuranPositionView(APIView):
    permission_classes = [IsAuthenticated]

    def put(self, request):
        chapter, verse = _body(request).get('chapter'), _body(request).get('verse')
        if not all(isinstance(n, int) and not isinstance(n, bool) for n in (chapter, verse)) \
                or not 1 <= chapter <= 114 or not 1 <= verse <= AYAH_COUNTS[chapter - 1]:
            return Response({'detail': 'Unknown ayah.'}, status=status.HTTP_400_BAD_REQUEST)
        _get_or_create_user_progress(request.user).modify(set__quran_surah=chapter, set__quran_ayah=verse)
        return Response({'chapter': chapter, 'verse': verse})


class SavedHadithView(APIView):
    """The learner's saved hadith. POST adds a list, so a device can hand over what it saved before login."""
    permission_classes = [IsAuthenticated]
    MAX_SAVED = 300

    def get(self, request):
        rows = SavedHadith.objects(user=request.user).order_by('-saved_at')[:self.MAX_SAVED]
        return Response([{'id': r.ref, 'title': r.title} for r in rows])

    def post(self, request):
        items = _body(request).get('items')
        if not isinstance(items, list) or not 1 <= len(items) <= self.MAX_SAVED:
            return Response({'detail': 'items must be a list.'}, status=status.HTTP_400_BAD_REQUEST)
        clean = []
        for item in items:
            ref = _clean_text(item.get('id'), 81) if isinstance(item, dict) else ''
            if not ref or len(ref) > 80:
                return Response({'detail': 'Every item needs an id.'}, status=status.HTTP_400_BAD_REQUEST)
            clean.append((ref, _clean_text(item.get('title'), 500)))
        known = set(SavedHadith.objects(user=request.user).scalar('ref'))
        new = {ref for ref, _ in clean} - known
        if new and len(known) + len(new) > self.MAX_SAVED:
            return Response({'detail': f'You can save up to {self.MAX_SAVED} hadith.'},
                            status=status.HTTP_400_BAD_REQUEST)
        now = datetime.now(timezone.utc)
        for i, (ref, title) in enumerate(clean):
            # The list is newest first; keep that order.
            _retry_on_duplicate(lambda: SavedHadith.objects(user=request.user, ref=ref).modify(
                upsert=True, set__title=title, set_on_insert__saved_at=now - timedelta(milliseconds=i),
            ))
        return self.get(request)

    def delete(self, request):
        SavedHadith.objects(user=request.user, ref=str(request.query_params.get('id', ''))).delete()
        return self.get(request)


class UserProgressView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        tz = request_timezone(request)
        completed_slugs = sorted(completed_lesson_slugs(request.user))

        up = UserProgress.objects(user=request.user).first()

        enrolled_tracks = []
        track_languages = {}
        current_streak = 0
        longest_streak = 0
        last_activity = None

        if up:
            enrolled_tracks = up.enrolled_tracks or []
            track_languages = up.track_languages or {}
            current_streak = effective_streak(up, tz)
            longest_streak = up.longest_streak_days or 0
            last_activity = up.last_activity_date.isoformat() if up.last_activity_date else None

        continue_learning = None
        last_lp = LessonProgress.objects(
            user=request.user, completed=True
        ).order_by('-completed_at').first()

        if last_lp:
            try:
                continue_learning = _continue_target(request.user, last_lp, set(completed_slugs))
            except Exception:
                pass

        return Response({
            'completed_lessons': completed_slugs,
            'total_lessons_completed': len(completed_slugs),
            'enrolled_tracks': enrolled_tracks,
            'track_languages': track_languages,
            'current_streak_days': current_streak,
            'longest_streak_days': longest_streak,
            'last_activity': last_activity,
            'week': _week(request.user, tz),
            'quran_position': (
                {'chapter': up.quran_surah, 'verse': up.quran_ayah or 1} if up and up.quran_surah else None
            ),
            'continue_learning': continue_learning,
        })


class EnrollTrackView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, track_slug):
        track = Track.objects(slug=track_slug, is_published=True).first()
        if not track or not track.is_visible_to(request.user):
            return Response({'detail': 'Track not found.'}, status=status.HTTP_404_NOT_FOUND)

        up = _get_or_create_user_progress(request.user)
        if track_slug not in up.enrolled_tracks:
            up.enrolled_tracks.append(track_slug)

        language = ''
        if 'language' in request.data:
            language = _set_track_language(up, track_slug, request.data.get('language'))

        up.updated_at = datetime.now(timezone.utc)
        up.save()

        # "Track started" automation trigger (e.g. a delayed "keep going"
        # reminder if it's still incomplete). Never breaks enrollment.
        try:
            from apps.automations.engine import handle_trigger
            handle_trigger(request.user, 'track_started', track_slug)
        except Exception:
            pass

        return Response({'enrolled': True, 'track_slug': track_slug, 'language': language})

    def delete(self, request, track_slug):
        up = UserProgress.objects(user=request.user).first()
        if up and track_slug in up.enrolled_tracks:
            up.enrolled_tracks.remove(track_slug)
            up.updated_at = datetime.now(timezone.utc)
            up.save()
        return Response({'enrolled': False, 'track_slug': track_slug})


class SetTrackLanguageView(APIView):
    """Change the reading language for a track (the lesson-page switcher)."""
    permission_classes = [IsAuthenticated]

    def post(self, request, track_slug):
        up = _get_or_create_user_progress(request.user)
        language = _set_track_language(up, track_slug, request.data.get('language'))
        up.updated_at = datetime.now(timezone.utc)
        up.save()
        return Response({'track_slug': track_slug, 'language': language})


class TrackProgressView(APIView):
    """Completion breakdown for one enrolled track."""
    permission_classes = [IsAuthenticated]

    def get(self, request, track_slug):
        track = Track.objects(slug=track_slug, is_published=True).first()
        if not track or not track.is_visible_to(request.user):
            return Response({'detail': 'Track not found.'}, status=status.HTTP_404_NOT_FOUND)

        subjects = Subject.objects(track=track, is_published=True).order_by('order')

        # Use all completed lesson slugs for the user (not filtered by track_slug,
        # because track_slug may have been empty when older records were created).
        all_completed = set(
            LessonProgress.objects(
                user=request.user, completed=True
            ).scalar('lesson_slug')
        )

        total_all = 0
        completed_all = 0
        subjects_data = []

        for subj in subjects:
            lessons = list(Lesson.objects(subject=subj, status='published').scalar('slug'))
            total = len(lessons)
            done = sum(1 for s in lessons if s in all_completed)
            total_all += total
            completed_all += done
            subjects_data.append({
                'subject_slug': subj.slug,
                'subject_title': subj.title,
                'total_lessons': total,
                'completed_lessons': done,
                'percent': round(done / total * 100) if total else 0,
            })

        return Response({
            'track_slug': track_slug,
            'track_title': track.title,
            'total_lessons': total_all,
            'completed_lessons': completed_all,
            'percent': round(completed_all / total_all * 100) if total_all else 0,
            'subjects': subjects_data,
        })


class TracksProgressView(APIView):
    """Bulk completion % for every published track, for the current learner —
    powers /learn's green-badge + sort-to-bottom without an API call per track."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        result = {}
        for track in Track.objects(is_published=True).only(
            'slug', 'is_published', 'audience', 'allowed_user_ids',
        ):
            if not track.is_visible_to(request.user):
                continue
            done, total = track_completion(request.user, track.slug)
            result[track.slug] = round(done / total * 100) if total else 0
        return Response(result)


def _visible_lesson(slug, user):
    """The published lesson `user` may see, else None (missing and hidden look the same)."""
    lesson = Lesson.objects(slug=slug, status='published').first()
    if not lesson or not lesson_is_visible_to(lesson, user):
        return None
    return lesson


def _json_int(value):
    """Integers from JSON only; bools and strings are rejected."""
    return value if isinstance(value, int) and not isinstance(value, bool) else None


class QuizAnswerView(APIView):
    """GET: the current user's saved quiz answers for a lesson.
    POST: save (replace) one answer for a quiz block and grade it server-side."""
    permission_classes = [IsAuthenticated]

    def get(self, request, slug):
        lesson = _visible_lesson(slug, request.user)
        if not lesson:
            return Response({'detail': 'Lesson not found.'}, status=status.HTTP_404_NOT_FOUND)

        attempts = QuizAttempt.objects(user=request.user, lesson_slug=slug).order_by('block_order')
        return Response([
            {
                'block_order': a.block_order,
                'selected_index': a.selected_index,
                'is_correct': bool(a.is_correct),
                'correct_index': a.correct_index,
            }
            for a in attempts
        ])

    def post(self, request, slug):
        lesson = _visible_lesson(slug, request.user)
        if not lesson:
            return Response({'detail': 'Lesson not found.'}, status=status.HTTP_404_NOT_FOUND)

        data = request.data if isinstance(request.data, dict) else {}
        block_order = _json_int(data.get('block_order'))
        selected_index = _json_int(data.get('selected_index'))
        if block_order is None or selected_index is None:
            return Response(
                {'detail': 'block_order and selected_index must be integers.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        quiz_block = next(
            (b for b in lesson.content_blocks if b.order == block_order and b.type == 'quiz'),
            None,
        )
        if not quiz_block:
            return Response({'detail': 'No quiz block at that position.'}, status=status.HTTP_400_BAD_REQUEST)

        options = quiz_block.body.get('options') or []
        if not isinstance(options, list) or not 0 <= selected_index < len(options):
            return Response({'detail': 'selected_index is out of range.'}, status=status.HTTP_400_BAD_REQUEST)

        question = quiz_block.body.get('question')
        question = question if isinstance(question, str) else ''
        selected_answer = str(options[selected_index])
        correct_index = _json_int(quiz_block.body.get('correct'))
        is_correct = selected_index == correct_index

        # One record per user per lesson per block; replace any earlier answer.
        QuizAttempt.objects(
            user=request.user,
            lesson_slug=slug,
            block_order=block_order,
        ).modify(
            upsert=True,
            set__question=question,
            set__selected_index=selected_index,
            set__selected_answer=selected_answer,
            set__correct_index=correct_index,
            set__is_correct=is_correct,
            set__attempted_at=datetime.now(timezone.utc),
        )

        return Response({'saved': True, 'is_correct': is_correct, 'correct_index': correct_index})


class UncompleteLessonView(APIView):
    """Clear the current user's completion for a lesson (idempotent)."""
    permission_classes = [IsAuthenticated]

    def post(self, request, slug):
        lesson = _visible_lesson(slug, request.user)
        if not lesson:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

        LessonProgress.objects(user=request.user, lesson=lesson).update(
            set__completed=False,
            set__completed_at=None,
        )
        return Response({'lesson_slug': slug, 'completed': False})


class AdminLessonStatsView(APIView):
    """Admin: completion counts + quiz answer breakdown per lesson."""
    permission_classes = [section_required('analytics')]

    def get(self, request):
        lesson_slug = request.query_params.get('lesson')

        if lesson_slug:
            # Per-lesson detail: who completed it + quiz answers
            completed_users = LessonProgress.objects(lesson_slug=lesson_slug, completed=True)
            completion_count = completed_users.count()

            # Quiz answer breakdown grouped by block_order
            attempts = QuizAttempt.objects(lesson_slug=lesson_slug)
            quiz_stats = {}
            for a in attempts:
                key = str(a.block_order)
                if key not in quiz_stats:
                    quiz_stats[key] = {
                        'question': a.question,
                        'correct_index': a.correct_index,
                        'total_attempts': 0,
                        'correct_count': 0,
                        'answer_distribution': {},
                    }
                quiz_stats[key]['total_attempts'] += 1
                if a.is_correct:
                    quiz_stats[key]['correct_count'] += 1
                ans_key = str(a.selected_index)
                quiz_stats[key]['answer_distribution'][ans_key] = \
                    quiz_stats[key]['answer_distribution'].get(ans_key, 0) + 1

            return Response({
                'lesson_slug': lesson_slug,
                'completion_count': completion_count,
                'quiz_stats': quiz_stats,
            })

        # Summary: completion count per lesson slug
        pipeline = [
            {'$match': {'completed': True, 'lesson_slug': {'$in': list(published_lesson_slugs())}}},
            {'$group': {'_id': '$lesson_slug', 'count': {'$sum': 1}}},
            {'$sort': {'count': -1}},
            {'$limit': 50},
        ]
        results = list(LessonProgress.objects.aggregate(pipeline))
        return Response([{'lesson_slug': r['_id'], 'completion_count': r['count']} for r in results])
