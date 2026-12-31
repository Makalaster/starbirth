"""Films random starts: each is one press of Randomize settings with random colors on. 6 seconds each, square.

    python tools/film/random_starts.py 1-14 OUT.png          a row of stills for each seed, to choose from
    python tools/film/random_starts.py 13,2,3,16,25 OUT.mp4  those seeds, one after another
"""
import io
import sys

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

from common import FPS, Video, open_field, picture

SECONDS = 6
STEPS = 8  # simulation steps for each video frame: Sim speed 4, so each start has time to develop
SMALL = 150

SCENE = """() => {
  window.roll = (seed) => {
    reseedRandom(seed * 7919);
    document.getElementById('randCol').checked = true;
    document.getElementById('randP').click();
    starbirth.generate('neb');
  };
  window.run = (steps, quality) => {
    for (let i = 0; i < steps; i++) starbirth.step();
    starbirth.draw();
    return document.getElementById('cv').toDataURL('image/jpeg', quality);
  };
}"""


def seeds_from(text):
    if "-" in text:
        first, last = map(int, text.split("-"))
        return list(range(first, last + 1))
    return [int(s) for s in text.split(",")]


seeds, out = seeds_from(sys.argv[1]), sys.argv[2]
with sync_playwright() as p:
    page = open_field(p, 1)
    page.evaluate(SCENE)
    if out.endswith(".mp4"):
        video = Video(out)
        for seed in seeds:
            page.evaluate("roll(%d)" % seed)
            for k in range(SECONDS * FPS):
                video.add(picture(page.evaluate("run(%d, 0.94)" % (STEPS if k else 0))))
        video.finish()
    else:
        sheet = Image.new("RGB", (7 * SMALL, len(seeds) * SMALL))
        label = ImageDraw.Draw(sheet)
        for row, seed in enumerate(seeds):
            page.evaluate("roll(%d)" % seed)
            for k in range(7):
                still = Image.open(io.BytesIO(picture(page.evaluate("run(%d, 0.8)" % (STEPS * FPS if k else 0)))))
                sheet.paste(still.resize((SMALL, SMALL)), (k * SMALL, row * SMALL))
            label.text((4, row * SMALL + 4), str(seed), fill="white")
        sheet.save(out)
