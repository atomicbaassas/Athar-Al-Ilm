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
def transcribe_one(item: dict, model_name: str = "large-v3-turbo") -> dict:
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
    if json_path.exists() and txt_path.exists():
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
        audio = np.frombuffer(decoded.stdout, dtype=np.float32).copy()
        # Some Opus files decode with out-of-range spikes (>1.0); Whisper's
        # feature extractor can then collapse into repeated-token loops.
        if audio.size and not np.isfinite(audio).all():
            audio = np.nan_to_num(audio, nan=0.0, posinf=1.0, neginf=-1.0)
        peak = float(np.max(np.abs(audio))) if audio.size else 0.0
        if peak > 1.0:
            print(f"[{datetime.now(timezone.utc).isoformat()}] clipping audio peak={peak:.2f}", flush=True)
            audio = np.clip(audio, -1.0, 1.0)
        segments, info = model.transcribe(
            audio,
            language=item.get("language", "sw"),
            task="transcribe",
            initial_prompt=item.get("initial_prompt") or None,
            condition_on_previous_text=False,
            vad_filter=True,
            compression_ratio_threshold=2.4,
            no_speech_threshold=0.6,
            beam_size=5,
        )
        rows = [
            {"start": round(s.start, 3), "end": round(s.end, 3), "text": s.text.strip()}
            for s in segments
        ]
        transcription_seconds = time.perf_counter() - transcription_started

    realtime_factor = info.duration / transcription_seconds if transcription_seconds else 0
    word_count = len(" ".join(x["text"] for x in rows).split())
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
            "condition_on_previous_text": False,
            "vad_filter": True,
            "compression_ratio_threshold": 2.4,
            "no_speech_threshold": 0.6,
        },
        "segments": rows,
    }
    txt_path.write_text("\n".join(x["text"] for x in rows) + "\n")
    timestamped_path.write_text(
        "\n".join(f"[{x['start']:.3f} --> {x['end']:.3f}] {x['text']}" for x in rows) + "\n"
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
def main(manifest: str, model: str = "large-v3-turbo"):
    """Run a manifest in parallel; rerunning skips completed JSON/TXT pairs."""
    items = json.loads(Path(manifest).read_text())
    results = list(transcribe_one.map(items, kwargs={"model_name": model}))
    for course in sorted({item["course"] for item in items}):
        finalize_progress.remote([r for r in results if r["course"] == course], course)
    for result in results:
        print(json.dumps(result, ensure_ascii=False))


@app.local_entrypoint(name="cache")
def cache(model: str = "large-v3-turbo"):
    print(cache_model.remote(model), flush=True)
