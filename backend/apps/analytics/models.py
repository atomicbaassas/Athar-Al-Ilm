from mongoengine import DictField, Document, StringField


class VitalDaily(Document):
    """Page speed of one day, page type, device and metric: a count per fixed bucket, never one record per visit."""
    date = StringField(required=True)       # UTC day, YYYY-MM-DD
    page = StringField(required=True)
    device = StringField(required=True)
    metric = StringField(required=True)
    buckets = DictField()                   # {bucket index: visits}, edges in vitals.py

    meta = {
        'collection': 'vital_daily',
        'indexes': [{'fields': ['date', 'page', 'device', 'metric'], 'unique': True}],
    }
