from mongoengine import (
    Document, ReferenceField, StringField, BooleanField,
    DateTimeField, IntField, ListField, DateField, DictField,
)
from datetime import datetime, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from apps.users.models import User
from apps.lessons.models import Lesson

ACTIVITY_TZ = ZoneInfo('Africa/Dar_es_Salaam')


def request_timezone(request):
    """The learner's own zone, sent by the browser as X-Timezone. Tanzania when missing or unknown."""
    name = request.headers.get('X-Timezone', '')
    try:
        return ZoneInfo(name) if 0 < len(name) < 64 else ACTIVITY_TZ
    except (ZoneInfoNotFoundError, ValueError, OSError):
        return ACTIVITY_TZ


def activity_today(now=None, tz=ACTIVITY_TZ):
    """Learner-facing calendar day for streaks and reviews."""
    return (now or datetime.now(timezone.utc)).astimezone(tz).date()


def effective_streak(up, tz=ACTIVITY_TZ):
    """Current streak as reported to learners: 0 once the last activity is older than yesterday."""
    if not up or not up.last_activity_date:
        return 0
    if (activity_today(tz=tz) - up.last_activity_date).days > 1:
        return 0
    return up.current_streak_days or 0


class QuizAttempt(Document):
    """Records which answer a user selected for a quiz block."""
    user = ReferenceField(User, required=True, reverse_delete_rule=2)  # CASCADE
    lesson_slug = StringField(required=True)
    block_order = IntField(required=True)   # index of the quiz block in content_blocks
    question = StringField()
    selected_index = IntField(required=True)
    selected_answer = StringField()
    correct_index = IntField()
    is_correct = BooleanField()
    attempted_at = DateTimeField()

    meta = {
        'collection': 'quiz_attempts',
        'indexes': [
            'lesson_slug',
            'user',
            ('user', 'lesson_slug', 'block_order'),
        ],
    }


class LessonProgress(Document):
    user = ReferenceField(User, required=True, reverse_delete_rule=2)  # CASCADE
    lesson = ReferenceField(Lesson, required=True)
    lesson_slug = StringField(required=True)
    subject_slug = StringField(default='')   # denormalized
    track_slug = StringField(default='')     # denormalized for per-track queries
    completed = BooleanField(default=False)
    completed_at = DateTimeField()

    meta = {
        'collection': 'lesson_progress',
        'indexes': [
            {'fields': ['user', 'lesson'], 'unique': True},
            'user',
            'lesson_slug',
            'track_slug',
        ],
    }


class UserProgress(Document):
    """Per-user aggregate: enrolled tracks, streak, last activity."""
    user = ReferenceField(User, required=True, unique=True, reverse_delete_rule=2)  # CASCADE
    enrolled_tracks = ListField(StringField())        # list of track slugs
    track_languages = DictField()                     # { track_slug: lang_code } reading preference
    current_streak_days = IntField(default=0)
    longest_streak_days = IntField(default=0)
    last_activity_date = DateField()                  # date-only for streak calculation
    quran_surah = IntField()                          # last place read, kept across devices
    quran_ayah = IntField()
    updated_at = DateTimeField()

    meta = {
        'collection': 'user_progress',
        'indexes': ['user'],
    }

    def update_streak(self, tz=ACTIVITY_TZ):
        """Call after any lesson completion to maintain streak counters."""
        today = activity_today(tz=tz)
        if self.last_activity_date is None:
            self.current_streak_days = 1
        elif self.last_activity_date >= today:
            return  # already counted, also after travelling west
        elif (today - self.last_activity_date).days == 1:
            self.current_streak_days += 1
        else:
            # Gap of > 1 day — streak resets
            self.current_streak_days = 1

        if self.current_streak_days > self.longest_streak_days:
            self.longest_streak_days = self.current_streak_days

        self.last_activity_date = today
        self.updated_at = datetime.now(timezone.utc)


class SavedHadith(Document):
    """A hadith the learner saved. Only the reference is kept, never the text."""
    user = ReferenceField(User, required=True, reverse_delete_rule=2)  # CASCADE
    ref = StringField(required=True, max_length=80)     # the reader's own id for the narration
    title = StringField(default='', max_length=500)
    saved_at = DateTimeField(required=True)

    meta = {
        'collection': 'saved_hadith',
        'indexes': [{'fields': ['user', 'ref'], 'unique': True}, ('user', '-saved_at')],
    }
