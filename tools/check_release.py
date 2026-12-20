"""Check the actual source and wheel contents before release."""
import hashlib
from pathlib import Path, PurePosixPath
import re
import tarfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
EXTRA = {
    "README.md",
    "LICENSE",
    "NOTICE",
    "CONTRIBUTING.md",
    "CODE_OF_CONDUCT.md",
    "ETHICS.md",
    "PRIVACY.md",
    "SECURITY.md",
    "requirements-lock.txt",
    "pyproject.toml",
    "PKG-INFO",
    "docs/architecture.md",
    "docs/assets.md",
    "docs/fusion.md",
    "docs/reproducing.md",
}
METADATA = {"WHEEL", "METADATA", "RECORD", "entry_points.txt", "licenses/LICENSE", "licenses/NOTICE"}


def check(name, content, wheel):
    path = PurePosixPath(name)
    if path.is_absolute() or ".." in path.parts or "\\" in name:
        raise ValueError(f"Unsafe archive path {name}")
    if wheel:
        if path.parts[0].endswith(".dist-info"):
            allowed = "/".join(path.parts[1:]) in METADATA
        else:
            allowed = name.startswith("visema/") and name.endswith(".py")
    else:
        allowed = name in EXTRA or (name.startswith(("src/visema/", "tools/", "tests/"))
                                    and name.endswith(".py"))
    if not allowed or len(content) > 512_000:
        raise ValueError(f"Unexpected file {name}")
    text = content.decode("utf8")
    if re.search(r"(?i)(?:[a-z]:[\\/](?:users|_archives)|/home/[a-z0-9_.-]+/|[-]{5}BEGIN [A-Z ]*PRIVATE KEY[-]{5})", text):
        raise ValueError(f"Local path or key in {name}")
    if name.endswith(".py"):
        compile(text, name, "exec")


def inspect(archive):
    wheel = archive.suffix == ".whl"
    if wheel:
        with zipfile.ZipFile(archive) as z:
            files = [(f.filename, z.read(f)) for f in z.infolist() if not f.is_dir()]
    else:
        files = []
        with tarfile.open(archive) as z:
            for member in z:
                if member.isdir():
                    continue
                prefix, _, name = member.name.partition("/")
                if not member.isfile() or prefix != archive.name.removesuffix(".tar.gz"):
                    raise ValueError(member.name)
                files.append((name, z.extractfile(member).read()))
    for name, data in files:
        check(name, data, wheel)
    if len({n for n, _ in files}) != len(files):
        raise ValueError("Duplicate archive entries")
    for item in ("LICENSE", "NOTICE"):
        if not any(PurePosixPath(n).name == item and data == (ROOT/item).read_bytes()
                   for n, data in files):
            raise ValueError(f"Missing or changed {item}")
    for source in (ROOT/"src/visema").rglob("*.py"):
        name = source.relative_to(ROOT/"src" if wheel else ROOT).as_posix()
        if dict(files).get(name) != source.read_bytes():
            raise ValueError(f"Missing or outdated {name}")
    print(archive.name, len(files), "files", hashlib.sha256(archive.read_bytes()).hexdigest())


if __name__ == "__main__":
    for pattern in ("*.tar.gz", "*.whl"):
        archive, = (ROOT/"dist").glob(pattern)
        inspect(archive)
