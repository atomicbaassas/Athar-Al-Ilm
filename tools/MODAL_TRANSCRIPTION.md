# Modal transcription

`modal_transcribe.py` accepts a manifest containing short-lived HTTPS URLs. Do
not commit the manifest: presigned URLs are bearer credentials.

```json
[
  {
    "course": "fiqh-ya-ibada-abu-hashim",
    "relative_path": "01-1-adabu.opus",
    "url": "<short-lived URL>",
    "language": "sw",
    "initial_prompt": "Swahili lecture. Arabic terms: ..."
  }
]
```

Run a benchmark or batch:

```bash
modal run tools/modal_transcribe.py::main --manifest /secure/path/manifest.json
modal run tools/modal_transcribe.py::main --manifest /secure/path/manifest.json --model large-v3
```

The persistent `athar-transcripts` Volume stores `.txt`, `.timestamped.txt`,
`.json`, and a per-course `progress.json`. The function uses `map()` with
bounded retries and skips files whose JSON and TXT outputs already exist.

GPU defaults to `T4` (cheapest Modal GPU, $0.54/hr, 16 GB — enough for
`large-v3-turbo`). Override for a batch run with `ATHAR_MODAL_GPU=L4` or
`ATHAR_MODAL_GPU=A10G` if T4 capacity is busy:

```bash
ATHAR_MODAL_GPU=L4 modal run tools/modal_transcribe.py::main --manifest /secure/path/manifest.json
```

## Accuracy upgrade and `--force`

Decoding now uses context propagation across 30s chunks (`condition_on_previous_text=True`),
word timestamps + hallucination-silence removal, wider speech padding to stop words being
cut mid-fragment, and a VAD prompt tuned for Swahili Islamic terminology. A mechanical post-pass
removes `<|...|>` SOT tokens, `[... --> ...]` timestamps, overlapping chunk phrases and letter loops.

Re-decode files that already exist on the Volume (instead of skipping them) with `--force`:

```bash
modal run tools/modal_transcribe.py::main --manifest /secure/path/manifest.json --model large-v3 --force
```

## Clean existing stored transcripts (no GPU needed)

Two complementary paths clean transcripts without re-transcribing audio:

1. **In the UI immediately (runtime):** `LessonTranscript.vue` normalises and groups segments as it
   renders, strips embedded timestamp strings, merges sliding-window overlap and broken letter runs,
   collapses repetition loops, and turns tiny per-2s rows into readable ~20–35s paragraphs with a single
   clickable `m:ss` button that plays from that moment.
2. **In MongoDB (persistent clean + clean full-text search index):** run on the backend to clean and
   regroup all lessons whose transcripts are already imported:

```bash
python manage.py import_lesson_transcripts --clean-existing
# Re-import from a re-parsed/synced transcript folder (overwriting & cleaning):
python manage.py import_lesson_transcripts --dir /path/to/transcripts --force
```
