from mongoengine import BooleanField, DateField, DateTimeField, Document, IntField, ListField, ReferenceField

from apps.users.models import User

DAILY_GOALS = (1, 2, 3, 5)


class AyahMemory(Document):
    """One learner's own record of one ayah. A row only exists once the ayah was marked."""
    user = ReferenceField(User, required=True)
    surah = IntField(required=True)
    ayah = IntField(required=True)
    memorised = BooleanField(default=False)
    memorised_at = DateTimeField()
    last_reviewed_at = DateTimeField()
    review_step = IntField(default=0)     # position in settings.MEMORISE_REVIEW_GAPS
    due_on = DateField()                  # the learner's calendar day of the next review
    changed_at = DateTimeField(required=True)   # when the learner made the change; the latest wins

    meta = {
        'collection': 'ayah_memory',
        'indexes': [{'fields': ['user', 'surah', 'ayah'], 'unique': True}],
    }

    def state(self, today):
        if not self.memorised:
            return 'new'
        return 'review' if self.due_on and self.due_on <= today else 'memorised'


class MemorisePlan(Document):
    """The surahs a learner works on, in the order they were added, and the daily goal."""
    user = ReferenceField(User, required=True, unique=True)
    surahs = ListField(IntField())
    daily_goal = IntField(default=2, choices=DAILY_GOALS)

    meta = {'collection': 'memorise_plans', 'indexes': ['user']}
