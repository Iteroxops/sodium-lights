#!/usr/bin/env python3
"""Check the game's prose for the tics that make text read as machine-made.

Not proof of anything. A tripwire. Run: python3 tools/lint_voice.py
Exit code 1 if anything trips. See STYLE.md for the why.
"""
import re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = ["js/data.js", "js/passages.js", "js/game.js", "js/events.js", "js/layout.js", "js/extras.js", "js/story.js", "js/map.js", "index.html"]

BANNED = {
    "—": "em dash: use a full stop, comma or colon",
    "–": "en dash: same",
    r"\bdelve": "delve",
    r"\btapestry\b": "tapestry",
    r"\btestament to\b": "testament to",
    r"\bneon[- ]soaked\b": "neon-soaked",
    r"\bneon[- ]drenched\b": "neon-drenched",
    r"\bnot just\b.{0,40}\bit'?s\b": "'not just X, it's Y'",
    r"\bpalpable\b": "palpable",
    r"\bsymphony of\b": "symphony of",
    r"\ba dance of\b": "a dance of",
    r"\bbustling\b": "bustling",
    r"\bseamless(ly)?\b": "seamless",
    r"\bin the heart of\b": "in the heart of",
    r"\bever[- ]evolving\b": "ever-evolving",
    r"\bunleash": "unleash",
    r"\bembark": "embark",
    r"\brealm\b": "realm",
    r"\bvibrant\b": "vibrant",
    r"\bnavigate the\b": "navigate the",
    r"\bintricate\b": "intricate",
    r"\bboasts?\b": "boasts",
    r"\bgritty\b": "gritty",
    r"\bdystopian\b": "dystopian (show it, don't label it)",
    r"\bcyberpunk\b": "cyberpunk (same)",
    r"\bit'?s worth noting\b": "it's worth noting",
    r"\bmoreover\b": "moreover",
    r"\bfurthermore\b": "furthermore",
    r"\bA mix of\b": "a mix of",
}

def strings(src):
    # quoted and template strings only: prose, not code
    for m in re.finditer(r'`([^`]*)`|"((?:[^"\\]|\\.)*)"', src, re.S):
        yield m.start(), m.group(1) or m.group(2) or ""

def main():
    bad = 0
    for f in FILES:
        src = (ROOT / f).read_text()
        body = src if f.endswith(".html") else None
        chunks = [(0, body)] if body else strings(src)
        for pos, text in chunks:
            for pat, why in BANNED.items():
                for m in re.finditer(pat, text, re.I):
                    line = src.count("\n", 0, pos + m.start()) + 1 if body is None else src.count("\n", 0, m.start()) + 1
                    print(f"{f}:{line}: {why}: ...{text[max(0, m.start()-30):m.end()+30].strip()}...")
                    bad += 1
    # rule of three: "X, Y, and Z" lists. Some are fine. Too many is a tell.
    triples = 0
    for f in FILES:
        triples += len(re.findall(r"\b\w+, \w+(?: \w+)?, and \w+", (ROOT / f).read_text()))
    print(f"\n{bad} banned phrase(s). {triples} 'X, Y, and Z' lists (keep these rare; Varn prefers two things or four).")
    sys.exit(1 if bad else 0)

if __name__ == "__main__":
    main()
