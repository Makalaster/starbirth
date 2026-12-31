"""Films the field alone: one stroke of heat, then two black holes that merge. 22 seconds, square.

    python tools/film/field.py SEED OUT.png          one still a second, to choose a seed
    python tools/film/field.py SEED OUT.mp4          the whole video
"""
import io
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

from common import FPS, Video, open_field, picture

SECONDS = 22
SMALL = 300

SCENE = """() => {
  const s = starbirth;
  Object.assign(s.P, { waves: true, eddy: 0.6, showStats: false, planetary: false });
  s.generate('flat');
  const [W] = s.dims();
  let frame = 0;
  // Step the scene by a number of video frames, then draw it.
  window.film = (frames, quality) => {
    for (let k = 0; k < frames; k++) {
      const t = frame++ / 30;
      if (t > 0.4 && t < 1.3) {
        const u = (t - 0.4) / 0.9;
        s.world.untouched = false;
        for (let j = 0; j < 4; j++) {
          s.splat(s.fields().heat, W * (0.36 + 0.2 * u), W * (0.6 - 0.12 * u + 0.03 * Math.sin(u * 6)), 5, 260);
        }
      }
      if (frame === 300) {
        s.addHole(W * 0.4, W * 0.5, 70);
        s.addHole(W * 0.62, W * 0.46, 45);
      }
      // Four steps a frame is Sim speed 2, the default
      for (let j = 0; j < 4; j++) s.step();
    }
    s.draw();
    return document.getElementById('cv').toDataURL('image/jpeg', quality);
  };
}"""

seed, out = int(sys.argv[1]), sys.argv[2]
with sync_playwright() as p:
    page = open_field(p, seed)
    page.evaluate(SCENE)
    if out.endswith(".mp4"):
        video = Video(out, fade_at=SECONDS - 0.5)
        for _ in range(SECONDS * FPS):
            video.add(picture(page.evaluate("film(1, 0.94)")))
        video.finish()
    else:
        sheet = Image.new("RGB", (8 * SMALL, 3 * SMALL))
        for k in range(SECONDS):
            still = Image.open(io.BytesIO(picture(page.evaluate("film(30, 0.85)"))))
            sheet.paste(still.resize((SMALL, SMALL)), (k % 8 * SMALL, k // 8 * SMALL))
        sheet.save(out)
