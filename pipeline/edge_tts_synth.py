#!/usr/bin/env python3
"""Synthesizes Spanish neural speech with Edge TTS and emits word timestamps."""

import argparse
import asyncio
import json
import sys
from pathlib import Path
import edge_tts


async def synth_once(text: str, voice: str, rate: str, out_mp3: Path, out_words: Path | None) -> int:
    comm = edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary")
    words = []
    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    tmp_mp3 = out_mp3.with_suffix(".tmp.mp3")
    with tmp_mp3.open("wb") as f:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                words.append(
                    {
                        "t": round(chunk["offset"] / 1e7, 3),
                        "d": round(chunk["duration"] / 1e7, 3),
                        "w": chunk["text"],
                    }
                )
    if not tmp_mp3.exists() or tmp_mp3.stat().st_size < 256:
        raise RuntimeError("Edge TTS devolvió audio vacío")
    tmp_mp3.replace(out_mp3)
    if out_words is not None:
        out_words.parent.mkdir(parents=True, exist_ok=True)
        out_words.write_text(json.dumps(words, ensure_ascii=False), encoding="utf-8")
    return len(words)


async def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--text", required=True)
    parser.add_argument("--voice", default="es-VE-SebastianNeural")
    parser.add_argument("--rate", default="+6%")
    parser.add_argument("--out", required=True)
    parser.add_argument("--words", default="")
    args = parser.parse_args()

    out_mp3 = Path(args.out)
    out_words = Path(args.words) if args.words else None

    last_err = None
    for attempt in range(1, 5):
        try:
            count = await synth_once(args.text, args.voice, args.rate, out_mp3, out_words)
            print(f"OK edge-tts ({args.voice}, {args.rate}): {count} palabras -> {out_mp3.name}")
            return
        except Exception as err:
            last_err = err
            print(f"[edge-tts] Intento {attempt}/4 falló: {err}", file=sys.stderr)
            if attempt < 4:
                await asyncio.sleep(1.5 * attempt)
    raise RuntimeError(f"Edge TTS falló tras 4 intentos: {last_err}")


if __name__ == "__main__":
    asyncio.run(main())
