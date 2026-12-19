"""Refresh the bundled runtime and create the downloadable Liner CSS skill."""
from pathlib import Path
from shutil import copyfile
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
skill = root / ".agents/skills/liner-css"
runtime = skill / "assets/liner-css"
files = [
    root / name for name in (
        "css/optimized/style.css", "css/optimized/layout.css", "css/optimized/ui.css",
        "date-picker.js", "color-picker.js", "LICENSE", "THIRD_PARTY_NOTICES.md",
        "static/fonts/LICENSE",
    )
]
for pattern in ("static/fonts/*.woff2", "static/icons/*.svg"):
    files.extend(root.glob(pattern))
    for old in runtime.glob(pattern):
        if not (root / old.relative_to(runtime)).exists():
            old.unlink()

contents = [skill / "SKILL.md", skill / "agents/openai.yaml", *skill.glob("references/*.md")]
for source in files:
    target = runtime / source.relative_to(root)
    target.parent.mkdir(parents=True, exist_ok=True)
    copyfile(source, target)
    contents.append(target)

# Stable timestamps keep identical builds byte-for-byte equal.
with ZipFile(root / "liner-css-skill.zip", "w") as archive:
    for path in sorted(contents):
        entry = ZipInfo(path.relative_to(skill.parent).as_posix())
        entry.external_attr = 0o100644 << 16
        archive.writestr(entry, path.read_bytes(), compress_type=ZIP_DEFLATED)
