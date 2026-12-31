from datetime import date, datetime, timezone

import pytest
from rest_framework.test import APIClient

from apps.automations.models import EmailWorkflow
from apps.badges.models import Badge
from apps.curriculum.models import Track, Subject
from apps.feedback.models import TrackFeedback
from apps.lessons.models import Lesson, LessonView, ContentBlock
from apps.progress.models import LessonProgress, QuizAttempt, UserProgress
from apps.users.models import User
from apps.users.utils import generate_tokens
from config.redirects import SlugRedirect


def _wipe():
    Lesson.objects(slug__startswith='cv-').delete()
    Subject.objects(slug__startswith='cv-').delete()
    Track.objects(slug__startswith='cv-').delete()
    Badge.objects(key__startswith='cv-').delete()
    EmailWorkflow.objects(name__startswith='CV').delete()
    SlugRedirect.objects(old_path__startswith='/learn/cv-').delete()
    SlugRedirect.objects(old_path__startswith='/lesson/cv-').delete()


@pytest.fixture
def client():
    return APIClient()


@pytest.fixture
def admin_user():
    User.objects(email='cvadmin@example.com').delete()
    u = User(email='cvadmin@example.com', username='cvadmin', is_verified=True, role='admin')
    u.set_password('strongpass123')
    u.save()
    yield u
    u.delete()


@pytest.fixture
def learner():
    User.objects(email='cvlearner@example.com').delete()
    u = User(email='cvlearner@example.com', username='cvlearner', is_verified=True)
    u.set_password('strongpass123')
    u.save()
    yield u
    LessonProgress.objects(user=u).delete()
    UserProgress.objects(user=u).delete()
    QuizAttempt.objects(user=u).delete()
    u.delete()


@pytest.fixture
def tree():
    _wipe()
    track = Track(title='CV Track', slug='cv-track', is_published=True).save()
    subject = Subject(track=track, title='CV Subject', slug='cv-subject', is_published=True).save()
    lesson = Lesson(
        subject=subject, title='CV Lesson', slug='cv-lesson', status='published', order=0,
        content_blocks=[ContentBlock(type='text', order=0, body={'text': 'x'})],
    ).save()
    yield track, subject, lesson
    _wipe()


def _auth(client, user):
    tokens = generate_tokens(user)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")


TRACKS = '/api/v1/curriculum/admin/tracks/'
SUBJECTS = '/api/v1/curriculum/admin/subjects/'


@pytest.mark.django_db
class TestTrackValidation:

    @pytest.mark.parametrize('payload', [
        {'title': ''},
        {'title': '   '},
        {'title': ['CV']},
        {'title': 'CV X', 'slug': 123},
        {'title': 'CV X', 'slug': 'Bad Slug'},
        {'title': 'CV X', 'slug': '-bad'},
        {'title': '!!!'},
        {'title': 'CV X', 'audience': 'public'},
        {'title': 'CV X', 'audience': ['all']},
        {'title': 'CV X', 'order': 'first'},
        {'title': 'CV X', 'order': None},
    ])
    def test_create_rejects_invalid(self, client, admin_user, tree, payload):
        _auth(client, admin_user)
        r = client.post(TRACKS, payload, format='json')
        assert r.status_code == 400

    def test_create_accepts_selected_audience(self, client, admin_user, tree):
        _auth(client, admin_user)
        r = client.post(TRACKS, {'title': 'CV Beta', 'audience': 'selected'}, format='json')
        assert r.status_code == 201
        assert r.data['audience'] == 'selected'

    @pytest.mark.parametrize('payload', [
        {'title': ''},
        {'title': None},
        {'audience': 'public'},
        {'order': 'x'},
        {'slug': 'Bad Slug'},
        {'slug': ''},
        {'slug': 42},
    ])
    def test_patch_rejects_invalid(self, client, admin_user, tree, payload):
        _auth(client, admin_user)
        r = client.patch(f'{TRACKS}cv-track/', payload, format='json')
        assert r.status_code == 400
        assert Track.objects(slug='cv-track').first() is not None

    def test_unchanged_legacy_slug_is_not_revalidated(self, client, admin_user, tree):
        Track(title='CV Legacy', slug='cv-Legacy_2', is_published=True).save()
        _auth(client, admin_user)
        r = client.patch(f'{TRACKS}cv-Legacy_2/', {'description': 'new', 'slug': 'cv-Legacy_2'}, format='json')
        assert r.status_code == 200


@pytest.mark.django_db
class TestSubjectValidation:

    def test_create_rejects_non_numeric_order(self, client, admin_user, tree):
        _auth(client, admin_user)
        r = client.post(SUBJECTS, {'track_slug': 'cv-track', 'title': 'CV S2', 'order': 'x'}, format='json')
        assert r.status_code == 400

    def test_create_rejects_blank_title(self, client, admin_user, tree):
        _auth(client, admin_user)
        r = client.post(SUBJECTS, {'track_slug': 'cv-track', 'title': ['x']}, format='json')
        assert r.status_code == 400

    @pytest.mark.parametrize('payload', [{'title': ''}, {'slug': 'Bad Slug'}, {'order': 'x'}])
    def test_patch_rejects_invalid(self, client, admin_user, tree, payload):
        _auth(client, admin_user)
        r = client.patch(f'{SUBJECTS}cv-subject/', payload, format='json')
        assert r.status_code == 400


@pytest.mark.django_db
class TestDeleteRefusal:

    def test_track_with_subjects_cannot_be_deleted(self, client, admin_user, tree):
        _auth(client, admin_user)
        r = client.delete(f'{TRACKS}cv-track/')
        assert r.status_code == 400
        assert 'detail' in r.data
        assert Track.objects(slug='cv-track').first() is not None

    def test_subject_with_lessons_cannot_be_deleted(self, client, admin_user, tree):
        _auth(client, admin_user)
        r = client.delete(f'{SUBJECTS}cv-subject/')
        assert r.status_code == 400
        assert 'detail' in r.data
        assert Subject.objects(slug='cv-subject').first() is not None

    def test_track_deletes_once_empty(self, client, admin_user, tree):
        _auth(client, admin_user)
        Lesson.objects(slug='cv-lesson').delete()
        Subject.objects(slug='cv-subject').delete()
        r = client.delete(f'{TRACKS}cv-track/')
        assert r.status_code == 204


@pytest.mark.django_db
class TestCreateClearsRedirect:

    def test_track_create_clears_redirect(self, client, admin_user, tree):
        SlugRedirect(old_path='/learn/cv-track-new', new_path='/learn/cv-track').save()
        _auth(client, admin_user)
        r = client.post(TRACKS, {'title': 'CV Track New'}, format='json')
        assert r.status_code == 201
        assert SlugRedirect.objects(old_path='/learn/cv-track-new').first() is None

    def test_subject_create_clears_redirect(self, client, admin_user, tree):
        SlugRedirect(old_path='/learn/cv-track/cv-subject-new', new_path='/learn/cv-track/cv-subject').save()
        _auth(client, admin_user)
        r = client.post(SUBJECTS, {'track_slug': 'cv-track', 'title': 'CV Subject New'}, format='json')
        assert r.status_code == 201
        assert SlugRedirect.objects(old_path='/learn/cv-track/cv-subject-new').first() is None

    def test_lesson_create_clears_redirect(self, client, admin_user, tree):
        SlugRedirect(old_path='/lesson/cv-lesson-new', new_path='/lesson/cv-lesson').save()
        _auth(client, admin_user)
        r = client.post(
            '/api/v1/lessons/admin/',
            {'subject_slug': 'cv-subject', 'title': 'CV Lesson New'},
            format='json',
        )
        assert r.status_code == 201
        assert SlugRedirect.objects(old_path='/lesson/cv-lesson-new').first() is None


@pytest.mark.django_db
class TestSlugRenameMigration:

    def _progress(self, learner, lesson):
        UserProgress(
            user=learner, enrolled_tracks=['cv-track'], track_languages={'cv-track': 'hinglish'},
        ).save()
        LessonProgress(
            user=learner, lesson=lesson, lesson_slug='cv-lesson',
            subject_slug='cv-subject', track_slug='cv-track', completed=True,
        ).save()
        QuizAttempt(user=learner, lesson_slug='cv-lesson', block_order=0, selected_index=0).save()
        LessonView(user=learner, lesson_slug='cv-lesson', track_slug='cv-track', view_date=date.today()).save()
        TrackFeedback(user=learner, track_slug='cv-track', rating=5).save()
        Badge(key='cv-badge', name='CV', criteria_type='track_complete', criteria_value='cv-track').save()
        EmailWorkflow(name='CV flow', trigger_event='track_completed', track_slug='cv-track').save()

    def test_track_rename_migrates_every_stored_key(self, client, admin_user, learner, tree):
        _, _, lesson = tree
        self._progress(learner, lesson)
        _auth(client, admin_user)

        r = client.patch(f'{TRACKS}cv-track/', {'slug': 'cv-track-renamed'}, format='json')
        assert r.status_code == 200

        up = UserProgress.objects(user=learner).get()
        assert up.enrolled_tracks == ['cv-track-renamed']
        assert up.track_languages == {'cv-track-renamed': 'hinglish'}
        assert LessonProgress.objects(user=learner).get().track_slug == 'cv-track-renamed'
        assert LessonView.objects(user=learner).get().track_slug == 'cv-track-renamed'
        assert TrackFeedback.objects(user=learner).get().track_slug == 'cv-track-renamed'
        assert Badge.objects(key='cv-badge').get().criteria_value == 'cv-track-renamed'
        assert EmailWorkflow.objects(name='CV flow').get().track_slug == 'cv-track-renamed'

    def test_learner_stays_enrolled_after_track_rename(self, client, admin_user, learner, tree):
        _, _, lesson = tree
        self._progress(learner, lesson)
        _auth(client, admin_user)
        client.patch(f'{TRACKS}cv-track/', {'slug': 'cv-track-renamed'}, format='json')

        _auth(client, learner)
        r = client.get('/api/v1/lessons/cv-lesson/')
        assert r.status_code == 200
        assert r.data['track_slug'] == 'cv-track-renamed'
        assert r.data['needs_enrollment'] is False

    def test_lesson_rename_migrates_progress_and_views(self, client, admin_user, learner, tree):
        _, _, lesson = tree
        self._progress(learner, lesson)
        _auth(client, admin_user)

        r = client.patch('/api/v1/lessons/admin/cv-lesson/', {'slug': 'cv-lesson-renamed'}, format='json')
        assert r.status_code == 200

        assert LessonProgress.objects(user=learner).get().lesson_slug == 'cv-lesson-renamed'
        assert QuizAttempt.objects(user=learner).get().lesson_slug == 'cv-lesson-renamed'
        assert LessonView.objects(user=learner).get().lesson_slug == 'cv-lesson-renamed'

    def test_subject_rename_migrates_progress(self, client, admin_user, learner, tree):
        _, _, lesson = tree
        self._progress(learner, lesson)
        _auth(client, admin_user)

        r = client.patch(f'{SUBJECTS}cv-subject/', {'slug': 'cv-subject-renamed'}, format='json')
        assert r.status_code == 200
        assert LessonProgress.objects(user=learner).get().subject_slug == 'cv-subject-renamed'

    def test_rename_merges_clashing_daily_view_rows(self, client, admin_user, learner, tree):
        _, _, lesson = tree
        today = date.today()
        LessonView(user=learner, lesson_slug='cv-lesson', view_date=today).save()
        LessonView(user=learner, lesson_slug='cv-lesson-renamed', view_date=today).save()
        _auth(client, admin_user)

        r = client.patch('/api/v1/lessons/admin/cv-lesson/', {'slug': 'cv-lesson-renamed'}, format='json')
        assert r.status_code == 200
        views = LessonView.objects(user=learner)
        assert views.count() == 1
        assert views.get().lesson_slug == 'cv-lesson-renamed'

    def test_rename_merges_clashing_feedback_keeping_newest(self, client, admin_user, learner, tree):
        now = datetime.now(timezone.utc).replace(tzinfo=None)
        TrackFeedback(
            user=learner, track_slug='cv-track', rating=2,
            updated_at=datetime(2020, 1, 1),
        ).save()
        TrackFeedback(user=learner, track_slug='cv-track-renamed', rating=5, updated_at=now).save()
        _auth(client, admin_user)

        r = client.patch(f'{TRACKS}cv-track/', {'slug': 'cv-track-renamed'}, format='json')
        assert r.status_code == 200
        feedback = TrackFeedback.objects(user=learner)
        assert feedback.count() == 1
        assert feedback.get().rating == 5


@pytest.mark.django_db
class TestTrackListCounts:

    def test_counts_only_published_content(self, client, tree):
        track, subject, _ = tree
        Lesson(subject=subject, title='CV Draft', slug='cv-draft', status='draft').save()
        hidden = Subject(track=track, title='CV Hidden', slug='cv-hidden', is_published=False).save()
        Lesson(subject=hidden, title='CV In hidden', slug='cv-in-hidden', status='published').save()
        Track(title='CV Empty', slug='cv-empty', is_published=True).save()

        rows = {r['slug']: r for r in client.get('/api/v1/curriculum/tracks/').data}

        assert (rows['cv-track']['subject_count'], rows['cv-track']['lesson_count']) == (1, 1)
        assert (rows['cv-empty']['subject_count'], rows['cv-empty']['lesson_count']) == (0, 0)
        assert 'lesson_count' not in client.get('/api/v1/curriculum/tracks/cv-track/').data
