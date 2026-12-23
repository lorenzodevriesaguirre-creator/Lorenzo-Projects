"Mirror the PWA files advertised by the production service worker, without running remote code."
import concurrent.futures
import pathlib
import sys
import os
import re
import shutil
import subprocess
import tempfile
import time

SITE = "https://lorenzosupplementstack.netlify.app/"
ROOT = pathlib.Path(__file__).resolve().parents[1]
SOURCE_NOTICES = re.compile(r"(?:world|norway)-sources\.txt(?:\?v=[A-Za-z0-9_.-]+)?")
ALLOWED = re.compile(r"(?:[A-Za-z0-9_-][A-Za-z0-9_.-]*/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*\.(?:js|mjs|webmanifest|html|css|png|svg|webp|ico|woff2?)(?:\?v=[A-Za-z0-9_.-]+)?")


def download(path):
    command = [
        "curl", "--proto", "=https", "--fail", "--silent", "--show-error",
        "--connect-timeout", "10", "--max-time", "30", "--max-filesize", "10485760",
    ]
    url = SITE + path
    try:
        return subprocess.check_output(command + ["--retry", "1", url])
    except subprocess.CalledProcessError as exc:
        if exc.returncode != 28:  # Only retry a timeout on a fresh cache key.
            raise
        separator = "&" if "?" in path else "?"
        fresh = f"{url}{separator}backup={time.time_ns()}"
        return subprocess.check_output(command + [
            "--http1.1", "--header", "Cache-Control: no-cache", "--retry", "1", fresh,
        ])


def manifest(worker):
    block = re.search(rb"\b(?:const|let|var)\s+files\s*=\s*\[(.*?)\]", worker, re.S)
    if not block:
        raise ValueError("Check the service worker file list before updating the archive")
    paths = [item.decode() for item in re.findall(rb"[\x22']\./([^'\x22]*)[\x22']", block[1])]
    if len(paths) > 250:
        raise ValueError("Unexpectedly large file list")
    mapping = {}
    for path in paths:
        if path and not (ALLOWED.fullmatch(path) or SOURCE_NOTICES.fullmatch(path)):
            raise ValueError(f"Unexpected asset in the service worker file list: {path[:100]!r}")
        name = path.partition("?")[0] or "index.html"
        if name in mapping or name == "sw.js":
            raise ValueError("Duplicate asset")
        mapping[name] = path
    if not {"index.html", "app.js", "style.css", "manifest.webmanifest"} <= mapping.keys():
        raise ValueError("Missing essential files")
    if 'recognition.js' in mapping:
        mapping.update({'dish.onnx':'dish.onnx','dish-license.txt':'dish-license.txt'})
    return mapping


def snapshot():
    worker = download("sw.js")
    if '--if-changed' in sys.argv:
        previous = subprocess.run(
            ['git', 'show', 'origin/netlify-live:supplement-stack/dist/sw.js'],
            capture_output=True,
        )
        if previous.returncode == 0 and previous.stdout == worker:
            print("Live app version unchanged")
            if os.environ.get("GITHUB_OUTPUT"):
                with open(os.environ["GITHUB_OUTPUT"], "a") as out:
                    print("unchanged=true", file=out)
            return
    files = manifest(worker)
    with tempfile.TemporaryDirectory() as tmp:
        stage = pathlib.Path(tmp)
        (stage / "sw.js").write_bytes(worker)

        def fetch(item):
            name, path = item
            data = download(path)
            if not data or (not name.endswith(".html") and data.lstrip().lower().startswith(b"<!doctype html")):
                raise ValueError(f"Unexpected response for {name}")
            if name == "index.html":
                data = re.sub(rb"<!-- This site is hosted on Netlify\..*?-->\r?\n?", b"", data, count=1, flags=re.S)
                if b"app.js" not in data or b"Lorenzo Supplement Stack" not in data:
                    raise ValueError("Unrecognized production page")
            target = stage / name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)

        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
            list(pool.map(fetch, files.items()))
        if download("sw.js") != worker:
            raise ValueError("Deployment changed during snapshot. Retry the run.")
        # Replace only assets listed in the old manifest. Keep any additional source files.
        dist = ROOT / "dist"
        old = manifest((dist / "sw.js").read_bytes())
        for name in old.keys() - files.keys():
            (dist / name).unlink(missing_ok=True)
        shutil.copytree(stage, dist, dirs_exist_ok=True)
        print(f"Verified {len(files) + 1} public files")


if __name__ == "__main__":
    snapshot()
