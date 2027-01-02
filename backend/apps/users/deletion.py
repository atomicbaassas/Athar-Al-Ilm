"""Delete an account together with what the learner left behind.

Collections with a `user` field go through reverse_delete_rule=CASCADE on that field
(apps/users/test_account_deletion.py fails for a new one without it). MongoEngine deletes
them before the account, so a failure leaves the account there to delete again.

Kept on purpose: content, which has no author field; the email opt-out, so that the
address is never written to again; revoked tokens, which expire by themselves.
"""
from apps.automations.models import EmailWorkflow
from apps.curriculum.models import Track
from apps.events.models import EventRegistration
from apps.features.models import FeatureFlag

# Content open to chosen learners only: the content stays, the learner's id goes.
ALLOW_LISTS = (Track, FeatureFlag, EmailWorkflow)


def delete_account(user):
    uid = str(user.id)
    for model in ALLOW_LISTS:
        model.objects(allowed_user_ids=uid).update(pull__allowed_user_ids=uid)
    # An event sign-up is matched by email only, so the address must be proved theirs.
    if user.is_verified:
        EventRegistration.objects(email__iexact=user.email).delete()
    user.delete()
