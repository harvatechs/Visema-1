"""Start Studio only when needed and wait for the correct page before opening it."""
import json
import os
import subprocess
import sys
import time
from pathlib import Path
from urllib.request import ProxyHandler, build_opener

ROOT = Path(__file__).resolve().parent
URL = "http://127.0.0.1:7860/"
client = build_opener(ProxyHandler({}))


def running():
    try:
        with client.open(URL + "api/status", timeout=1) as response:
            info = json.load(response)
        if {"ready", "loaded", "fusion", "threads"} <= info.keys():
            with client.open(URL, timeout=2) as page:
                return b"<title>Visema Studio</title>" in page.read(16384)
    except (OSError, ValueError, AttributeError):
        pass
    return False


def main():
    if not (ROOT / "dist/index.html").is_file():
        sys.exit("Missing Studio frontend. Run npm run build inside Studio.")
    if not running():
        log = ROOT / "launcher.log"
        with log.open("ab") as output:
            server = subprocess.Popen(
                [sys.executable, "-m", "uvicorn", "server:app", "--host",
                 "127.0.0.1", "--port", "7860", "--no-access-log"],
                cwd=ROOT, stdin=subprocess.DEVNULL, stdout=output,
                stderr=subprocess.STDOUT, creationflags=subprocess.CREATE_NO_WINDOW,
            )
        deadline = time.monotonic() + 45
        while not running():
            if server.poll() is not None or time.monotonic() >= deadline:
                sys.exit(f"Studio did not start. Check port 7860 and {log}")
            time.sleep(0.3)
    print("Studio is ready at " + URL)
    if "--check" not in sys.argv:
        os.startfile(URL)


if __name__ == "__main__":
    main()
