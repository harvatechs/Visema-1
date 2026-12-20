"""Keep runtime data outside the installed source package."""
import os
from pathlib import Path

HOME = Path(os.environ.get("VISEMA_HOME", "~/.visema")).expanduser().resolve()
WEIGHTS = HOME / "Visema-1.safetensors"
ROOT = HOME / "visema"
