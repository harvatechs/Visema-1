"""Native Windows desktop wrapper for Visema Studio (PyWebView + Uvicorn)."""
import json
import os
import socket
import sys
import threading
import time
import webbrowser
from pathlib import Path
from urllib.request import ProxyHandler, build_opener


def _setup_stdio():
    """Redirect None stdout/stderr in windowed PyInstaller builds to a user log."""
    if sys.stdout is not None and sys.stderr is not None:
        return
    log_dir = Path(os.environ.get("LOCALAPPDATA", Path.home())) / "VisemaStudio"
    log_dir.mkdir(parents=True, exist_ok=True)
    log_file = (log_dir / "studio.log").open("a", encoding="utf-8", buffering=1)
    if sys.stdout is None:
        sys.stdout = log_file
    if sys.stderr is None:
        sys.stderr = log_file


def _pick_port(preferred=7860):
    for port in (preferred, 0):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            try:
                sock.bind(("127.0.0.1", port))
                return sock.getsockname()[1]
            except OSError:
                continue
    return 7860


def _wait_ready(url, timeout=45.0):
    opener = build_opener(ProxyHandler({}))
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        try:
            with opener.open(f"{url}/api/status", timeout=1.5) as resp:
                info = json.load(resp)
            if {"ready", "loaded", "fusion", "threads"} <= info.keys():
                return info
        except Exception:
            pass
        time.sleep(0.2)
    raise RuntimeError(f"Visema Studio backend did not become ready at {url}")


def main():
    _setup_stdio()
    if getattr(sys, "frozen", False):
        meipass = Path(sys._MEIPASS)
        os.environ.setdefault("VISEMA_HOME", str(meipass / "assets"))
        bin_dir = str(meipass / "bin")
        if bin_dir not in os.environ.get("PATH", ""):
            os.environ["PATH"] = bin_dir + os.pathsep + os.environ.get("PATH", "")

    import uvicorn
    import server as studio_server

    port = _pick_port(7860)
    url = f"http://127.0.0.1:{port}"
    config = uvicorn.Config(
        studio_server.app,
        host="127.0.0.1",
        port=port,
        log_config=None,
        access_log=False,
    )
    asgi = uvicorn.Server(config)
    thread = threading.Thread(target=asgi.run, daemon=True)
    thread.start()

    try:
        status = _wait_ready(url)
    except Exception as exc:
        asgi.should_exit = True
        sys.exit(str(exc))

    if "--headless-check" in sys.argv:
        opener = build_opener(ProxyHandler({}))
        with opener.open(url, timeout=2) as page:
            html = page.read(16384)
        ok = b"<title>Visema Studio</title>" in html and status.get("ready") is True
        print(json.dumps({"url": url, "status": status, "html_ok": ok}))
        asgi.should_exit = True
        thread.join(timeout=5)
        sys.exit(0 if ok else 1)

    try:
        import webview

        icon_path = None
        if getattr(sys, "frozen", False):
            candidate = Path(sys._MEIPASS) / "studio" / "visema-studio.ico"
            if candidate.is_file():
                icon_path = str(candidate)
        else:
            candidate = Path(__file__).resolve().parent / "visema-studio.ico"
            if candidate.is_file():
                icon_path = str(candidate)

        webview.create_window(
            "Visema Studio",
            url,
            width=1280,
            height=840,
            min_size=(960, 640),
            background_color="#0f1115",
        )
        webview.start(icon=icon_path)
    except Exception:
        webbrowser.open(url)
        try:
            while thread.is_alive():
                time.sleep(0.5)
        except KeyboardInterrupt:
            pass
    finally:
        asgi.should_exit = True
        thread.join(timeout=5)


if __name__ == "__main__":
    main()
