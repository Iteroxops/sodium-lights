#!/usr/bin/env python3
"""Download the game's photos from Wikimedia Commons and write CREDITS.md.

Every picture is a real photograph by a named person, under a free licence.
Run from the repo root:  python3 tools/fetch_images.py
"""
import json, re, time, urllib.parse, urllib.request, pathlib, html

UA = {"User-Agent": "sodium-lights-asset-fetch/1.0 (hobby text game)"}
ROOT = pathlib.Path(__file__).resolve().parent.parent
IMG = ROOT / "img"

# key -> Commons file title
PHOTOS = {
    "street":  "File:Mong Kok Neon Signs Night (48127904386).jpg",
    "alley":   "File:Alleyway in Mong Kok at night.jpg",
    "sump":    "File:KWC - Alley.jpg",
    "aerial":  "File:Kowloon Walled City - 1989 Aerial.jpg",
    "walled":  "File:Kowloon Walled City, Kowloon, China (Cropped).tif",
    "market":  "File:Sham Shui Po Hong Kong (16072371561).jpg",
    "food":    "File:DFC 0508 Late-night street food vendor grilling skewers at a busy city curbside stall neon lights and motorcycles lining the bustling street.jpg",
    "den":     "File:Duga-1 radar data center interior server room 2018.jpg",
    "servers": "File:BalticServers data center.jpg",
    "towers":  "File:Trinity (Unsplash).jpg",
    "office":  "File:Colorful Shanghai (163856257).jpeg",
    "club":    "File:DZ3 1012 Nightlife buzz at a packed Pattaya venue - neon lights live music and a crowd soaking up the energy.jpg",
    "clinic":  "File:Operating theatre.jpg",
    "train":   "File:R42 Z train interior, dark.jpg",
    "gate":    "File:Kabukicho red gate and colorful neon street signs at night, Shinjuku, Tokyo, Japan.jpg",
    "uptown":  "File:Buildings with colorful neon street signs at blue hour, Shinjuku, Tokyo.jpg",
    "housing": "File:The Yick Cheong Building, Hong Kong 16 August 2016.jpg",
    "crowd":   "File:Hong Kong Alley at Night China (26201437284).jpg",
    "docks":   "File:Kwai Tsing Container Terminals at night.JPG",
    "rain": "File:Nathan Road during a typhoon (6302506420).jpg",
    "umbrellas": "File:Alone in Tokyo III (47956673191).jpg",
    "tram": "File:HK Hong Kong Tramways lower deck night February 2021 SSG 02.jpg",
    "rooftop": "File:Hong Kong rooftop vc.jpg",
    "temple": "File:Burning incense coils in the Man Mo temple (Hong Kong).jpg",
    "stairs": "File:Kai Tak Mansion stairwell.JPG",
    "noodles": "File:DZ6 2872 Night market cooks prepare stir-fried dishes and fresh eggs at a bustling street food stall in Klet Kaeo Sattahip.jpg",
    "underpass": "File:Euston Road Underpass at night 2008-02-03.jpg",
    "police": "File:HK KT 觀塘 Kwun Tong 裕民坊 Yue Man Square Hong Kong Police Force fleet standby night July 2020 SS2.jpg",
    "candles": "File:Candles at vigil (8655987095).jpg",
    "lanterns": "File:HK CWB 銅鑼灣 維多利亞公園 Victoria Park 紅燈籠 red lanterns night visitors Sept-2013.JPG",
    "flyover": "File:HK WC 灣仔 Wan Chai 堅拿道西 Canal Road West flyover night February 2022 Px3 02.jpg",
    "bath": "File:Japanese communal bathhouse SENTO Sentō 銭湯の浴室.jpg",
    "fire": "File:HK Cheung Sha Wan Night Cheung Wah Street Un Chau Street name sign n traffic accident fire engine car Nov-2013.JPG",
    "cafe": "File:HK Wan Chai 寶靈頓道 Bowrington Road night open area restaurant.JPG",
    "fog": "File:Torquay harbour in fog - geograph.org.uk - 3367173.jpg",
}


def api(titles, tries=6):
    p = {"action": "query", "format": "json", "titles": "|".join(titles),
         "prop": "imageinfo", "iiprop": "url|extmetadata", "iiurlwidth": "960"}
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(p)
    for i in range(tries):
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60))
        except Exception as e:  # rate limits happen, back off
            print("  api retry", i + 1, e)
            time.sleep(15 * (i + 1))
    raise SystemExit("Commons API unreachable")


def clean(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s or "")).strip()


def get(url, dest, tries=5):
    for i in range(tries):
        try:
            data = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
            dest.write_bytes(data)
            return
        except Exception as e:  # rate limits happen, back off
            print("  retry", i + 1, e)
            time.sleep(10 * (i + 1))
    raise SystemExit("could not fetch " + url)


def main():
    IMG.mkdir(exist_ok=True)
    titles = list(PHOTOS.values())
    meta = {}
    for i in range(0, len(titles), 10):
        d = api(titles[i:i + 10])
        norm = {n["to"]: n["from"] for n in d["query"].get("normalized", [])}
        for pg in d["query"]["pages"].values():
            meta[norm.get(pg["title"], pg["title"])] = pg
        time.sleep(3)

    credits = []
    for key, title in PHOTOS.items():
        pg = meta[title]
        ii = pg["imageinfo"][0]
        m = ii["extmetadata"]
        dest = IMG / f"{key}.jpg"
        if not dest.exists():
            print("fetch", key)
            get(ii["thumburl"], dest)
            time.sleep(4)
        credits.append({
            "key": key, "title": title[5:],
            "artist": clean(m.get("Artist", {}).get("value")),
            "license": clean(m.get("LicenseShortName", {}).get("value")),
            "license_url": clean(m.get("LicenseUrl", {}).get("value")),
            "page": ii["descriptionurl"],
        })

    (IMG / "credits.json").write_text(json.dumps(credits, indent=1, ensure_ascii=False))
    lines = ["# Photo credits", "",
             "Every image in Sodium Lights is a real photograph taken by a person, found on",
             "Wikimedia Commons under a free licence. They are shown with a colour treatment",
             "(duotone, halftone, tilt), which counts as an adaptation. Each picture keeps its",
             "original licence; share-alike ones stay share-alike.", "",
             "| In game | Photo | By | Licence |", "|---|---|---|---|"]
    for c in credits:
        lic = f"[{c['license']}]({c['license_url']})" if c["license_url"] else c["license"]
        lines.append(f"| `{c['key']}` | [{c['title']}]({c['page']}) | {c['artist']} | {lic} |")
    (ROOT / "CREDITS.md").write_text("\n".join(lines) + "\n")
    print("done:", len(credits), "photos")


if __name__ == "__main__":
    main()
