#!/usr/bin/env python3

from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile


ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "dist" / "markdownimport-1.0.3.zip"
INCLUDED = (
    "action.php",
    "plugin.info.txt",
    "script.js",
    "style.css",
    "conf",
    "lang",
    "images",
    "README.md",
    "CHANGELOG.md",
    "LICENSE",
)


def files_to_archive():
    for relative_name in INCLUDED:
        path = ROOT / relative_name
        if path.is_dir():
            yield from sorted(candidate for candidate in path.rglob("*") if candidate.is_file())
        else:
            yield path


def main():
    OUTPUT.parent.mkdir(exist_ok=True)
    with ZipFile(OUTPUT, "w", ZIP_DEFLATED) as archive:
        for path in files_to_archive():
            relative = path.relative_to(ROOT)
            archive.write(path, Path("markdownimport") / relative)
    print(OUTPUT)


if __name__ == "__main__":
    main()
