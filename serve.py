"""Serve the Vite build on the local computer using Python's standard library."""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import webbrowser


def open_browser(url: str) -> None:
    if os.name == "nt":
        for folder in ("ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA"):
            root = os.environ.get(folder)
            if root:
                chrome = Path(root, "Google", "Chrome", "Application", "chrome.exe")
                if chrome.is_file():
                    try:
                        os.startfile(str(chrome), "open", url)
                        return
                    except OSError:
                        continue
    webbrowser.open(url)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8173)
    parser.add_argument("--open", action="store_true", help="open the local page in a browser")
    args = parser.parse_args()
    dist = Path(__file__).resolve().parent / "dist"
    if not (dist / "index.html").is_file():
        parser.exit(1, "Build missing. Run npm ci and npm run build in this folder first.\n")

    handler = partial(SimpleHTTPRequestHandler, directory=str(dist))
    try:
        server = ThreadingHTTPServer(("127.0.0.1", args.port), handler)
    except (OSError, OverflowError):
        parser.exit(1, "Could not bind to the requested port. Try --port 8174.\n")

    with server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"Serving Vite dist with Python at {url}", flush=True)
        print("Keep this window open. Press Ctrl+C to stop.", flush=True)
        if args.open:
            open_browser(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            return 0
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
