"""Build the exact, reviewable WordPress theme upload archive."""
import argparse
from pathlib import Path
import sys
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

SLUG = "jubilee-local-service"
FILES = frozenset({
    "style.css", "theme.json", "parts/header.html", "parts/footer.html",
    "templates/index.html", "templates/page.html", "templates/front-page.html",
    "patterns/auto-repair.php", "patterns/appliance-repair.php", "patterns/septic-service.php",
    "patterns/one-open-invitation.php",
})

def package(source, destination):
    if source.is_symlink() or not source.is_dir():
        raise ValueError("Source must be a real theme directory.")
    paths = set()
    for path in source.rglob("*"):
        rel = path.relative_to(source).as_posix()
        if path.is_symlink() or (not path.is_file() and not path.is_dir()):
            raise ValueError(f"Unexpected theme path: {rel}")
        if path.is_dir():
            if rel not in {"parts", "templates", "patterns"}:
                raise ValueError(f"Unexpected theme path: {rel}")
        else:
            paths.add(rel)
    if paths - FILES:
        raise ValueError(f"Unexpected theme path: {', '.join(sorted(paths - FILES))}")
    if FILES - paths:
        raise ValueError(f"Missing theme path: {', '.join(sorted(FILES - paths))}")
    if destination.resolve().is_relative_to(source.resolve()):
        raise ValueError("Write the ZIP outside the theme directory.")
    with ZipFile(destination, "x") as archive:
        for name in sorted(FILES):
            info = ZipInfo(f"{SLUG}/{name}", (1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, (source / name).read_bytes(), compress_type=ZIP_DEFLATED)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--source", type=Path, default=Path(__file__).parent / SLUG)
    args = parser.parse_args()
    try:
        package(args.source, args.destination)
    except (ValueError, OSError) as error:
        parser.exit(1, f"{error}\n")

if __name__ == "__main__":
    sys.exit(main())
