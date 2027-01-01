"""Generic Modal batch transcription for Athar lesson audio.

Input is a JSON manifest of short-lived HTTPS URLs. The manifest is deliberately
kept outside git because presigned URLs are bearer credentials.
"""
from __future__ import annotations

import json
import os
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path

import modal

app = modal.App("athar-audio-transcription")
volume = modal.Volume.from_name("athar-transcripts", create_if_missing=True)
image = (
    # CUDA + cuDNN runtime is required by CTranslate2 on GPU; debian_slim lacks it.
    modal.Image.from_registry("nvidia/cuda:12.4.1-cudnn-devel-ubuntu22.04", add_python="3.11")
    .apt_install("ffmpeg")
    .pip_install("faster-whisper>=1.1,<2", "huggingface_hub>=0.25,<2", "hf_transfer>=0.1", "requests>=2.32,<3")
)

MODEL_REPOS = {
    "large-v3-turbo": "deepdml/faster-whisper-large-v3-turbo-ct2",
    "large-v3": "Systran/faster-whisper-large-v3",
}

# T4 is the cheapest Modal GPU ($0.54/hr, 16 GB) and fits large-v3-turbo.
# Override for a batch run with ATHAR_MODAL_GPU=L4 or A10G if T4 is busy.
GPU = os.environ.get("ATHAR_MODAL_GPU", "T4")

# Swahili spelling cues for Islamic lectures. These only bias ASR spelling; audio stays truth.
DEFAULT_SW_PROMPT = (
    "Somo la Uislamu kwa Kiswahili. Maneno maarufu: Qur'ani, sura, aya, hadithi, nabii, "
    "rasul, swahaba, lauh, tahara, salat, zakka"
)

def postprocess_segments(rows: list[dict]) -> tuple[list[dict], str]:
    """Self-contained transcript cleaner shipped as part of this script (no local file mounts needed)."""
    import re as _re

    special = _re.compile(r"<\|[^<>]{0,40}\|>")
    vtrange = _re.compile(
        r"[\[\(]?\s*(?:\d{1,3}[:.])?\d{1,3}[.:]\d{1,3}\s*(?:-->|->|→|–)\s*(?:\d{1,3}[:.])?\d{1,3}[.:]\d{1,3}\s*[\]\)]?"
    )
    clock = _re.compile(r"(?<![\d:])00:\d{2}(?:\.\d+)?|(?<![\d:])\d{1,3}:\d{2}\.\d+")
    bdt = _re.compile(r"[\[{(]\s*\d{1,4}\.\d{1,4}\s*[\])}]")
    letters_all = _re.compile(r"(?<!\S)((?:[A-Za-z](?:(?:\s+)|(?:\s*-\s*))){2,}[A-Za-z])(?!\S)")
    edge = _re.compile(r"^\W+|\W+$", _re.UNICODE)
    sent_split = _re.compile(r"(?<=[.!?؟…])\s+")

    def norm(t):
        return edge.sub("", t).casefold()

    def join_let(m):
        return "".join(_re.findall(r"[A-Za-z]", m.group(1)))

    def clean_text(value):
        raw_s = str(value or "").replace("\x00", " ")
        for rgx in (special, vtrange, bdt, clock):
            raw_s = rgx.sub(" ", raw_s)
        raw_s = raw_s.replace("♪", " ").replace("\n", " ")
        raw_s = _re.sub(r"[\[{(]\s*[\])}]", " ", raw_s)
        raw_s = letters_all.sub(join_let, raw_s)
        raw_s = _re.sub(r"\s+([,.;:!?،؛])", r"\1", raw_s)
        toks = raw_s.split()
        kept = []
        for t in toks:
            kept.append(t)
            for k in (2, 1):
                while len(kept) >= k * 3:
                    a = [norm(x) for x in kept[-k:]]
                    if all(a) and a == [norm(x) for x in kept[-2*k:-k]] == [norm(x) for x in kept[-3*k:-2*k]]:
                        kept = kept[:-k]
                        continue
                    break
        return " ".join(kept).strip()

    cleaned = []
    for r in rows or []:
        txt = clean_text(r.get("text", ""))
        if not txt or not _re.search(r"[A-Za-z\u0600-\u06FF]", txt):
            continue
        if cleaned:
            prev_w = cleaned[-1]["text"].split()
            next_w = txt.split()
            for k in range(min(10, len(prev_w), len(next_w)), 1, -1):
                t = [norm(w) for w in prev_w[-k:]]
                h = [norm(w) for w in next_w[:k]]
                if all(t) and t == h:
                    txt = " ".join(next_w[k:])
                    break
        if txt:
            cleaned.append({"start": round(float(r.get("start", 0)), 2), "end": round(float(r.get("end", 0)), 2), "text": txt})

    # Sentence-level group into clean readable paragraphs (COARSE ~20–35s spans).
    story = []
    for seg in cleaned:
        parts = [p.strip() for p in sent_split.split(seg["text"]) if p and p.strip()]
        cursor = seg["start"]
        span = max(0.0, seg["end"] - seg["start"])
        total = sum(len(p) for p in parts) or 1
        for idx, p in enumerate(parts):
            dur = span * len(p) / total
            en = seg["end"] if idx == len(parts) - 1 else cursor + dur
            story.append({"start": cursor, "end": en, "text": p})
            cursor = en

    paras, buf, st, prev_end = [], [], None, 0.0
    def flush():
        nonlocal buf, st
        if not buf:
            return
        t = " ".join(buf).strip().rstrip(",;،؛: ")
        if t and t[-1] not in ".!?…":
            t += "."
        t = t[:1].upper() + t[1:]
        paras.append({"start": int(round(st or 0)), "end": round(prev_end, 2), "text": t})
        buf, st = [], None

    for p in story:
        if buf and len(" ".join(buf).split()) >= 50:
            flush()
        if st is None:
            st = p["start"]
        buf.append(p["text"])
        prev_end = p["end"]
        bw = len(" ".join(buf).split())
        if bw >= 50 or (p["text"].endswith((".", "!", "?", "؟", "…")) and bw >= 24):
            flush()
    flush()
    prose = "\n\n".join(x["text"] for x in paras)
    return cleaned, prose


def log(message: str) -> None:
    print(f"[{datetime.now(timezone.utc).isoformat()}] {message}", flush=True)


@app.function(image=image, timeout=60 * 30, volumes={"/vol": volume})
def cache_model(model_name: str = "large-v3-turbo") -> str:
    """Download one verified CTranslate2 model into the persistent Volume."""
    from huggingface_hub import snapshot_download

    repo_id = MODEL_REPOS[model_name]
    target = Path("/vol/models") / model_name
    target.mkdir(parents=True, exist_ok=True)
    os.environ["HF_HUB_ENABLE_HF_TRANSFER"] = "1"
    log(f"model cache start model={model_name} repo={repo_id} target={target}")
    started = time.perf_counter()
    snapshot_download(repo_id=repo_id, local_dir=str(target), local_dir_use_symlinks=False)
    volume.commit()
    elapsed = time.perf_counter() - started
    log(f"model cache complete model={model_name} seconds={elapsed:.2f}")
    return str(target)


@app.function(
    image=image,
    gpu=GPU,
    timeout=300,
    volumes={"/data": volume},
    retries=2,
)
def transcribe_one(item: dict, model_name: str = "large-v3-turbo", overwrite: bool = False) -> dict:
    """Download one presigned object and write all resumable outputs."""
    import subprocess

    import numpy as np
    import requests
    from faster_whisper import WhisperModel

    output = Path("/data") / item["course"] / item["relative_path"]
    output.parent.mkdir(parents=True, exist_ok=True)
    # Do not use Path.with_suffix() here: filenames like "33-33.-title.opus"
    # contain another dot, and with_suffix would truncate them to "33-33.txt".
    base = output.stem
    json_path = output.parent / f"{base}.json"
    txt_path = output.parent / f"{base}.txt"
    timestamped_path = output.parent / f"{base}.timestamped.txt"
    progress = output.parent / "progress" / f"{base}.json"
    if not overwrite and json_path.exists() and txt_path.exists():
        try:
            existing = json.loads(json_path.read_text())
            if existing.get("segments") is not None and txt_path.stat().st_size > 0:
                return {"status": "skipped", "path": item["relative_path"], "course": item["course"]}
        except (json.JSONDecodeError, OSError):
            pass  # partial/corrupt output: redo below

    started = time.perf_counter()
    response = requests.get(item["url"], timeout=120)
    response.raise_for_status()
    audio_download_seconds = time.perf_counter() - started
    with tempfile.NamedTemporaryFile(suffix=Path(item["relative_path"]).suffix) as source:
        source.write(response.content)
        source.flush()
        model_started = time.perf_counter()
        model = WhisperModel(
            f"/data/models/{model_name}",
            device="cuda",
            compute_type="float16",
            local_files_only=True,
        )
        model_load_seconds = time.perf_counter() - model_started
        print(f"[{datetime.now(timezone.utc).isoformat()}] model_load_seconds={model_load_seconds:.2f}", flush=True)
        transcription_started = time.perf_counter()
        # Decode with ffmpeg directly: avoids faster-whisper's PyAV version coupling.
        decoded = subprocess.run(
            [
                "ffmpeg", "-nostdin", "-i", source.name,
                "-f", "f32le", "-ac", "1", "-ar", "16000", "-loglevel", "error",
                "pipe:1",
            ],
            check=True,
            capture_output=True,
        )
        audio = np.frombuffer(decoded.stdout, dtype=np.float32)
        lang = item.get("language") or "sw"
        initial_prompt = item.get("initial_prompt") or (DEFAULT_SW_PROMPT if lang == "sw" else None)
        segments, info = model.transcribe(
            audio,
            language=lang,
            task="transcribe",
            initial_prompt=initial_prompt,
            # Context propagation across 30s windows reduces cold-start fragments & orphan letters.
            condition_on_previous_text=True,
            word_timestamps=True,
            hallucination_silence_threshold=2.0,
            vad_filter=True,
            vad_parameters={"min_silence_duration_ms": 500, "speech_pad_ms": 400},
            compression_ratio_threshold=2.2,
            no_speech_threshold=0.55,
            temperature=[0.0, 0.2, 0.4, 0.6, 0.8, 1.0],
            beam_size=5,
        )
        raw_rows = [
            {"start": round(s.start, 3), "end": round(s.end, 3), "text": s.text.strip()}
            for s in segments
        ]
        rows, prose = postprocess_segments(raw_rows)
        transcription_seconds = time.perf_counter() - transcription_started

    realtime_factor = info.duration / transcription_seconds if transcription_seconds else 0
    word_count = len(prose.split())
    wpm = word_count / (info.duration / 60) if info.duration else 0
    print(
        f"[{datetime.now(timezone.utc).isoformat()}] audio_download_seconds={audio_download_seconds:.2f} "
        f"transcription_seconds={transcription_seconds:.2f} realtime_speedup={realtime_factor:.2f}x "
        f"words={word_count} wpm={wpm:.1f}",
        flush=True,
    )

    metadata = {
        "source": item["relative_path"],
        "course": item["course"],
        "language": info.language,
        "duration": info.duration,
        "model": model_name,
        "audio_download_seconds": audio_download_seconds,
        "model_load_seconds": model_load_seconds,
        "transcription_seconds": transcription_seconds,
        "realtime_speedup": realtime_factor,
        "word_count": word_count,
        "wpm": wpm,
        "settings": {
            "task": "transcribe",
            "condition_on_previous_text": True,
            "word_timestamps": True,
            "hallucination_silence_threshold": 2.0,
            "vad_filter": True,
            "vad_parameters": {"min_silence_duration_ms": 500, "speech_pad_ms": 400},
            "compression_ratio_threshold": 2.2,
            "no_speech_threshold": 0.55,
            "beam_size": 5,
            "cleaned": True,
        },
        "text": prose,
        "segments": rows,
    }
    txt_path.write_text((prose + "\n") if prose else "")
    timestamped_path.write_text(
        "\n".join(f"[{x['start']:.3f} --> {x['end']:.3f}] {x['text']}" for x in raw_rows) + "\n"
    )
    # JSON last: its presence marks a complete output pair.
    json_path.write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n")
    progress.parent.mkdir(exist_ok=True)
    progress.write_text(json.dumps({"path": item["relative_path"], "updated_at": time.time()}, indent=2) + "\n")
    volume.commit()
    return {
        "status": "transcribed",
        "path": item["relative_path"],
        "course": item["course"],
        "duration": info.duration,
        "segments": len(rows),
    }


@app.function(image=modal.Image.debian_slim(), volumes={"/data": volume})
def finalize_progress(results: list[dict], course: str) -> None:
    directory = Path("/data") / course
    directory.mkdir(parents=True, exist_ok=True)
    (directory / "progress.json").write_text(
        json.dumps({"course": course, "updated_at": time.time(), "files": results}, indent=2) + "\n"
    )
    volume.commit()


@app.local_entrypoint()
def main(manifest: str, model: str = "large-v3-turbo", force: bool = False):
    """Run a manifest in parallel. Pass --force to re-decode files that already have outputs on the Volume."""
    items = json.loads(Path(manifest).read_text())
    results = list(transcribe_one.map(items, kwargs={"model_name": model, "overwrite": force}))
    for course in sorted({item["course"] for item in items}):
        finalize_progress.remote([r for r in results if r["course"] == course], course)
    for result in results:
        print(json.dumps(result, ensure_ascii=False))


@app.local_entrypoint(name="cache")
def cache(model: str = "large-v3-turbo"):
    print(cache_model.remote(model), flush=True)
