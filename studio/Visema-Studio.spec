# -*- mode: python ; coding: utf-8 -*-
import os
from pathlib import Path
import shutil
from PyInstaller.utils.hooks import collect_data_files, collect_submodules

STUDIO = Path(SPECPATH).resolve()
REPO_ROOT = STUDIO.parent
VISEMA_SRC = REPO_ROOT / "src"
ASSETS_HOME = Path(os.environ.get("VISEMA_HOME", "~/.visema")).expanduser().resolve()

datas = [
    (str(STUDIO / "dist"), "studio/dist"),
    (str(STUDIO / "visema-studio.ico"), "studio"),
    (str(ASSETS_HOME / "Visema-1.safetensors"), "assets"),
    (str(ASSETS_HOME / "visema" / "unigram5000.model"), "assets/visema"),
    (str(ASSETS_HOME / "visema" / "unigram5000_units.txt"), "assets/visema"),
    (str(ASSETS_HOME / "visema" / "20words_mean_face.npy"), "assets/visema"),
]
sample = ASSETS_HOME / "tests" / "speaker.mp4"
if sample.is_file():
    datas.append((str(sample), "assets/tests"))

datas += collect_data_files("mediapipe")
datas += collect_data_files("webview")

binaries = []
for tool in ("ffmpeg", "ffprobe"):
    resolved = shutil.which(tool)
    if not resolved:
        raise FileNotFoundError(f"Required binary '{tool}' not found on PATH")
    binaries.append((str(Path(resolved).resolve()), "bin"))

hiddenimports = [
    "uvicorn.logging",
    "uvicorn.loops.auto",
    "uvicorn.protocols.http.auto",
    "uvicorn.protocols.websockets.auto",
    "uvicorn.lifespan.on",
    "webview.platforms.edgechromium",
    "clr",
    "pythonnet",
]
hiddenimports += collect_submodules("visema")
hiddenimports += collect_submodules("mediapipe")

excludes = [
    "pyarrow",
    "tkinter",
    "pytest",
    "IPython",
    "notebook",
    "jupyter",
]

a = Analysis(
    [str(STUDIO / "desktop.py")],
    pathex=[str(STUDIO), str(VISEMA_SRC)],
    binaries=binaries,
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=excludes,
    noarchive=False,
    optimize=0,
)


def _keep_entry(entry):
    dest = entry[0].replace("\\", "/").lower()
    if dest.startswith("torch/lib/") and dest.endswith(".lib"):
        return False
    if dest.startswith(("torch/include/", "torch/test/", "torch/share/")):
        return False
    if dest.startswith("matplotlib/mpl-data/sample_data/"):
        return False
    return True


a.binaries = [e for e in a.binaries if _keep_entry(e)]
a.datas = [e for e in a.datas if _keep_entry(e)]

pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name="Visema-Studio",
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=False,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon=str(STUDIO / "visema-studio.ico"),
)
