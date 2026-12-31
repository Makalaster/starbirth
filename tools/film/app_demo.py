"""Films someone using the game in full screen on a phone, with real taps and strokes. 27 seconds, 1080 x 1920.

    python tools/film/app_demo.py SEED OUT.png          one still a second, to choose a seed
    python tools/film/app_demo.py SEED OUT.mp4          the whole video (several minutes)
"""
import io
import math
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

from common import FPS, SEEDED_RANDOM, Video, local_only, serve

SECONDS = 27
TRAVEL = 0.35  # seconds the finger takes to reach its next target

# The page's clock only runs when a frame is filmed: two display frames for each video frame, as on a 60 Hz phone.
# The bar's smooth scrolling is done by hand, because the browser would run it in real time.
CLOCK = """
Element.prototype.requestFullscreen = () => Promise.reject();
let queue = [], now = 1000, slide = null;
window.requestAnimationFrame = (f) => queue.push(f);
const realScrollTo = Element.prototype.scrollTo;
Element.prototype.scrollTo = function (options) {
  if (options?.behavior === 'smooth') {
    slide = { element: this, from: this.scrollLeft, to: options.left, frame: 0 };
    this.style.scrollSnapType = 'none';
  } else {
    realScrollTo.apply(this, arguments);
  }
};
window.tick = () => {
  for (let i = 0; i < 2; i++) {
    now += 1000 / 60;
    const callbacks = queue;
    queue = [];
    callbacks.forEach((f) => f(now));
  }
  if (slide) {
    const u = Math.min(1, ++slide.frame / 9);
    slide.element.scrollLeft = slide.from + (slide.to - slide.from) * u * u * (3 - 2 * u);
    if (u === 1) {
      slide.element.style.scrollSnapType = '';
      slide = null;
    }
  }
};
window.show = (x, y, pressed, fingerOpacity, caption, captionOpacity, endOpacity) => {
  const finger = document.getElementById('finger'), cap = document.getElementById('cap');
  finger.style.opacity = fingerOpacity;
  finger.style.transform = `translate(${x - 22}px, ${y - 22}px) scale(${pressed ? 0.8 : 1})`;
  cap.textContent = caption;
  cap.style.opacity = captionOpacity;
  document.getElementById('end').style.opacity = endOpacity;
};
"""

STYLE = """
* { transition: none !important; }
#finger, #cap, #end { position: fixed; z-index: 9999; opacity: 0; pointer-events: none; color: #fff; font-family: Inter, sans-serif; }
#finger { left: 0; top: 0; width: 44px; height: 44px; border-radius: 50%; background: rgb(255 255 255 / 0.32); border: 2px solid rgb(255 255 255 / 0.85); }
#cap { left: 0; right: 0; top: 40px; padding: 0 24px; text-align: center; font-size: 21px; font-weight: 600; text-shadow: 0 1px 3px #000, 0 0 14px #000; }
#end { inset: 0; display: grid; place-content: center; gap: 8px; text-align: center; background: rgb(3 4 14 / 0.62); }
#end b { font-size: 44px; }
#end span { font-size: 18px; color: #c9d0ff; }
"""

SETUP = """() => {
  Object.assign(starbirth.P, { waves: true, eddy: 0.6, planetary: false, showStats: false });
  const parts = { finger: '', cap: '', end: '<b>Starbirth</b><span>Free, in your browser</span><span>makalaster.github.io/starbirth</span>' };
  for (const [id, html] of Object.entries(parts)) {
    const part = document.createElement('div');
    part.id = id;
    part.innerHTML = html;
    document.getElementById('stage').append(part);
  }
  document.getElementById('stats').style.display = 'none';
}"""

BAR = '.fspg:not([aria-hidden]) [data-fi="%s"]'

# When, what, and where: a selector, a point, or the two ends of a stroke with the time it finishes.
ACTIONS = [
    (0.5, "drag", ((130, 300), (290, 215)), 1.4),
    (2.5, "tap", "#fsHide"),
    (9.2, "tap", "#fsShow"),
    (10.0, "tap", BAR % "tool:hole"),
    (10.9, "tap", (165, 250)),
    (11.7, "tap", (275, 215)),
    (12.5, "tap", "#fsHide"),
    (17.4, "tap", "#fsShow"),
    (18.2, "tap", "#fsNext"),
    (19.2, "tap", BAR % "gen:bang"),
    (20.0, "tap", "#fsHide"),
]

CAPTIONS = [
    (0, 2.6, "Paint a little heat"),
    (3.4, 7.6, "Hot stars push gas and light more"),
    (9.3, 12.3, "Drop in two black holes"),
    (17.6, 20.6, "Or start again with a Big Bang"),
]


def between(value, low=0, high=1):
    return max(low, min(high, value))


def mix(a, b, u):
    return a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u


def middle_of(page, selector):
    """Middle of the first match that is fully on screen."""
    point = page.evaluate("""(selector) => {
      const box = [...document.querySelectorAll(selector)].map((e) => e.getBoundingClientRect())
        .find((r) => r.width && r.x >= 0 && r.right <= innerWidth);
      return box && [box.x + box.width / 2, box.y + box.height / 2];
    }""", selector)
    assert point, f"{selector} is not on screen"
    return point


def film(page, add_frame):
    at, start, target, step, pressed_at, dragging = (300, 560), None, None, 0, -1, False
    for k in range(SECONDS * FPS):
        t = k / FPS
        if step < len(ACTIONS) and t >= ACTIONS[step][0] - TRAVEL:
            when, kind, where = ACTIONS[step][:3]
            if start is None:
                start = at
                target = where[0] if kind == "drag" else middle_of(page, where) if isinstance(where, str) else where
            u = between((t - when + TRAVEL) / TRAVEL)
            at = mix(start, target, u * u * (3 - 2 * u))
            done = False
            if t >= when and kind == "tap":
                page.mouse.move(*at)
                page.mouse.down()
                page.mouse.up()
                done = True
            elif t >= when:
                v = between((t - when) / (ACTIONS[step][3] - when))
                x, y = mix(*where, v)
                at = (x, y + 14 * math.sin(v * 6))
                page.mouse.move(*at)
                if not dragging:
                    page.mouse.down()
                    dragging = True
                if v >= 1:
                    page.mouse.up()
                    dragging, done = False, True
            if done:
                step, start, pressed_at = step + 1, None, t

        # The finger fades out when it has nothing to do
        idle = 0 if dragging else min(abs(t - action[0]) for action in ACTIONS)
        caption = next((c for c in CAPTIONS if c[0] <= t < c[1]), (0, 0, ""))
        fade = between(min((t - caption[0]) / 0.3 if caption[0] else 1, (caption[1] - t) / 0.3)) if caption[2] else 0
        page.evaluate("(a) => show(...a)", [*at, dragging or t - pressed_at < 0.12, between((0.75 - idle) / 0.25),
                                           caption[2], fade, between((t - 23.8) / 0.5)])
        page.evaluate("tick()")
        add_frame(k)


seed, out = int(sys.argv[1]), sys.argv[2]
with sync_playwright() as p:
    context = p.chromium.launch().new_context(viewport={"width": 432, "height": 768}, device_scale_factor=2.5)
    context.route("**/*", local_only)
    page = context.new_page()
    page.add_init_script(SEEDED_RANDOM % seed + CLOCK)
    page.goto(serve())
    page.wait_for_function("window.starbirth", polling=100)
    page.add_style_tag(content=STYLE)
    page.click(".fsbtn")
    page.wait_for_timeout(200)
    page.evaluate(SETUP)
    page.evaluate("tick()")
    page.wait_for_timeout(300)
    if page.locator("#fsShow").is_visible():
        page.click("#fsShow")
    page.evaluate("starbirth.generate('flat'); tick()")
    if out.endswith(".mp4"):
        video = Video(out, fade_at=SECONDS - 0.5)
        film(page, lambda k: video.add(page.screenshot(type="jpeg", quality=93)))
        video.finish()
    else:
        sheet = Image.new("RGB", (9 * 216, 3 * 384))

        def add_still(k):
            if k % FPS == FPS // 2:
                n = k // FPS
                still = Image.open(io.BytesIO(page.screenshot(type="jpeg", quality=85)))
                sheet.paste(still.resize((216, 384)), (n % 9 * 216, n // 9 * 384))

        film(page, add_still)
        sheet.save(out)
