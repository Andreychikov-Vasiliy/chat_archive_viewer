#!/usr/bin/env python3
"""Convert a delimited chat transcript to an inert HTML payload and Base64."""
import argparse
import base64
import html
from pathlib import Path

DELIMITER = "~~~129gH~~~"

def split_messages(text: str) -> list[str]:
    parts = text.split(DELIMITER)
    if not parts or parts[0].strip():
        raise ValueError("Expected whitespace-only first chunk before the delimiter")
    result = []
    for part in parts[1:]:
        body = part.strip()
        # The export wraps each whole message in backticks; inner Markdown
        # fences remain intact. Remove exactly one outer pair.
        if len(body) >= 6 and body.startswith("```") and body.endswith("```"):
            body = body[3:-3]
        result.append(body)
    return result

def render_html(messages: list[str]) -> str:
    pieces = ['<section data-chat-export="1">']
    for i, body in enumerate(messages, start=1):
        role = "sender" if i % 2 else "assistant"
        # Escape the Markdown as text. It is rendered by Marked at preview time.
        pieces.append(f'<article data-role="{role}" data-message-index="{i}"><pre data-markdown>{html.escape(body)}</pre></article>')
    pieces.append('</section>')
    return '\n'.join(pieces)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--html-output", type=Path)
    parser.add_argument("--base64-output", type=Path)
    args = parser.parse_args()
    messages = split_messages(args.input.read_text(encoding="utf-8-sig"))
    markup = render_html(messages)
    encoded = base64.b64encode(markup.encode("utf-8")).decode("ascii")
    if args.html_output:
        args.html_output.write_text(markup, encoding="utf-8")
    if args.base64_output:
        args.base64_output.write_text(encoded, encoding="ascii")
    else:
        print(encoded)

if __name__ == "__main__":
    main()
