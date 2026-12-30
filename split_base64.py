#!/usr/bin/env python3
"""Split a generated Base64 file into ordered 32 KiB transfer chunks."""
import argparse, base64, hashlib, json
from pathlib import Path

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output_dir', type=Path)
    parser.add_argument('--size', type=int, default=32768)
    args = parser.parse_args()
    if not 4 <= args.size <= 32768 or args.size % 4:
        parser.error('size must be a multiple of 4, between 4 and 32768')
    data = args.source.read_text(encoding='ascii').strip()
    base64.b64decode(data, validate=True).decode('utf-8')
    args.output_dir.mkdir(parents=True, exist_ok=True)
    parts = []
    for i, offset in enumerate(range(0, len(data), args.size), 1):
        part = data[offset:offset+args.size]
        name = f'chunk-{i:04d}.txt'
        (args.output_dir/name).write_text(part, encoding='ascii')
        parts.append({'file': name, 'index':i, 'length':len(part)})
    manifest={'length':len(data), 'sha256':hashlib.sha256(data.encode('ascii')).hexdigest(),'parts':parts}
    (args.output_dir/'manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
    print(f'{len(parts)} chunks, {len(data)} Base64 characters')

if __name__ == '__main__':
    main()
