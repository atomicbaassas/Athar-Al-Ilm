"""Deleting an account deletes what the learner left behind, and nothing else."""
from datetime import datetime, timedelta, timezone
from io import StringIO

import pytest
from bson import ObjectId
from django.core.management import CommandError, call_command
from mongoengine import CASCADE, Document, ReferenceField
from rest_framework.test import APIClient

from apps.announcements.models import Announcement, AnnouncementView
from apps.automations.models import EmailWorkflow, WorkflowSend
from apps.badges.models import Badge, UserBadge
from apps.curriculum.models import Subject, Track
from apps.emails.models import Unsubscribe
from apps.events.models import EventRegistration
from apps.features.models import FeatureFlag
from apps.feedback.models import TrackFeedback
from apps.lessons.models import Lesson, LessonView
from apps.memorise.models import AyahMemory, MemorisePlan, ReviewLog
from apps.progress.models import LessonProgress, QuizAttempt, SavedHadith, UserProgress
from .models import RevokedToken, User
from .utils import generate_tokens

NOW = datetime.now(timezone.utc)
OWNED = (
    AnnouncementView, AyahMemory, LessonProgress, LessonView, MemorisePlan, QuizAttempt,
    ReviewLog, SavedHadith, TrackFeedback, UserBadge, UserProgress, WorkflowSend,
)
CONTENT = (Announcement, EmailWorkflow, Badge, FeatureFlag, Lesson, Subject, Track)
BY_EMAIL = (EventRegistration, Unsubscribe)


def _wipe():
    for model in (*OWNED, *CONTENT, *BY_EMAIL, RevokedToken):
        model.objects.delete()
    User.objects(email__endswith='@example.com').delete()


def _user(name, role='learner'):
    user = User(email=f'{name}@example.com', username=name, role=role, is_verified=True)
    user.set_password('strongpass123')
    return user.save()


def _counts(user):
    return {m.__name__: m._get_collection().count_documents({'user': user.id}) for m in OWNED}


@pytest.fixture
def world():
    _wipe()
    admin, gone, stays = _user('del_admin', 'admin'), _user('del_gone'), _user('del_stays')
    allowed = [str(gone.id), str(stays.id)]
    track = Track(title='T', slug='del-t', audience='selected', allowed_user_ids=allowed).save()
    subject = Subject(track=track, title='S', slug='del-s').save()
    lesson = Lesson(subject=subject, title='L', slug='del-l').save()
    announcement = Announcement(title='A').save()
    badge = Badge(key='del-b', name='B').save()
    workflow = EmailWorkflow(name='W', trigger_event='track_started', allowed_user_ids=allowed).save()
    FeatureFlag(key='del-f', allowed_user_ids=allowed).save()
    for u in (gone, stays):
        AnnouncementView(user=u, announcement=announcement).save()
        AyahMemory(user=u, surah=1, ayah=1, changed_at=NOW).save()
        LessonProgress(user=u, lesson=lesson, lesson_slug='del-l').save()
        LessonView(user=u, lesson_slug='del-l', view_date=NOW.date()).save()
        MemorisePlan(user=u, surahs=[1]).save()
        QuizAttempt(user=u, lesson_slug='del-l', block_order=0, selected_index=1).save()
        ReviewLog(user=u, surah=1, ayah=1, reviewed_at=NOW, result='kept', days_since=1, gap=1).save()
        SavedHadith(user=u, ref='1', saved_at=NOW).save()
        TrackFeedback(user=u, track_slug='del-t', rating=5).save()
        UserBadge(user=u, badge=badge).save()
        UserProgress(user=u).save()
        WorkflowSend(user=u, workflow=workflow).save()
        Unsubscribe(email=u.email).save()
        EventRegistration(full_name='N', email=u.email.upper(), phone='1').save()
    yield {'admin': admin, 'gone': gone, 'stays': stays}
    _wipe()


def _delete(world):
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {generate_tokens(world['admin'])['access']}")
    return client.delete(f"/api/v1/auth/admin/users/{world['gone'].id}/")


def test_every_reference_to_a_user_is_deleted_with_the_user():
    """A new collection about a learner must say so with reverse_delete_rule=CASCADE."""
    def documents(cls):
        for sub in cls.__subclasses__():
            yield sub
            yield from documents(sub)

    fields = [
        (model, field) for model in set(documents(Document))
        for field in getattr(model, '_fields', {}).values()
        if isinstance(field, ReferenceField) and field.document_type is User
    ]
    assert {m for m, _ in fields} == set(OWNED)
    assert [m.__name__ for m, f in fields if f.reverse_delete_rule != CASCADE] == []


def test_deletes_the_learners_records_and_no_one_elses(world):
    assert _delete(world).status_code == 204
    assert User.objects(id=world['gone'].id).first() is None
    assert _counts(world['gone']) == {m.__name__: 0 for m in OWNED}
    assert _counts(world['stays']) == {m.__name__: 1 for m in OWNED}


def test_content_stays_and_forgets_the_learner(world):
    _delete(world)
    assert [m.objects.count() for m in CONTENT] == [1] * len(CONTENT)
    for model in (Track, FeatureFlag, EmailWorkflow):
        assert model.objects.first().allowed_user_ids == [str(world['stays'].id)]


def test_event_sign_up_goes_and_the_email_opt_out_stays(world):
    _delete(world)
    assert [r.email.lower() for r in EventRegistration.objects] == ['del_stays@example.com']
    assert Unsubscribe.objects(email=world['gone'].email).count() == 1


def test_an_unproved_email_address_deletes_no_event_sign_up(world):
    world['gone'].is_verified = False
    world['gone'].save()
    assert _delete(world).status_code == 204
    assert EventRegistration.objects.count() == 2


def test_a_failure_keeps_the_account_so_it_can_be_deleted_again(world, monkeypatch):
    def broken(*a, **k):
        raise RuntimeError('database gone')
    monkeypatch.setattr('mongoengine.queryset.queryset.QuerySet.delete', broken)
    with pytest.raises(RuntimeError):
        _delete(world)
    monkeypatch.undo()
    assert User.objects(id=world['gone'].id).count() == 1


class TestLeftoverCommand:
    """clear_deleted_accounts: records of accounts deleted before the rule above."""

    @pytest.fixture
    def orphaned(self, world):
        User._get_collection().delete_one({'_id': world['gone'].id})
        return world

    def _run(self, *args):
        out = StringIO()
        call_command('clear_deleted_accounts', *args, stdout=out)
        return out.getvalue()

    def test_counts_and_changes_nothing_by_default(self, orphaned):
        out = self._run()
        assert 'lesson_progress: 1' in out
        assert 'tracks: 1' in out
        assert f'{len(OWNED) + 3} left' in out
        assert set(_counts(orphaned['gone']).values()) == {1}

    def test_delete_clears_only_the_leftovers(self, orphaned):
        self._run('--delete')
        assert set(_counts(orphaned['gone']).values()) == {0}
        assert set(_counts(orphaned['stays']).values()) == {1}
        assert Track.objects.first().allowed_user_ids == [str(orphaned['stays'].id)]
        assert '0 left' in self._run()

    def test_refuses_when_there_are_no_accounts_at_all(self, orphaned):
        User._get_collection().delete_many({})
        with pytest.raises(CommandError, match='No accounts'):
            self._run('--delete')
        assert set(_counts(orphaned['stays']).values()) == {1}
