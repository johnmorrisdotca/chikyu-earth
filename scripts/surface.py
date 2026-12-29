"""Make the demo's relief tiles and cloud picture in the Earth tiles' environment.

The optional terrain-sources.json records the licence, terms, url and sha256
for each reviewed grid. Each grid is 8192 by 4096 signed little-endian metres,
west to east from -180, north to south from 90, with -32768 for missing cells.
"""
import hashlib
import io
import json
import shutil
import sys
import tempfile
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
from runpy import run_path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / ".cache/surface"
WMS = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi"
SITE = "https://johnmorrisdotca.github.io/chikyu-earth/surface"
CLOUDS = "VIIRS_NOAA20_CorrectedReflectance_TrueColor"


def read(url, day=None):
    limit = 16 * 1024 * 1024
    with urllib.request.urlopen(url, timeout=30) as response:
        actual = response.headers.get("layer-time-actual")
        if day and actual and actual[:10] != day:
            raise ValueError("Wrong observation day")
        data = response.read(limit + 1)
    if len(data) > limit:
        raise ValueError("Picture too large")
    return data


def picture(layer, width, day=None):
    params = dict(SERVICE="WMS", REQUEST="GetMap", VERSION="1.1.1", LAYERS=layer, STYLES="",
                  FORMAT="image/jpeg", SRS="EPSG:4326", BBOX="-180,-90,180,90", WIDTH=width, HEIGHT=width // 2)
    if day:
        params["TIME"] = day
    data = read(WMS + "?" + urllib.parse.urlencode(params), day)
    with Image.open(io.BytesIO(data)) as image:
        if image.format != "JPEG" or image.size != (width, width // 2):
            raise ValueError("Unexpected map format")
        return image.convert("RGB")


def usable(image):
    # A new day can start with just one strip. Wait for at least half the map.
    counts = image.convert("L").histogram()
    return sum(counts[20:]) * 2 >= image.width * image.height and any(counts[181:])


def clouds(out, today, fetch=picture):
    for date in (today, today - timedelta(days=1)):
        day = date.isoformat()
        try:
            image = fetch(CLOUDS, 2048, day)
            if not usable(image):
                continue
            folder = out / "clouds"
            folder.mkdir(exist_ok=True)
            path = folder / (day + ".webp")
            image.save(path.with_suffix(".part"), "WEBP", quality=88)
            path.with_suffix(".part").replace(path)
            return day
        except (OSError, ValueError) as error:
            print(f"Clouds for {day}: {error}")
    return None


def previous(out, today, fetch=read):
    # A push or a catalogue build can land between scheduled updates.
    manifest = json.loads(fetch(SITE + "/manifest.json"))
    if not isinstance(manifest, dict):
        return None
    day = manifest.get("clouds")
    if day not in (today.isoformat(), (today - timedelta(days=1)).isoformat()):
        return None
    data = fetch(f"{SITE}/clouds/{day}.webp")
    with Image.open(io.BytesIO(data)) as image:
        if image.format != "WEBP" or image.size != (2048, 1024) or not usable(image):
            return None
    folder = out / "clouds"
    folder.mkdir(exist_ok=True)
    (folder / (day + ".webp")).write_bytes(data)
    return day


def relief(out):
    if all((out / f"relief/{level}/{col}/{row}.webp").is_file()
           for level in range(3) for col in range(2 << level) for row in range(1 << level)):
        return 2
    image = picture("BlueMarble_ShadedRelief_Bathymetry", 4096)
    if not usable(image):
        raise ValueError("Blank relief map")
    build_layer = run_path(str(ROOT / "scripts/make-earth-tiles.py"))["build_layer"]
    with tempfile.TemporaryDirectory(dir=out) as temp:
        build_layer(image, "relief", temp, 90)
        shutil.rmtree(out / "relief", ignore_errors=True)
        (Path(temp) / "relief").rename(out / "relief")
    return 2


def height_tiles(grid, out, width):
    for row in range(width // 1024):
        for col in range(width // 512):
            folder = out / str(col)
            folder.mkdir(exist_ok=True)
            with (folder / f"{row}.bin").open("wb") as tile:
                for y in range(row * 512, (row + 1) * 512):
                    offset = 2 * (y * width + col * 512)
                    tile.write(grid[offset:offset + 1024])


def elevation_grid(source, width, approval):
    for name in ("GEBCO_2026", "GMTED2010"):
        record = approval[name]
        terms, url = record["terms"], record["url"]
        if (record["licence"] != "Public domain" or not isinstance(terms, str) or not terms.strip()
                or not isinstance(url, str) or not url.startswith("https://")):
            raise ValueError(f"Missing terms for {name}")
    grids = {}
    for name in ("GEBCO_2026", "GMTED2010"):
        path = source / (name + ".bin")
        if path.is_file():
            grid = path.read_bytes()
        else:
            with urllib.request.urlopen(approval[name]["url"], timeout=60) as response:
                grid = response.read(width * width + 1)
        if len(grid) != width * width or hashlib.sha256(grid).hexdigest() != approval[name]["sha256"]:
            raise ValueError(f"Unexpected grid for {name}")
        if not path.is_file():
            path.write_bytes(grid)
        grids[name] = grid
    # The first cell centre south of 60°N starts the GEBCO rows.
    split = 2 * width * ((width + 6) // 12)
    return grids["GMTED2010"][:split] + grids["GEBCO_2026"][split:]


def heights(source, out, approval):
    source.mkdir(parents=True, exist_ok=True)
    grid = elevation_grid(source, 8192, approval)
    with tempfile.TemporaryDirectory(dir=out) as temp:
        folder = Path(temp) / "heights"
        (folder / "3").mkdir(parents=True)
        height_tiles(grid, folder / "3", 8192)
        shutil.rmtree(out / "heights", ignore_errors=True)
        folder.rename(out / "heights")
    return 3


def build(refresh):
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = {}
    try:
        manifest["relief"] = relief(OUT)
    except (OSError, ValueError) as error:
        print(f"Relief unavailable: {error}")
    approval = ROOT / "scripts/terrain-sources.json"
    if approval.is_file():
        try:
            manifest["heights"] = heights(ROOT / ".cache/terrain", OUT, json.loads(approval.read_text()))
        except (KeyError, TypeError, OSError, ValueError) as error:
            print(f"Elevation unavailable: {error}")
    today = datetime.now(timezone.utc).date()
    try:
        day = clouds(OUT, today) if refresh else previous(OUT, today)
        if day:
            manifest["clouds"] = day
    except (OSError, ValueError) as error:
        print(f"Clouds unavailable: {error}")
    (OUT / "manifest.json").write_text(json.dumps(manifest) + "\n")


def selftest():
    today = datetime(2026, 1, 1).date()
    white = Image.new("RGB", (2048, 1024), "white")
    black = Image.new("RGB", white.size)
    partial = black.copy()
    partial.paste(white.crop((0, 0, 32, 1024)), (0, 0))
    assert not usable(partial)
    stripes = black.copy()
    for x in range(0, stripes.width, 16):
        stripes.paste("white", (x, 0, x + 2, stripes.height))
    stripes.paste("white", (0, 0, 16, 16))
    assert not usable(stripes)
    half = black.copy()
    half.paste("white", (0, 0, 1024, 1024))
    assert usable(half)
    with tempfile.TemporaryDirectory() as temp:
        out = Path(temp)
        assert clouds(out, today, lambda *_: black) is None
        assert clouds(out, today, lambda _, width, day: partial if day == "2026-01-01" else white) == "2025-12-31"
        data = (out / "clouds/2025-12-31.webp").read_bytes()
        assert previous(out, today, lambda url: b'{"clouds":"2025-12-31"}' if url.endswith(".json") else data) == "2025-12-31"
        assert previous(out, today, lambda _: b'{"clouds":"2025-12-30"}') is None
        grid = bytearray(1024 * 512 * 2)
        grid[1024:1026] = b"\xff\xff"
        height_tiles(grid, out, 1024)
        assert (out / "0/0.bin").read_bytes() == bytes(512 * 512 * 2)
        assert (out / "1/0.bin").read_bytes()[:2] == b"\xff\xff"
        approval = {}
        for name, sample in (("GEBCO_2026", b"\xff\xff"), ("GMTED2010", b"\x00\x80")):
            raw = sample * 72
            (out / (name + ".bin")).write_bytes(raw)
            approval[name] = dict(licence="Public domain", terms="Test only", url="https://example.org",
                                  sha256=hashlib.sha256(raw).hexdigest())
        assert elevation_grid(out, 12, approval) == b"\x00\x80" * 12 + b"\xff\xff" * 60
        for field, value in (("terms", ""), ("terms", None), ("url", None)):
            invalid = dict(approval, GEBCO_2026={**approval["GEBCO_2026"], field: value})
            try:
                elevation_grid(out, 12, invalid)
            except ValueError as error:
                assert "Missing terms" in str(error)
            else:
                raise AssertionError("Accepted an unchecked grid")
    print("selftest: ok")


if __name__ == "__main__":
    if sys.argv[1:] == ["selftest"]:
        selftest()
    else:
        build("--refresh" in sys.argv)
