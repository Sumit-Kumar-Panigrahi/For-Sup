"""
Generate the seven fixed-voice Hindi narration chapters.

Provider : Microsoft Edge Neural TTS (edge-tts)
Voice    : hi-IN-MadhurNeural  (Hindi - India, Male, Neural)
Rate     : -8%
Pitch    : -2Hz

The script reads the exact paragraphs from src/content/story.ts so the spoken
narration always matches the approved on-screen text. Only the paragraphs are
narrated (not the chapter titles), matching the original narration brief.

Requirements:
    pip install edge-tts
Run from the project root:
    python scripts/generate-narration.py                            # all seven
    python scripts/generate-narration.py chapter-03 chapter-04      # selected only
"""

from __future__ import annotations

import argparse
import asyncio
import json
import re
from pathlib import Path
from typing import TypedDict

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
STORY_FILE = ROOT / "src" / "content" / "story.ts"
OUT_DIR = ROOT / "public" / "media" / "audio" / "narration"

VOICE_ID = "hi-IN-MadhurNeural"
RATE = "-8%"
PITCH = "-2Hz"


class Chapter(TypedDict):
    id: str
    title: str
    paragraphs: list[str]


def parse_story(ts_text: str) -> list[Chapter]:
    """Extract id, title and exact paragraph strings from story.ts."""
    chapters: list[Chapter] = []

    # Each chapter object starts with `id: 'chapter-XX',` and has a `title:` line.
    chapter_pattern = re.compile(
        r"id:\s*'(chapter-\d{2})',\s*\n\s*number:\s*'\d{2}',\s*\n\s*title:\s*'([^']*)',",
        re.MULTILINE,
    )
    matches = list(chapter_pattern.finditer(ts_text))

    for idx, match in enumerate(matches):
        start = match.end()
        end = matches[idx + 1].start() if idx + 1 < len(matches) else len(ts_text)
        block = ts_text[start:end]

        paragraphs_match = re.search(r"paragraphs:\s*\[(.*?)\n\s*\],", block, re.DOTALL)
        if not paragraphs_match:
            raise RuntimeError(f"No paragraphs found for {match.group(1)}")

        paragraphs: list[str] = []
        for line in paragraphs_match.group(1).splitlines():
            stripped = line.strip()
            if not stripped:
                continue
            m = re.fullmatch(r"'(.+)',?", stripped)
            if not m:
                raise RuntimeError(f"Unexpected paragraph line in {match.group(1)}: {stripped!r}")
            paragraphs.append(m.group(1))

        chapters.append(
            {
                "id": match.group(1),
                "title": match.group(2),
                "paragraphs": paragraphs,
            }
        )

    return chapters


def build_script(chapter: Chapter) -> str:
    """Join paragraphs with blank lines so each one gets a natural pause."""
    return "\n\n".join(p.strip() for p in chapter["paragraphs"] if p.strip())


async def generate_chapter(chapter: Chapter) -> dict[str, object]:
    text = build_script(chapter)
    out_path = OUT_DIR / f"{chapter['id']}.mp3"
    tmp_path = out_path.with_name(f"{out_path.name}.tmp")
    max_attempts = 5

    for attempt in range(1, max_attempts + 1):
        communicate = edge_tts.Communicate(
            text=text,
            voice=VOICE_ID,
            rate=RATE,
            pitch=PITCH,
        )
        try:
            await communicate.save(str(tmp_path))
            if tmp_path.stat().st_size == 0:
                raise RuntimeError(f"No audio data generated for {chapter['id']}")
            tmp_path.replace(out_path)
            break
        except edge_tts.exceptions.NoAudioReceived:
            if attempt == max_attempts:
                raise
            print(f"  No audio received (attempt {attempt}/{max_attempts}); retrying...")
            await asyncio.sleep(2**attempt)
        finally:
            if tmp_path.exists():
                tmp_path.unlink()

    return {
        "id": chapter["id"],
        "file": str(out_path.relative_to(ROOT)).replace("\\", "/"),
        "sizeBytes": out_path.stat().st_size,
        "paragraphCount": len(chapter["paragraphs"]),
        "charCount": len(text),
    }


def parse_selected_chapters() -> list[str]:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "chapters",
        nargs="*",
        metavar="chapter-XX",
        help="Optional chapter ids to regenerate (defaults to all seven).",
    )
    return parser.parse_args().chapters


async def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    chapters = parse_story(STORY_FILE.read_text(encoding="utf-8"))

    if len(chapters) != 7:
        raise RuntimeError(f"Expected 7 chapters, found {len(chapters)}")

    requested = parse_selected_chapters()
    known_ids = {chapter["id"] for chapter in chapters}
    unknown = [chapter_id for chapter_id in requested if chapter_id not in known_ids]
    if unknown:
        raise SystemExit(f"Unknown chapter id(s): {', '.join(unknown)}")
    selected_ids = set(requested) if requested else known_ids

    manifest_path = OUT_DIR / "narration-manifest.json"
    existing_by_id: dict[str, dict[str, object]] = {}
    if requested and manifest_path.exists():
        existing_manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        existing_by_id = {
            str(item["id"]): item for item in existing_manifest.get("chapters", [])
        }

    print(f"Voice: {VOICE_ID}  rate: {RATE}  pitch: {PITCH}")
    results_by_id: dict[str, dict[str, object]] = dict(existing_by_id)
    for chapter in chapters:
        if chapter["id"] not in selected_ids:
            if chapter["id"] not in existing_by_id:
                raise RuntimeError(f"Missing existing manifest entry for {chapter['id']}")
            print(f"Keeping {chapter['id']}.mp3 unchanged.")
            continue
        print(f"Generating {chapter['id']}.mp3 ({len(chapter['paragraphs'])} paragraphs)...")
        info = await generate_chapter(chapter)
        print(f"  {info['file']} — {info['sizeBytes']:,} bytes")
        results_by_id[chapter["id"]] = info
        await asyncio.sleep(1.5)

    results = [results_by_id[chapter["id"]] for chapter in chapters]
    manifest = {
        "provider": "Microsoft Edge Neural TTS (edge-tts)",
        "voiceId": VOICE_ID,
        "language": "hi-IN",
        "gender": "Male",
        "rate": RATE,
        "pitch": PITCH,
        "chapters": results,
    }
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Manifest written to {manifest_path.relative_to(ROOT)}")


if __name__ == "__main__":
    asyncio.run(main())
