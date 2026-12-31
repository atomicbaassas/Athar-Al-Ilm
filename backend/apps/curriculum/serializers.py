from rest_framework import serializers
from apps.features.service import feature_enabled
from .models import Track, Subject


def _track_language_codes(track):
    """Distinct translation language codes present in a track's published lessons.

    Uses an aggregation that returns only the dict keys, so the (potentially
    large) translation payloads are never pulled into memory.
    """
    from apps.lessons.models import Lesson
    subject_ids = list(Subject.objects(track=track, is_published=True).scalar('id'))
    if not subject_ids:
        return set()
    pipeline = [
        {'$match': {'subject': {'$in': subject_ids}, 'status': 'published',
                    'translations': {'$exists': True, '$ne': {}}}},
        {'$project': {'langs': {'$map': {
            'input': {'$objectToArray': '$translations'}, 'as': 'kv', 'in': '$$kv.k'}}}},
        {'$unwind': '$langs'},
        {'$group': {'_id': None, 'codes': {'$addToSet': '$langs'}}},
    ]
    res = list(Lesson.objects.aggregate(pipeline))
    return set(res[0]['codes']) if res else set()


def track_languages(track):
    """Enabled offered languages a track has translations for (with display info)."""
    codes = _track_language_codes(track)
    if not codes:
        return []
    from apps.translations.models import TranslationSettings
    return [
        {'code': l.code, 'name': l.name, 'native_name': l.native_name or '', 'rtl': bool(l.rtl)}
        for l in TranslationSettings.get_solo().enabled_languages() if l.code in codes
    ]


def track_counts(tracks):
    """{track id: (published subjects, published lessons)} in two queries, however many tracks."""
    from apps.lessons.models import Lesson
    subjects = list(Subject.objects(track__in=tracks, is_published=True).only('id', 'track').as_pymongo())
    per_subject = {row['_id']: row['n'] for row in Lesson.objects.aggregate([
        {'$match': {'subject': {'$in': [s['_id'] for s in subjects]}, 'status': 'published'}},
        {'$group': {'_id': '$subject', 'n': {'$sum': 1}}},
    ])}
    counts = {t.id: (0, 0) for t in tracks}
    for s in subjects:
        n_subjects, n_lessons = counts[s['track']]
        counts[s['track']] = (n_subjects + 1, n_lessons + per_subject.get(s['_id'], 0))
    return counts


class TrackSerializer(serializers.Serializer):
    id = serializers.SerializerMethodField()
    title = serializers.CharField()
    slug = serializers.CharField()
    description = serializers.CharField()
    thumbnail_url = serializers.CharField()
    order = serializers.IntegerField()
    is_published = serializers.SerializerMethodField()
    languages = serializers.SerializerMethodField()
    category = serializers.SerializerMethodField()
    level = serializers.SerializerMethodField()
    is_beta = serializers.SerializerMethodField()
    audience = serializers.SerializerMethodField()
    allowed_user_ids = serializers.SerializerMethodField()

    def to_representation(self, obj):
        data = super().to_representation(obj)
        # Only the public list passes counts.
        counts = self.context.get('counts')
        if counts is not None:
            data['subject_count'], data['lesson_count'] = counts[obj.id]
        return data

    def get_id(self, obj):
        return str(obj.id)

    def get_is_published(self, obj):
        return obj.is_published

    def get_languages(self, obj):
        # Skip the extra aggregation for admin list/CRUD responses.
        if self.context.get('admin'):
            return []
        return track_languages(obj)

    def get_is_beta(self, obj):
        return obj.audience == 'selected'

    def get_audience(self, obj):
        # Admin-only — never reveal restriction internals in public responses.
        return obj.audience if self.context.get('admin') else None

    def get_allowed_user_ids(self, obj):
        # Admin-only — would otherwise leak which users are beta testers.
        return list(obj.allowed_user_ids or []) if self.context.get('admin') else None

    def get_category(self, obj):
        if not obj.category:
            return None
        request = self.context.get('request')
        user = request.user if request else None
        icon_url = obj.category.icon_url if feature_enabled('learn_page_media', user) else ''
        return {'slug': obj.category.slug, 'title': obj.category.title, 'icon_url': icon_url}

    def get_level(self, obj):
        if not obj.category or not obj.level_slug:
            return None
        level = next((l for l in obj.category.levels if l.slug == obj.level_slug), None)
        return {'slug': level.slug, 'name': level.name} if level else None


class SubjectListSerializer(serializers.Serializer):
    id = serializers.SerializerMethodField()
    title = serializers.CharField()
    slug = serializers.CharField()
    description = serializers.CharField()
    thumbnail_url = serializers.CharField()
    order = serializers.IntegerField()
    is_published = serializers.SerializerMethodField()
    track_slug = serializers.SerializerMethodField()

    def get_id(self, obj):
        return str(obj.id)

    def get_is_published(self, obj):
        return obj.is_published

    def get_track_slug(self, obj):
        return obj.track.slug if obj.track else ''


class TrackDetailSerializer(TrackSerializer):
    subjects = serializers.SerializerMethodField()
    meta_title = serializers.CharField(default='')
    meta_description = serializers.CharField(default='')
    og_image = serializers.CharField(default='')

    def get_subjects(self, obj):
        subjects = Subject.objects(track=obj, is_published=True).order_by('order')
        return SubjectListSerializer(subjects, many=True).data


class SubjectDetailSerializer(SubjectListSerializer):
    track_id = serializers.SerializerMethodField()
    track_title = serializers.SerializerMethodField()
    track_slug = serializers.SerializerMethodField()
    is_beta = serializers.SerializerMethodField()
    lessons = serializers.SerializerMethodField()
    audio_access = serializers.SerializerMethodField()
    meta_title = serializers.CharField(default='')
    meta_description = serializers.CharField(default='')
    og_image = serializers.CharField(default='')

    def get_audio_access(self, obj):
        return self.context.get('audio_access', 'login')

    def get_track_id(self, obj):
        return str(obj.track.id)

    def get_track_title(self, obj):
        return obj.track.title

    def get_track_slug(self, obj):
        return obj.track.slug

    def get_is_beta(self, obj):
        return bool(obj.track and obj.track.audience == 'selected')

    def get_lessons(self, obj):
        from apps.lessons.serializers import LessonListSerializer
        from apps.lessons.models import Lesson
        lessons = list(Lesson.objects(subject=obj, status='published').order_by('order'))
        rows = LessonListSerializer(lessons, many=True).data
        access = self.context.get('audio_access', 'login')
        track_language = self.context.get('track_language', '')
        out = []
        for lesson, row in zip(lessons, rows):
            out.append({**row, 'audio': _lesson_audio(lesson, access, track_language)})
        return out


def _lesson_audio(lesson, access, track_language):
    """First audio block of the lesson, mirroring LessonDetailView's gate:
    only enrolled learners get audio. Uses the learner's preferred translation
    the same way the lesson page does."""
    if access != 'ok':
        return None
    blocks = lesson.content_blocks
    translation = (lesson.translations or {}).get(track_language) if track_language else None
    if translation is not None:
        blocks = [
            {'type': b.get('type'), 'order': b.get('order', 0), 'body': b.get('body') or {}}
            for b in translation.get('content_blocks', [])
        ]
    else:
        blocks = [{'type': b.type, 'order': b.order, 'body': b.body or {}} for b in blocks]
    for block in sorted(blocks, key=lambda b: b['order'] or 0):
        if block['type'] != 'audio':
            continue
        body = block['body']
        url = body.get('url')
        if not url:
            continue
        return {
            'url': url,
            'speaker': body.get('speaker') or '',
            'caption': body.get('caption') or '',
        }
    return None
