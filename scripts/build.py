"""Build the CSS and JavaScript distributions, then refresh the offline skill."""
from pathlib import Path
from subprocess import run
import sys

root = Path(__file__).resolve().parents[1]
css = root / "css/optimized"
for source in sorted((root / "css/edit").glob("*.css")):
    run(["lightningcss", "--minify", source, "--output-file", css / source.name], check=True)

style = (css / "style.css").read_bytes()
(root / "style.css").write_bytes(style.replace(b"../../static/", b"static/"))

# Preserve the global functions shared by the separate classic scripts.
run(["esbuild", *sorted((root / "js/edit").glob("*.js")), "--minify", "--charset=utf8",
     f"--outdir={root}"], check=True)
run([sys.executable, root / "scripts/package_skill.py"], check=True)
