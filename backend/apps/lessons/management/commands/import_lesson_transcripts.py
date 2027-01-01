"""Import ASR transcripts from a synced athar-transcripts folder into lessons.

Matches every lesson's audio URL filename against ``<course-folder>/<stem>.json``
and stores draft segments + searchable text on the lesson document.
"""

from __future__ import annotations

import json
from pathlib import Path
from urllib.parse import unquote, urlparse

from django.core.management.base import BaseCommand, CommandError

from apps.lessons.models import Lesson
from apps.lessons.transcript_clean import clean_transcript_payload

FOLDER_MAP = {
    'assalafiyyah-ibada': 'fiqh-ya-ibada-abu-hashim',
    'ahkam-dua': 'ahkam-dua-humeid',
    'ahkam-takhtassu': 'ahkam-takhtassu',
}


def _audio_url(lesson):
    for block in lesson.content_blocks or []:
        if block.type == 'audio' and isinstance(block.body, dict) and block.body.get('url'):
            return str(block.body['url'])
    return ''


class Command(BaseCommand):
    help = 'Import draft ASR transcripts into Lesson documents (resumable/overwriting).'

    def add_arguments(self, parser):
        parser.add_argument('--dir', required=False, default='', help='Folder with synced course transcript folders')
        parser.add_argument('--force', action='store_true', help='Overwrite lessons that already have a transcript (with imports; cleans on its own with --clean-existing)')
        parser.add_argument(
            '--clean-existing',
            action='store_true',
            help='Clean, de-duplicate and regroup transcripts already stored on lessons (no folder needed).',
        )

    def clean_stored(self) -> int:
        cleaned_count = 0
        for lesson in Lesson.objects.all().only('slug', 'transcript', 'transcript_text'):
            before_text = lesson.transcript_text or ''
            tr = lesson.transcript if isinstance(lesson.transcript, dict) else {}
            source = dict(tr)
            if not source.get('text') and not source.get('segments'):
                source['text'] = before_text
            if not source.get('text') and not source.get('segments'):
                continue
            cleaned = clean_transcript_payload(source)
            if not cleaned:
                continue
            cleaned.setdefault('language', tr.get('language') or 'sw')
            cleaned.setdefault('status', tr.get('status') or 'draft')
            cleaned.setdefault('model', tr.get('model') or '')
            new_text = cleaned['text']
            if new_text != before_text or cleaned.get('segments') != (tr.get('segments') or []):
                lesson.transcript = cleaned
                lesson.transcript_text = new_text
                lesson.save(update_fields=['transcript', 'transcript_text'] if hasattr(lesson, 'save') else ['transcript', 'transcript_text'])
                cleaned_count += 1
        return cleaned_count

    def handle(self, *args, **options):
        if options.get('clean_existing'):
            n = self.clean_stored()
            self.stdout.write(self.style.SUCCESS(f'Cleaned {n} existing lesson transcripts.'))
            return
        base = Path(options['dir']).expanduser()
        if not base.is_dir():
            raise CommandError(f'Transcript folder not found: {base}')
        force = options['force']
        updated = skipped = missing = 0
        misses = []
        for lesson in Lesson.objects.all():
            if lesson.transcript_text and not force:
                skipped += 1
                continue
            url = _audio_url(lesson)
            if not url:
                misses.append((lesson.slug, 'no audio block'))
                continue
            path = urlparse(url).path
            parts = path.split('/')
            folder = parts[-2] if len(parts) >= 2 else ''
            folder = FOLDER_MAP.get(folder, folder)
            stem = Path(unquote(parts[-1])).stem
            json_path = base / folder / f'{stem}.json'
            txt_path = base / folder / f'{stem}.txt'
            if not json_path.exists() and not txt_path.exists():
                misses.append((lesson.slug, folder, stem))
                continue
            data = {}
            if json_path.exists():
                try:
                    data = json.loads(json_path.read_text(encoding='utf-8'))
                except Exception:
                    data = {}
            text = (data.get('text') if isinstance(data, dict) else '') or ''
            if not text and txt_path.exists():
                text = txt_path.read_text(encoding='utf-8')
            segments = []
            raw_segments = data.get('segments') if isinstance(data, dict) else []
            for row in raw_segments or []:
                if not isinstance(row, dict):
                    continue
                try:
                    start = float(row.get('start', 0))
                    end = float(row.get('end', 0))
                except (TypeError, ValueError):
                    continue
                seg_text = str(row.get('text', '')).strip()
                if seg_text:
                    segments.append({'start': round(start, 2), 'end': round(end, 2), 'text': seg_text})
            if not text and segments:
                text = '\n'.join(s['text'] for s in segments)
            text = text.strip()
            if not text:
                misses.append((lesson.slug, folder, stem, 'empty'))
                continue
            cleaned = clean_transcript_payload({
                'language': (data.get('language') if isinstance(data, dict) else '') or 'sw',
                'status': 'draft',
                'model': (data.get('model') if isinstance(data, dict) else '') or '',
                'text': text,
                'segments': segments,
            })
            if not cleaned or not cleaned.get('text'):
                misses.append((lesson.slug, folder, stem, 'empty-after-clean'))
                continue
            cleaned.setdefault('language', 'sw')
            cleaned.setdefault('status', 'draft')
            lesson.transcript = cleaned
            lesson.transcript_text = cleaned['text']
            lesson.save()
            updated += 1
        self.stdout.write(self.style.SUCCESS(
            f'Done. updated={updated} skipped={skipped} missing={len(misses)}'
        ))
        for miss in misses[:30]:
            self.stdout.write(f'  MISS {miss}')
