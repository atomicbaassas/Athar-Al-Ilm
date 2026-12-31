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
