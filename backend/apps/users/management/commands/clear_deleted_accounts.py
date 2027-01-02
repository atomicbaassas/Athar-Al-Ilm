"""Count, and with --delete clear, records of accounts that no longer exist.

Accounts deleted before delete_account() (apps/users/deletion.py) left records behind.
Event sign-ups cannot be found this way: they hold an email address and no account id.
"""
from bson import ObjectId
from django.core.management.base import BaseCommand, CommandError

from apps.users.deletion import ALLOW_LISTS
from apps.users.models import User


def _raw(model):
    """pymongo, because a mongoengine query creates missing indexes first."""
    return model._get_db()[model._get_collection_name()]


def _gone(ids):
    """Asked after the ids were read, so an account made meanwhile is never taken for gone."""
    return list(set(ids) - set(_raw(User).distinct('_id', {'_id': {'$in': list(ids)}})))


class Command(BaseCommand):
    help = 'Count the records left by deleted accounts. Changes nothing without --delete.'

    def add_arguments(self, parser):
        parser.add_argument('--delete', action='store_true', help='Delete them. Cannot be undone.')

    def handle(self, *args, **options):
        if not _raw(User).find_one({}, {'_id': 1}):
            raise CommandError('No accounts in this database, so every record would look left over.')
        total = 0
        for model, field in User._meta['delete_rules']:
            rows = _raw(model)
            query = {field: {'$in': _gone(rows.distinct(field))}}
            total += self._report(rows, query)
            if options['delete']:
                rows.delete_many(query)
        for model in ALLOW_LISTS:
            rows = _raw(model)
            listed = [ObjectId(i) for i in rows.distinct('allowed_user_ids') if ObjectId.is_valid(i)]
            gone = {'$in': [str(i) for i in _gone(listed)]}
            query = {'allowed_user_ids': gone}
            total += self._report(rows, query)
            if options['delete']:
                rows.update_many(query, {'$pull': query})
        self.stdout.write(f'{total} cleared' if options['delete'] else f'{total} left; --delete clears them')

    def _report(self, rows, query):
        count = rows.count_documents(query)
        self.stdout.write(f'{rows.name}: {count}')
        return count
