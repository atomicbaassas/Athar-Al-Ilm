import math
from mongoengine import Q
from rest_framework import serializers
from .models import Lesson, ContentBlock


class ContentBlockSerializer(serializers.Serializer):
    type = serializers.CharField()
    order = serializers.IntegerField()
    body = serializers.SerializerMethodField()

    def get_body(self, obj):
        raw = obj.body if hasattr(obj, 'body') else (obj.get('body') if isinstance(obj, dict) else {})
        body = dict(raw or {})
        # Never leak quiz answer keys to the learner client.
        if (getattr(obj, 'type', None) or (obj.get('type') if isinstance(obj, dict) else None)) == 'quiz':
            body.pop('correct', None)
        return body


class LessonListSerializer(serializers.Serializer):
    id = serializers.SerializerMethodField()
    title = serializers.CharField()
    slug = serializers.CharField()
    summary = serializers.CharField()
    order = serializers.IntegerField()
    estimated_minutes = serializers.IntegerField()

    def get_id(self, obj):
        return str(obj.id)


class LessonDetailSerializer(LessonListSerializer):
    subject_id = serializers.SerializerMethodField()
    subject_title = serializers.SerializerMethodField()
    subject_slug = serializers.SerializerMethodField()
    track_slug = serializers.SerializerMethodField()
    track_title = serializers.SerializerMethodField()
    is_beta = serializers.SerializerMethodField()
    is_truncated = serializers.SerializerMethodField()
    needs_enrollment = serializers.SerializerMethodField()
    content_blocks = serializers.SerializerMethodField()
    transcript = serializers.SerializerMethodField()
    prev_lesson = serializers.SerializerMethodField()
    next_lesson = serializers.SerializerMethodField()
    # Translatable text — overridden to serve the active translation when present.
    title = serializers.SerializerMethodField()
    summary = serializers.SerializerMethodField()
    meta_title = serializers.SerializerMethodField()
    meta_description = serializers.SerializerMethodField()
    og_image = serializers.CharField(default='')
    # Language switcher support.
    active_lang = serializers.SerializerMethodField()
    available_languages = serializers.SerializerMethodField()

    def _translated(self, obj, field):
        tr = self.context.get('translation')
        if tr and isinstance(tr.get(field), str) and tr[field].strip():
            return tr[field]
        return getattr(obj, field, '') or ''

    def get_title(self, obj):
        return self._translated(obj, 'title')

    def get_summary(self, obj):
        return self._translated(obj, 'summary')

    def get_meta_title(self, obj):
        return self._translated(obj, 'meta_title')

    def get_meta_description(self, obj):
        return self._translated(obj, 'meta_description')

    def get_active_lang(self, obj):
        return self.context.get('active_lang', '')

    def get_available_languages(self, obj):
        return self.context.get('available_languages', [])

    def get_subject_id(self, obj):
        return str(obj.subject.id)

    def get_subject_title(self, obj):
        return obj.subject.title

    def get_subject_slug(self, obj):
        return obj.subject.slug

    def get_track_slug(self, obj):
        return self.context.get('track_slug', '')

    def get_track_title(self, obj):
        return self.context.get('track_title', '')

    def get_is_beta(self, obj):
        return bool(self.context.get('track_is_beta', False))

    def get_is_truncated(self, obj):
        return self.context.get('truncate', False)

    def get_needs_enrollment(self, obj):
        return self.context.get('needs_enrollment', False)

    def get_content_blocks(self, obj):
        translation = self.context.get('translation')
        if translation is not None:
            blocks = sorted(translation.get('content_blocks', []), key=lambda b: b.get('order', 0))
        else:
            blocks = sorted(obj.content_blocks, key=lambda b: b.order)
        if self.context.get('needs_enrollment', False):
            # Authenticated but not enrolled — send no content
            return []
        if self.context.get('truncate', False):
            visible = max(1, math.ceil(len(blocks) * 0.25))
            blocks = blocks[:visible]
        return ContentBlockSerializer(blocks, many=True).data

    def get_transcript(self, obj):
        if self.context.get('needs_enrollment', False) or self.context.get('truncate', False):
            return None
        tr = obj.transcript or {}
        if not isinstance(tr, dict):
            return None
        text = tr.get('text') or obj.transcript_text or ''
        segments = tr.get('segments') or []
        if not text and not segments:
            return None
        return {
            'language': tr.get('language') or 'sw',
            'status': tr.get('status') or 'draft',
            'model': tr.get('model') or '',
            'text': text,
            'segments': segments,
        }

    def get_prev_lesson(self, obj):
        # Lessons sharing an order value are ordered by id so none is skipped.
        prev = Lesson.objects(
            Q(order__lt=obj.order) | Q(order=obj.order, id__lt=obj.id),
            subject=obj.subject, status='published',
        ).order_by('-order', '-id').first()
        return {'slug': prev.slug, 'title': prev.title} if prev else None

    def get_next_lesson(self, obj):
        nxt = Lesson.objects(
            Q(order__gt=obj.order) | Q(order=obj.order, id__gt=obj.id),
            subject=obj.subject, status='published',
        ).order_by('order', 'id').first()
        return {'slug': nxt.slug, 'title': nxt.title} if nxt else None
