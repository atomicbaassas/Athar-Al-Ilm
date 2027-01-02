from datetime import datetime, timezone

import pytest
from rest_framework.test import APIClient

from apps.common.permissions import SECTIONS
from apps.memorise.models import AyahMemory, MemorisePlan, ReviewLog
from .google import GoogleTokenError, verify_google_id_token
from .models import User, Role
from .utils import generate_action_token, generate_tokens


@pytest.fixture
def client():
    return APIClient()


@pytest.fixture(autouse=True)
def no_real_email(monkeypatch):
    """Every test in this module hits register/forgot-password, which enqueue a
    Celery email task via send_system_email — stub `.delay` so tests never need
    a live broker."""
    monkeypatch.setattr('apps.emails.system_templates.send_transactional_email.delay', lambda *a, **k: None)


@pytest.fixture(autouse=True)
def clean_test_users():
    """MongoEngine writes aren't wrapped in Django's per-test transaction, so
    @example.com users created by this module would otherwise leak across
    test runs and collide on the unique email/username indexes."""
    yield
    User.objects(email__endswith='@example.com').delete()


def _register(client, email, username, password='strongpass123', **extra):
    return client.post('/api/v1/auth/register/', {
        'email': email, 'username': username, 'password': password, **extra,
    }, format='json')


def _verify_user(email):
    user = User.objects.get(email=email)
    user.is_verified = True
    user.save()
    return user


@pytest.mark.django_db
class TestAuthEndpoints:

    def test_register_success_without_tokens(self, client):
        response = _register(client, 'test@example.com', 'testuser', full_name='Test User')
        assert response.status_code == 201
        assert 'access' not in response.data
        assert 'refresh' not in response.data
        assert response.data['user']['email'] == 'test@example.com'

    def test_register_duplicate_email(self, client):
        data = {'email': 'dup@example.com', 'username': 'user1', 'password': 'strongpass123'}
        client.post('/api/v1/auth/register/', data, format='json')
        response = client.post('/api/v1/auth/register/', {**data, 'username': 'user2'}, format='json')
        assert response.status_code == 400

    def test_login_success(self, client):
        _register(client, 'login@example.com', 'loginuser')
        _verify_user('login@example.com')
        response = client.post('/api/v1/auth/login/', {
            'email': 'login@example.com',
            'password': 'strongpass123',
        }, format='json')
        assert response.status_code == 200
        assert 'access' in response.data

    def test_login_unverified_blocked(self, client):
        _register(client, 'blocked@example.com', 'blockeduser')
        response = client.post('/api/v1/auth/login/', {
            'email': 'blocked@example.com',
            'password': 'strongpass123',
        }, format='json')
        assert response.status_code == 403
        assert response.data.get('code') == 'email_unverified'

    def test_login_wrong_password(self, client):
        _register(client, 'wrong@example.com', 'wronguser', password='correctpass123')
        _verify_user('wrong@example.com')
        response = client.post('/api/v1/auth/login/', {
            'email': 'wrong@example.com',
            'password': 'wrongpassword',
        }, format='json')
        assert response.status_code == 401

    def test_profile_requires_auth(self, client):
        response = client.get('/api/v1/auth/profile/')
        assert response.status_code == 401

    def test_profile_with_token(self, client):
        _register(client, 'profile@example.com', 'profileuser')
        user = _verify_user('profile@example.com')
        tokens = generate_tokens(user)
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
        response = client.get('/api/v1/auth/profile/')
        assert response.status_code == 200
        assert response.data['email'] == 'profile@example.com'


@pytest.mark.django_db
class TestEmailVerification:

    def test_register_leaves_user_unverified(self, client):
        _register(client, 'unverified@example.com', 'unverifieduser')
        user = User.objects.get(email='unverified@example.com')
        assert user.is_verified is False

    def test_verify_email_success_issues_tokens(self, client):
        _register(client, 'verify@example.com', 'verifyuser')
        user = User.objects.get(email='verify@example.com')
        token = generate_action_token(user, 'verify_email', minutes=60)

        response = client.post('/api/v1/auth/verify-email/', {'token': token}, format='json')
        assert response.status_code == 200
        assert response.data['verified'] is True
        assert 'access' in response.data
        user.reload()
        assert user.is_verified is True

    def test_verify_email_invalid_token(self, client):
        response = client.post('/api/v1/auth/verify-email/', {'token': 'not-a-real-token'}, format='json')
        assert response.status_code == 400

    def test_verify_email_wrong_action_token_rejected(self, client):
        _register(client, 'wrongaction@example.com', 'wrongactionuser')
        user = User.objects.get(email='wrongaction@example.com')
        reset_token = generate_action_token(user, 'reset_password', minutes=30)

        response = client.post('/api/v1/auth/verify-email/', {'token': reset_token}, format='json')
        assert response.status_code == 400
        user.reload()
        assert user.is_verified is False

    def test_resend_verification_requires_email_when_anonymous(self, client):
        response = client.post('/api/v1/auth/resend-verification/', {}, format='json')
        assert response.status_code == 400

    def test_resend_verification_when_already_verified(self, client):
        _register(client, 'already@example.com', 'alreadyuser')
        user = _verify_user('already@example.com')
        response = client.post('/api/v1/auth/resend-verification/', {'email': user.email}, format='json')
        assert response.status_code == 200


@pytest.mark.django_db
class TestLoginThrottle:

    def test_login_throttled_after_rate_limit(self, client):
        """auth-login is limited to 10/min per IP; the 11th rapid attempt gets
        429. Relies on conftest.py clearing the cache between tests, so the
        counter always starts at zero here (and never leaks into other tests)."""
        payload = {'email': 'brute@example.com', 'password': 'wrongpassword'}
        for _ in range(10):
            response = client.post('/api/v1/auth/login/', payload, format='json')
            assert response.status_code == 401
        response = client.post('/api/v1/auth/login/', payload, format='json')
        assert response.status_code == 429
        assert response.has_header('Retry-After')


@pytest.mark.django_db
class TestForgotResetPassword:

    def test_forgot_password_always_returns_200(self, client):
        response = client.post('/api/v1/auth/forgot-password/', {'email': 'nobody@example.com'}, format='json')
        assert response.status_code == 200

    def test_reset_password_success(self, client):
        _register(client, 'reset@example.com', 'resetuser', password='oldpassword1')
        user = User.objects.get(email='reset@example.com')
        token = generate_action_token(user, 'reset_password', minutes=30)

        response = client.post('/api/v1/auth/reset-password/', {'token': token, 'password': 'newpassword1'}, format='json')
        assert response.status_code == 200

        login = client.post('/api/v1/auth/login/', {'email': 'reset@example.com', 'password': 'newpassword1'}, format='json')
        assert login.status_code == 200

    def test_reset_password_link_not_reusable(self, client):
        _register(client, 'once@example.com', 'onceuser', password='oldpassword1')
        user = User.objects.get(email='once@example.com')
        token = generate_action_token(user, 'reset_password', minutes=30)
        assert client.post('/api/v1/auth/reset-password/', {'token': token, 'password': 'newpassword1'}, format='json').status_code == 200
        again = client.post('/api/v1/auth/reset-password/', {'token': token, 'password': 'anotherpass1'}, format='json')
        assert again.status_code == 400

    def test_reset_kills_old_refresh(self, client):
        _register(client, 'kill@example.com', 'killuser', password='oldpassword1')
        user = _verify_user('kill@example.com')
        old_refresh = generate_tokens(user)['refresh']
        token = generate_action_token(user, 'reset_password', minutes=30)
        client.post('/api/v1/auth/reset-password/', {'token': token, 'password': 'newpassword1'}, format='json')
        refresh = client.post('/api/v1/auth/token/refresh/', {'refresh': old_refresh}, format='json')
        assert refresh.status_code == 401

    def test_reset_password_invalid_token(self, client):
        response = client.post('/api/v1/auth/reset-password/', {'token': 'garbage', 'password': 'newpassword1'}, format='json')
        assert response.status_code == 400

    def test_reset_password_wrong_action_token_rejected(self, client):
        _register(client, 'verifynotreset@example.com', 'verifynotresetuser')
        user = User.objects.get(email='verifynotreset@example.com')
        verify_token = generate_action_token(user, 'verify_email', minutes=60)

        response = client.post('/api/v1/auth/reset-password/', {'token': verify_token, 'password': 'newpassword1'}, format='json')
        assert response.status_code == 400

    def test_reset_password_too_short(self, client):
        _register(client, 'shortpass@example.com', 'shortpassuser')
        user = User.objects.get(email='shortpass@example.com')
        token = generate_action_token(user, 'reset_password', minutes=30)

        response = client.post('/api/v1/auth/reset-password/', {'token': token, 'password': 'short'}, format='json')
        assert response.status_code == 400


def _claims(email='google@example.com', name='Google User'):
    return {'email': email, 'sub': 'sub-1', 'name': name}


class _TokenInfo:
    def __init__(self, status_code, payload):
        self.status_code = status_code
        self._payload = payload

    def json(self):
        return self._payload


@pytest.mark.django_db
class TestGoogleSignIn:

    def test_config_hides_client_when_unset(self, client, settings):
        settings.GOOGLE_CLIENT_ID = ''
        response = client.get('/api/v1/auth/google/config/')
        assert response.status_code == 200
        assert response.data['client_id'] is None

    def test_config_returns_client_id(self, client, settings):
        settings.GOOGLE_CLIENT_ID = 'web-client'
        response = client.get('/api/v1/auth/google/config/')
        assert response.data['client_id'] == 'web-client'

    def test_login_refused_when_unconfigured(self, client, settings):
        settings.GOOGLE_CLIENT_ID = ''
        response = client.post('/api/v1/auth/google/', {'id_token': 'tok'}, format='json')
        assert response.status_code == 503

    def test_creates_learner_without_admin_sections(self, client, settings, monkeypatch):
        settings.GOOGLE_CLIENT_ID = 'web-client'
        monkeypatch.setattr('apps.users.views.verify_google_id_token', lambda token: _claims())
        response = client.post('/api/v1/auth/google/', {'id_token': 'good'}, format='json')
        assert response.status_code == 200
        assert response.data['access']
        assert response.data['refresh']
        assert response.data['user']['email'] == 'google@example.com'
        assert response.data['user']['role'] == 'learner'
        assert response.data['user']['sections'] == []
        user = User.objects.get(email='google@example.com')
        assert user.is_verified is True
        assert user.check_password('not-a-password') is False

    def test_existing_user_keeps_role_and_password(self, client, settings, monkeypatch):
        settings.GOOGLE_CLIENT_ID = 'web-client'
        _register(client, 'both@example.com', 'bothuser')
        user = User.objects.get(email='both@example.com')
        user.role = 'admin'
        user.save()
        monkeypatch.setattr(
            'apps.users.views.verify_google_id_token',
            lambda token: _claims('both@example.com', ''),
        )
        response = client.post('/api/v1/auth/google/', {'id_token': 'good'}, format='json')
        assert response.status_code == 200
        assert response.data['user']['role'] == 'admin'
        assert response.data['user']['sections']
        password = client.post('/api/v1/auth/login/', {
            'email': 'both@example.com', 'password': 'strongpass123',
        }, format='json')
        assert password.status_code == 200

    def test_deactivated_account_rejected(self, client, settings, monkeypatch):
        settings.GOOGLE_CLIENT_ID = 'web-client'
        monkeypatch.setattr('apps.users.views.verify_google_id_token', lambda token: _claims('off@example.com'))
        client.post('/api/v1/auth/google/', {'id_token': 'good'}, format='json')
        user = User.objects.get(email='off@example.com')
        user.is_active = False
        user.save()
        response = client.post('/api/v1/auth/google/', {'id_token': 'good'}, format='json')
        assert response.status_code == 403

    def test_invalid_token(self, client, settings, monkeypatch):
        settings.GOOGLE_CLIENT_ID = 'web-client'

        def boom(token):
            raise GoogleTokenError('invalid')

        monkeypatch.setattr('apps.users.views.verify_google_id_token', boom)
        response = client.post('/api/v1/auth/google/', {'id_token': 'bad'}, format='json')
        assert response.status_code == 401

    def test_verifier_rejects_wrong_audience(self, settings, monkeypatch):
        settings.GOOGLE_CLIENT_ID = 'ours'
        monkeypatch.setattr(
            'apps.users.google.requests.get',
            lambda *a, **k: _TokenInfo(200, {
                'aud': 'theirs',
                'iss': 'https://accounts.google.com',
                'email': 'a@example.com',
                'email_verified': 'true',
                'sub': '1',
            }),
        )
        with pytest.raises(GoogleTokenError) as caught:
            verify_google_id_token('tok')
        assert caught.value.code == 'invalid'

    def test_verifier_accepts_matching_audience(self, settings, monkeypatch):
        settings.GOOGLE_CLIENT_ID = 'ours'
        monkeypatch.setattr(
            'apps.users.google.requests.get',
            lambda *a, **k: _TokenInfo(200, {
                'aud': 'ours',
                'iss': 'https://accounts.google.com',
                'email': 'Learner@example.com',
                'email_verified': True,
                'name': 'A Learner',
                'sub': '99',
            }),
        )
        claims = verify_google_id_token('tok')
        assert claims['email'] == 'learner@example.com'
        assert claims['name'] == 'A Learner'


def _make_user(email, username, role):
    u = User(email=email, username=username, role=role, is_verified=True, is_active=True)
    u.set_password('strongpass123')
    u.save()
    return u


@pytest.fixture
def escalation_world():
    Role(name='test-users-only', label='Users only', sections=['users']).save()
    Role(name='test-roles-only', label='Roles only', sections=['roles']).save()
    Role(name='test-unused', label='Unused', sections=['users']).save()
    Role(name='test-everything', label='Everything', sections=list(SECTIONS)).save()
    world = {
        'users_actor': _make_user('esc-users@example.com', 'esc_users', 'test-users-only'),
        'roles_actor': _make_user('esc-roles@example.com', 'esc_roles', 'test-roles-only'),
        'everything_actor': _make_user('esc-every@example.com', 'esc_every', 'test-everything'),
        'admin_actor': _make_user('esc-super@example.com', 'esc_super', 'admin'),
        'admin_target': _make_user('esc-admin@example.com', 'esc_admin', 'admin'),
        'learner': _make_user('esc-learner@example.com', 'esc_learner', 'learner'),
        'roles_target': _make_user('esc-rt@example.com', 'esc_rt', 'test-roles-only'),
    }
    yield world
    Role.objects(name__startswith='test-').delete()


def _patch_user(client, actor, target, data):
    client.force_authenticate(user=actor)
    return client.patch(f'/api/v1/auth/admin/users/{target.id}/', data, format='json')


def _delete_user(client, actor, target):
    client.force_authenticate(user=actor)
    return client.delete(f'/api/v1/auth/admin/users/{target.id}/')


def _reset_password(client, actor, target, password='newpassword1'):
    client.force_authenticate(user=actor)
    return client.post(f'/api/v1/auth/admin/users/{target.id}/password/', {'password': password}, format='json')


@pytest.mark.django_db
class TestAdminPrivilegeEscalation:

    def test_users_holder_cannot_self_assign_admin(self, client, escalation_world):
        w = escalation_world
        response = _patch_user(client, w['users_actor'], w['users_actor'], {'role': 'admin'})
        assert response.status_code == 403
        w['users_actor'].reload()
        assert w['users_actor'].role == 'test-users-only'

    def test_users_holder_cannot_assign_admin_to_other(self, client, escalation_world):
        w = escalation_world
        response = _patch_user(client, w['users_actor'], w['learner'], {'role': 'admin'})
        assert response.status_code == 403
        w['learner'].reload()
        assert w['learner'].role == 'learner'

    def test_users_holder_cannot_demote_admin(self, client, escalation_world):
        w = escalation_world
        response = _patch_user(client, w['users_actor'], w['admin_target'], {'role': 'learner'})
        assert response.status_code == 403
        w['admin_target'].reload()
        assert w['admin_target'].role == 'admin'

    def test_users_holder_cannot_deactivate_admin(self, client, escalation_world):
        w = escalation_world
        response = _patch_user(client, w['users_actor'], w['admin_target'], {'is_active': False})
        assert response.status_code == 403
        w['admin_target'].reload()
        assert w['admin_target'].is_active is True

    def test_deleting_an_account_deletes_its_memorising_data_only(self, client, escalation_world):
        w = escalation_world
        gone, stays = w['learner'], w['roles_target']
        now = datetime.now(timezone.utc)
        for user in (gone, stays):
            AyahMemory(user=user, surah=1, ayah=1, changed_at=now).save()
            MemorisePlan(user=user, surahs=[1]).save()
            ReviewLog(user=user, surah=1, ayah=1, reviewed_at=now, result='kept', days_since=1, gap=1).save()

        assert _delete_user(client, w['admin_actor'], gone).status_code == 204

        models = (AyahMemory, MemorisePlan, ReviewLog)
        assert [m.objects(user=gone).count() for m in models] == [0, 0, 0]
        assert [m.objects(user=stays).count() for m in models] == [1, 1, 1]
        for model in models:
            model.objects(user=stays).delete()

    def test_users_holder_cannot_delete_admin(self, client, escalation_world):
        w = escalation_world
        response = _delete_user(client, w['users_actor'], w['admin_target'])
        assert response.status_code == 403
        assert User.objects(id=w['admin_target'].id).count() == 1

    def test_users_holder_cannot_reset_admin_password(self, client, escalation_world):
        w = escalation_world
        response = _reset_password(client, w['users_actor'], w['admin_target'])
        assert response.status_code == 403
        w['admin_target'].reload()
        assert w['admin_target'].check_password('strongpass123')

    def test_users_holder_cannot_reset_roles_holder_password(self, client, escalation_world):
        w = escalation_world
        response = _reset_password(client, w['users_actor'], w['roles_target'])
        assert response.status_code == 403
        w['roles_target'].reload()
        assert w['roles_target'].check_password('strongpass123')

    def test_users_holder_cannot_grant_sections_they_lack(self, client, escalation_world):
        w = escalation_world
        response = _patch_user(client, w['users_actor'], w['learner'], {'role': 'test-roles-only'})
        assert response.status_code == 403
        w['learner'].reload()
        assert w['learner'].role == 'learner'

    def test_only_admin_can_assign_admin_role(self, client, escalation_world):
        w = escalation_world
        response = _patch_user(client, w['everything_actor'], w['learner'], {'role': 'admin'})
        assert response.status_code == 403
        w['learner'].reload()
        assert w['learner'].role == 'learner'

    def test_roles_holder_cannot_create_role_with_users_section(self, client, escalation_world):
        client.force_authenticate(user=escalation_world['roles_actor'])
        response = client.post('/api/v1/auth/admin/roles/', {'name': 'test-escalate', 'sections': ['users']}, format='json')
        assert response.status_code == 403
        assert Role.objects(name='test-escalate').count() == 0

    def test_roles_holder_cannot_add_section_to_own_role(self, client, escalation_world):
        role = Role.objects(name='test-roles-only').first()
        client.force_authenticate(user=escalation_world['roles_actor'])
        response = client.patch(f'/api/v1/auth/admin/roles/{role.id}/', {'sections': ['roles', 'users']}, format='json')
        assert response.status_code == 403
        role.reload()
        assert role.sections == ['roles']

    def test_roles_holder_cannot_delete_role_it_cannot_grant(self, client, escalation_world):
        role = Role.objects(name='test-unused').first()
        client.force_authenticate(user=escalation_world['roles_actor'])
        response = client.delete(f'/api/v1/auth/admin/roles/{role.id}/')
        assert response.status_code == 403
        assert Role.objects(name='test-unused').count() == 1

    def test_roles_holder_can_still_edit_role_within_own_sections(self, client, escalation_world):
        role = Role.objects(name='test-roles-only').first()
        client.force_authenticate(user=escalation_world['roles_actor'])
        response = client.patch(f'/api/v1/auth/admin/roles/{role.id}/', {'label': 'Renamed', 'sections': ['roles']}, format='json')
        assert response.status_code == 200

    def test_admin_can_assign_admin_role(self, client, escalation_world):
        w = escalation_world
        response = _patch_user(client, w['admin_actor'], w['learner'], {'role': 'admin'})
        assert response.status_code == 200
        w['learner'].reload()
        assert w['learner'].role == 'admin'

    def test_admin_can_reset_admin_password(self, client, escalation_world):
        w = escalation_world
        response = _reset_password(client, w['admin_actor'], w['admin_target'])
        assert response.status_code == 200
