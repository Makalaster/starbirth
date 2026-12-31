"""Shared by the filming scripts: serving the game, repeatable randomness, and encoding frames to video.

Needs Python with playwright and pillow (pip install playwright pillow; playwright install chromium) and ffmpeg.
Every script first makes a "contact sheet", a picture of stills, because rendering a whole video takes minutes.
"""
import base64
import functools
import http.server
import os
import pathlib
import subprocess
import threading

ROOT = pathlib.Path(__file__).resolve().parents[2]
FPS = 30

# Replaces Math.random with a repeatable sequence, so a take that looks good can be filmed again.
SEEDED_RANDOM = """
let randomState = %d;
window.reseedRandom = (seed) => { randomState = seed; };
Math.random = () => {
  randomState = (randomState + 0x6d2b79f5) | 0;
  let t = Math.imul(randomState ^ (randomState >>> 15), 1 | randomState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
"""

# Stops the page's own animation, so the simulation only moves when a script steps it.
STOP_CLOCK = "window.requestAnimationFrame = () => 0; window.setInterval = () => 0;"

# Fills a square window with the field alone.
FIELD_ONLY = """#stage { position: fixed !important; inset: 0; width: 1080px !important; height: 1080px !important;
  border: 0 !important; border-radius: 0 !important; z-index: 99; }"""


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve():
    """Serve the repository on a free port and return the game's address, with ?debug on so scripts can drive it."""
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{server.server_port}/index.html?debug"


def local_only(route):
    """Keep filming off the network: no fonts, no visit counting."""
    if "127.0.0.1" in route.request.url:
        route.continue_()
    else:
        route.abort()


def open_field(playwright, seed):
    """Open the game with a stopped clock and only the field showing."""
    page = playwright.chromium.launch().new_page(viewport={"width": 1080, "height": 1080})
    page.route("**/*", local_only)
    page.add_init_script(SEEDED_RANDOM % seed + STOP_CLOCK)
    page.goto(serve())
    page.wait_for_function("window.starbirth", polling=100)
    page.add_style_tag(content=FIELD_ONLY)
    page.wait_for_timeout(400)
    return page


def picture(data_url):
    """Bytes of a picture from canvas.toDataURL."""
    return base64.b64decode(data_url.split(",")[1])


class Video:
    """Encodes JPEG frames to an MP4. The file only gets its final name once it is complete."""

    def __init__(self, out, fade_at=None):
        self.out, self.partial = out, out.replace(".mp4", ".partial.mp4")
        fade = f"fade=t=out:st={fade_at}:d=0.5," if fade_at is not None else ""
        self.ffmpeg = subprocess.Popen(
            ["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", str(FPS), "-i", "-",
             "-vf", fade + "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
             "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
             "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-movflags", "+faststart", self.partial],
            stdin=subprocess.PIPE)

    def add(self, jpeg):
        self.ffmpeg.stdin.write(jpeg)

    def finish(self):
        self.ffmpeg.stdin.close()
        if self.ffmpeg.wait() == 0:
            os.replace(self.partial, self.out)
