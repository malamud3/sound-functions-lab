#!/usr/bin/env python3
"""Build self-contained standalone HTML and distributable ZIP from index.html."""

import os
import re
import subprocess
import tempfile
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST_DIR = os.path.join(ROOT, "dist")
STANDALONE_PATH = os.path.join(DIST_DIR, "sound-functions-lab-standalone.html")
ZIP_PATH = os.path.join(DIST_DIR, "sound-functions-lab-course.zip")

CSS_RE = re.compile(r'<link\s+rel="stylesheet"\s+href="([^"]+)"\s*/?>')
JS_RE = re.compile(r'<script\s+defer\s+src="([^"]+)"></script>')


def build_standalone():
    os.makedirs(DIST_DIR, exist_ok=True)
    with open(os.path.join(ROOT, "index.html"), "r", encoding="utf-8") as f:
        html = f.read()

    css_count = 0

    def inline_css(match):
        nonlocal css_count
        rel = match.group(1)
        path = os.path.join(ROOT, rel)
        with open(path, "r", encoding="utf-8") as f:
            css = f.read()
        css_count += 1
        return f"<style>\n/* === {rel} === */\n{css}\n</style>"

    html = CSS_RE.sub(inline_css, html)

    js_chunks = []

    def inline_js(match):
        rel = match.group(1)
        path = os.path.join(ROOT, rel)
        with open(path, "r", encoding="utf-8") as f:
            code = f.read()
        if "</script" in code.lower():
            raise ValueError(f"Unsafe closing </script> inside {rel}")
        js_chunks.append(code)
        return f"<script>\n/* === {rel} === */\n{code}\n</script>"

    html = JS_RE.sub(inline_js, html)

    # Validate combined JS syntax
    with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=False) as tf:
        tf.write("\n;\n".join(js_chunks))
        tmp_js = tf.name
    try:
        res = subprocess.run(["node", "--check", tmp_js], capture_output=True, text=True)
        if res.returncode != 0:
            raise RuntimeError(f"Standalone JS syntax check failed:\n{res.stderr}")
    finally:
        os.remove(tmp_js)

    with open(STANDALONE_PATH, "w", encoding="utf-8") as f:
        f.write(html)

    print(f"Built {STANDALONE_PATH} ({os.path.getsize(STANDALONE_PATH)} bytes, {css_count} CSS, {len(js_chunks)} JS)")


def build_zip():
    with zipfile.ZipFile(ZIP_PATH, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for dirpath, dirnames, filenames in os.walk(ROOT):
            dirnames[:] = sorted(d for d in dirnames if d not in ("dist", ".git", "__pycache__"))
            for name in sorted(filenames):
                if name == ".DS_Store":
                    continue
                full_path = os.path.join(dirpath, name)
                arcname = os.path.relpath(full_path, os.path.dirname(ROOT))
                zf.write(full_path, arcname)
        # Include the freshly built standalone HTML at the top level of the archive
        zf.write(STANDALONE_PATH, "sound-functions-lab/sound-functions-lab-standalone.html")

    print(f"Built {ZIP_PATH} ({os.path.getsize(ZIP_PATH)} bytes)")


def main():
    build_standalone()
    build_zip()


if __name__ == "__main__":
    main()
