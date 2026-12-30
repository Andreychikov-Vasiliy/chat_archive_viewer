# Chat Archive Viewer

A static browser-based viewer for delimited chat transcripts, with Markdown rendering and local HTML file import.

## Run locally

Requires Python 3.9+ (standard library only). Start a local server:

```sh
python3 -m http.server 8000 --directory dist
```

Open `http://localhost:8000/`. On the main page, choose **Render HTML** to load a generated HTML file. Markdown is formatted in the browser with the bundled Marked library.

## Convert a transcript

The UTF-8 input begins with a whitespace-only chunk followed by `~~~129gH~~~`. Subsequent chunks alternate sender and reply. Generate HTML and optional Base64:

```sh
python3 render_chunks.py transcript.txt --html-output chat.html --base64-output chat.base64.txt
```

Choose `chat.html` using Render HTML. Alternatively, the Base64 payload can be supplied manually or via the Input page (`/input/`), which supports queued chunks and file import.

```sh
python3 split_base64.py chat.base64.txt transfer-chunks
```

The preview is isolated in a sandboxed iframe; imported content is processed locally by the browser. No transcript samples or private deployment settings are included.
