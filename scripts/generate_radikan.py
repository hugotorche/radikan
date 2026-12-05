#!/usr/bin/env python3
"""Regenerate the Radikan index, word files, relations, and KanjiVG drawings.

Downloads openly licensed sources into scripts/.cache (gitignored) and writes:
  src/data/index.json       compact kanji index loaded at startup
  src/data/words/*.json     common words, one file per kanji JLPT level
  src/data/relations.json   component and radical neighbours inside the set
  public/kanjivg/*.svg      one drawing per kanji, fetched when a fiche opens

The hand list in src/data/radikan.json is kept for the original 17 kanji
(meanings, notes, structure) and for the radicals and components we named.
"""

from __future__ import annotations

import csv
import io
import json
import re
import tarfile
import unicodedata
import urllib.request
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
CACHE = Path(__file__).resolve().parent / ".cache"
SEED = ROOT / "src" / "data" / "radikan.json"
INDEX = ROOT / "src" / "data" / "index.json"
WORDS = ROOT / "src" / "data" / "words"
RELATIONS = ROOT / "src" / "data" / "relations.json"
SVG_DIR = ROOT / "public" / "kanjivg"
QUALITY = ROOT / "src" / "data" / "quality.json"

RELEASE = "3.6.2%2B20261201004531"
SOURCES = {
    "kanji_levels": "https://raw.githubusercontent.com/davidluzgouveia/kanji-data/master/kanji.json",
    "kanjidic": f"https://github.com/scriptin/jmdict-simplified/releases/download/{RELEASE}/kanjidic2-all-3.6.2%2B20261201004531.json.tgz",
    "jmdict_en": "http://ftp.edrdg.org/pub/Nihongo/JMdict_e.gz",
    "jmdict_fr": f"https://github.com/scriptin/jmdict-simplified/releases/download/{RELEASE}/jmdict-fre-3.6.2%2B20261201004531.json.tgz",
    "vocab": {
        "N5": "https://raw.githubusercontent.com/elzup/jlpt-word-list/master/src/n5.csv",
        "N4": "https://raw.githubusercontent.com/elzup/jlpt-word-list/master/src/n4.csv",
        "N3": "https://raw.githubusercontent.com/elzup/jlpt-word-list/master/src/n3.csv",
    },
}
KANJIVG = "https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/{code}.svg"
KVG = "https://kanjivg.tagaini.net/"
PRIORITY = {
    "news1": 1,
    "news2": 2,
    "ichi1": 10,
    "ichi2": 20,
    "spec1": 30,
    "spec2": 40,
    "gai1": 50,
    "gai2": 60,
}
# Other-common tail only. JLPT N5–N3 vocabulary is never cut.
OTHER_CAP = 80
LEVEL_ORDER = {"N5": 0, "N4": 1, "N3": 2, None: 3}

# Forced Japanese keywords when the frequency rule still sounds unnatural.
JA_KEYWORD_OVERRIDES = {
    "計": ["計算", "時計"],
    "論": ["議論", "論文"],
}

# Traditional 部首名 for generated radicals. Seed radicals keep the names in radikan.json.
RADICAL_NAMES = {
    2: "ぼう",
    3: "てん",
    4: "の",
    6: "はねぼう",
    7: "に",
    8: "なべぶた",
    10: "にんにょう",
    11: "いる",
    12: "はちがしら",
    13: "まきがまえ",
    14: "わかんむり",
    15: "にすい",
    16: "つくえ",
    17: "うけばこ",
    19: "ちから",
    21: "さじ",
    23: "かくしがまえ",
    24: "じゅう",
    26: "ふしづくり",
    27: "がんだれ",
    28: "む",
    29: "また",
    30: "くち",
    31: "くにがまえ",
    32: "つち",
    33: "さむらい",
    34: "ふゆがしら",
    35: "すいにょう",
    36: "ゆうべ",
    37: "だい",
    38: "おんな",
    39: "こ",
    41: "すん",
    42: "しょう",
    44: "しかばね",
    46: "やま",
    47: "まがりがわ",
    48: "たくみ",
    50: "はば",
    51: "ほす",
    52: "いとがしら",
    53: "まだれ",
    54: "えんにょう",
    56: "しきがまえ",
    57: "ゆみ",
    58: "いのこがしら",
    59: "さんづくり",
    60: "ぎょうにんべん",
    61: "こころ",
    62: "ほこづくり",
    63: "と",
    65: "しんよう",
    67: "ぶん",
    68: "とます",
    69: "おの",
    70: "ほう",
    72: "ひ",
    73: "いわく",
    74: "つき",
    75: "き",
    76: "あくび",
    77: "とめる",
    78: "かばね",
    79: "るまた",
    80: "なかれ",
    83: "うじ",
    84: "きがまえ",
    86: "ひへん",
    88: "ちち",
    93: "うし",
    94: "いぬ",
    96: "たま",
    100: "うまれる",
    101: "もちいる",
    102: "た",
    103: "ひき",
    104: "やまいだれ",
    105: "はつがしら",
    106: "しろ",
    108: "さら",
    109: "め",
    111: "や",
    112: "いし",
    113: "しめす",
    115: "のぎ",
    116: "あな",
    117: "たつ",
    118: "たけ",
    119: "こめ",
    120: "いと",
    122: "あみがしら",
    123: "ひつじ",
    124: "はね",
    125: "おい",
    128: "みみ",
    130: "にく",
    132: "みずから",
    136: "ます",
    137: "ふね",
    138: "うしとら",
    139: "いろ",
    144: "ぎょうがまえ",
    145: "ころも",
    146: "おおいかんむり",
    147: "みる",
    148: "つの",
    154: "かい",
    155: "あか",
    156: "はしる",
    157: "あし",
    160: "からい",
    163: "むら",
    164: "ひよみのとり",
    166: "さと",
    167: "かね",
    168: "ながい",
    169: "もん",
    172: "ふるとり",
    173: "あめ",
    174: "あお",
    175: "あらず",
    176: "めん",
    177: "かわ",
    180: "おと",
    181: "おおがい",
    182: "かぜ",
    183: "とぶ",
    184: "しょく",
    185: "くび",
    187: "うま",
    189: "たかい",
    190: "かみがしら",
    195: "うお",
    196: "とり",
    203: "くろ",
}


def download(url: str, dest: Path) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 0:
        return dest
    print("download", url)
    urllib.request.urlretrieve(url, dest)
    return dest


def load_jmdict_entries(url: str) -> list[dict]:
    """JMdict_e still carries ke_pri/re_pri. The simplified JSON drops them."""
    import gzip

    path = download(url, CACHE / "JMdict_e.gz")
    with gzip.open(path, "rt", encoding="utf8") as handle:
        xml = handle.read()
    words = []
    for chunk in xml.split("<entry>")[1:]:
        seq = re.search(r"<ent_seq>(\d+)</ent_seq>", chunk)
        if not seq:
            continue
        forms = []
        priorities: list[str] = []
        for body in re.findall(r"<k_ele>(.*?)</k_ele>", chunk, re.S):
            keb = re.search(r"<keb>(.*?)</keb>", body)
            if not keb:
                continue
            pri = re.findall(r"<ke_pri>(.*?)</ke_pri>", body)
            inf = [token.strip("&;") for token in re.findall(r"<ke_inf>(.*?)</ke_inf>", body)]
            priorities.extend(pri)
            forms.append({"text": keb.group(1), "tags": pri + inf})
        kana = []
        for body in re.findall(r"<r_ele>(.*?)</r_ele>", chunk, re.S):
            reb = re.search(r"<reb>(.*?)</reb>", body)
            if not reb:
                continue
            pri = re.findall(r"<re_pri>(.*?)</re_pri>", body)
            priorities.extend(pri)
            kana.append({"text": reb.group(1), "tags": pri, "common": bool(pri)})
        if not forms:
            continue
        gloss = re.search(r"<gloss[^>]*>(.*?)</gloss>", chunk)
        words.append({
            "id": seq.group(1),
            "kanji": forms,
            "kana": kana,
            "sense": [{"gloss": [{"text": gloss.group(1) if gloss else ""}]}],
            "_pri": priorities,
        })
    return words


def load_json_tgz(url: str, name: str):
    archive = download(url, CACHE / name)
    with tarfile.open(archive, "r:gz") as tar:
        member = next(m for m in tar.getmembers() if m.name.endswith(".json"))
        raw = tar.extractfile(member).read()
    return json.loads(raw)


def kangxi_char(number: int) -> str:
    return unicodedata.normalize("NFKC", chr(0x2F00 + number - 1))


def kata_to_hira(text: str) -> str:
    return "".join(chr(ord(ch) - 0x60) if "\u30a1" <= ch <= "\u30f6" else ch for ch in text)


def rank_of(tags: list[str]) -> int:
    best = 9999
    for tag in tags:
        if tag in PRIORITY:
            best = min(best, PRIORITY[tag])
        elif tag.startswith("nf") and tag[2:].isdigit():
            best = min(best, 100 + int(tag[2:]))
    return best


def entry_tags(word: dict) -> list[str]:
    tags: list[str] = []
    for item in word.get("kanji", []):
        tags.extend(item.get("tags") or [])
    for item in word.get("kana", []):
        tags.extend(item.get("tags") or [])
    return tags


def parse_svg(text: str):
    text = re.sub(r"<!DOCTYPE[\s\S]*?]>", "", text)
    text = re.sub(r"<!--[\s\S]*?-->", "", text)
    return ET.fromstring(text)


def q(name: str) -> str:
    return f"{{{KVG}}}{name}"


def find_kanji_group(root, char: str):
    for el in root.iter():
        if el.tag == "{http://www.w3.org/2000/svg}g" and el.attrib.get(q("element")) == char:
            return el
    return None


def is_radical_mark(el) -> bool:
    return el.attrib.get(q("radical")) in {"general", "tradit"}


def structure_from_svg(char: str, svg: str, radical: dict):
    """Top-level KanjiVG groups, or None when they do not form one of our layouts."""
    try:
        root = parse_svg(svg)
    except ET.ParseError:
        return None, "svg parse error"
    group = find_kanji_group(root, char)
    if group is None:
        return None, "no kanji group"
    children = [child for child in list(group) if child.tag == "{http://www.w3.org/2000/svg}g"]
    loose = [child for child in list(group) if child.tag == "{http://www.w3.org/2000/svg}path"]
    if loose or len(children) != 2:
        return None, "not two top-level groups"
    positions = [child.attrib.get(q("position")) for child in children]
    layout = None
    order = None
    if set(positions) == {"left", "right"}:
        layout, order = "lr", {"left": 0, "right": 1}
    elif set(positions) == {"top", "bottom"}:
        layout, order = "tb", {"top": 0, "bottom": 1}
    elif set(positions) == {"nyoc", "nyo"}:
        layout, order = "lb", {"nyoc": 0, "nyo": 1}
    else:
        return None, f"positions {positions}"

    form_chars = {form["char"]: form["id"] for form in radical["forms"]}
    radical_char = radical["kangxiChar"]
    parts: list[dict | None] = [None, None]

    def contains_radical(el) -> bool:
        element = el.attrib.get(q("element"))
        original = el.attrib.get(q("original"))
        if is_radical_mark(el) and (element in form_chars or original in form_chars or element == radical_char or original == radical_char):
            return True
        return any(contains_radical(child) for child in list(el))

    for child in children:
        element = child.attrib.get(q("element")) or ""
        original = child.attrib.get(q("original")) or ""
        ref = form_chars.get(element) or form_chars.get(original)
        if ref is None:
            if element and (original == radical_char or element == radical_char):
                ref = element if element != radical_char else radical["forms"][0]["id"]
                if element != radical_char and element not in form_chars:
                    radical["forms"].append({"id": element, "char": element, "nameJa": radical["nameJa"], "place": ""})
                    form_chars[element] = element
            else:
                ref = element or "part"
        own = is_radical_mark(child) and (element in form_chars or original == radical_char or element == radical_char)
        nested = (not own) and contains_radical(child)
        flag = 1 if own else 2 if nested else 0
        parts[order[child.attrib.get(q("position"))]] = {"ref": ref, "flag": flag}
    if any(part is None or not part["ref"] for part in parts):
        return None, "empty part"
    return {"l": layout, "p": [[part["ref"], part["flag"]] for part in parts]}, None


def short_glosses(values: list[str], limit: int = 2) -> list[str]:
    cleaned = []
    for value in values:
        text = re.sub(r"\s+", " ", value).strip()
        if not text:
            continue
        cleaned.append(text)
    cleaned.sort(key=len)
    out = []
    for text in cleaned:
        if text not in out:
            out.append(text)
        if len(out) == limit:
            break
    return out


def main() -> None:
    CACHE.mkdir(parents=True, exist_ok=True)
    seed = json.loads(SEED.read_text(encoding="utf8"))
    levels_raw = json.loads(download(SOURCES["kanji_levels"], CACHE / "kanji-data.json").read_text(encoding="utf8"))
    kanjidic = load_json_tgz(SOURCES["kanjidic"], "kanjidic2-all.json.tgz")
    jmdict = {"words": load_jmdict_entries(SOURCES["jmdict_en"])}
    print(f"jmdict entries kept for scanning {len(jmdict['words'])}")
    jmdict_fr = load_json_tgz(SOURCES["jmdict_fr"], "jmdict-fre.json.tgz")

    by_literal = {item["literal"]: item for item in kanjidic["characters"]}
    french_by_id = {}
    for word in jmdict_fr["words"]:
        gloss = next((g["text"] for sense in word["sense"] for g in sense["gloss"] if g.get("text")), "")
        if gloss:
            french_by_id[word["id"]] = gloss

    vocab_level: dict[str, str] = {}
    for level, url in SOURCES["vocab"].items():
        path = download(url, CACHE / f"vocab-{level}.csv")
        with path.open(encoding="utf8") as handle:
            for row in csv.DictReader(handle):
                expression = (row.get("expression") or "").strip()
                if not expression:
                    continue
                previous = vocab_level.get(expression)
                if previous is None or LEVEL_ORDER[level] < LEVEL_ORDER[previous]:
                    vocab_level[expression] = level

    selected = {char for char, row in levels_raw.items() if row.get("jlpt_new") in {3, 4, 5}}
    seed_kanji = {row["char"]: row for row in seed["kanji"]}
    selected |= set(seed_kanji)
    print(f"selected {len(selected)} kanji ({len(seed_kanji)} seeded)")

    radicals_by_number = {}
    for radical in seed["radicals"]:
        radicals_by_number[radical["kangxi"]] = json.loads(json.dumps(radical))
    components = {row["id"]: row for row in seed["components"]}
    seed_component_ids = set(components)
    doubtful_radicals: list[dict] = []

    def reading_name(literal: str) -> str:
        item = by_literal.get(literal)
        groups = ((item or {}).get("readingMeaning") or {}).get("groups") or []
        if not groups:
            return literal
        readings = [r["value"] for group in groups for r in group["readings"]]
        kun = [value for value in readings if "." in value]
        on = [value for value in readings if re.fullmatch(r"[ァ-ヶー]+", value)]
        if kun:
            return kata_to_hira(kun[0].split(".")[0])
        if on:
            return kata_to_hira(on[0])
        return literal

    def glosses(literal: str, lang: str) -> list[str]:
        item = by_literal.get(literal)
        reading = (item or {}).get("readingMeaning") or {}
        if not reading.get("groups"):
            return []
        values = [
            meaning["value"]
            for group in item["readingMeaning"]["groups"]
            for meaning in group["meanings"]
            if meaning["lang"] == lang
        ]
        return short_glosses(values)

    def radical_for(number: int) -> dict:
        if number in radicals_by_number:
            return radicals_by_number[number]
        char = kangxi_char(number)
        name = RADICAL_NAMES.get(number)
        if not name:
            name = reading_name(char)
            doubtful_radicals.append({"n": number, "char": char, "name": name})
        en = glosses(char, "en") or [char]
        fr = glosses(char, "fr") or en
        ja = glosses(char, "en") and [char]
        radical = {
            "id": f"k{number}",
            "kangxi": number,
            "kangxiChar": char,
            "nameJa": name,
            "meaningFr": fr[0],
            "meaningEn": en[0],
            "meaningJa": char,
            "strokes": by_literal.get(char, {}).get("misc", {}).get("strokeCounts", [0])[0],
            "forms": [{"id": f"k{number}", "char": char, "nameJa": name, "place": ""}],
        }
        radicals_by_number[number] = radical
        return radical

    def ensure_component(ref: str) -> None:
        if any(form["id"] == ref for radical in radicals_by_number.values() for form in radical["forms"]):
            return
        if ref in components:
            return
        en = glosses(ref, "en")
        fr = glosses(ref, "fr") or en or [ref]
        components[ref] = {
            "id": ref,
            "char": ref,
            "meaningFr": fr[0],
            "meaningEn": (en or fr)[0],
            "meaningJa": ref,
        }

    keyword_index: dict[str, list] = defaultdict(list)
    for entry in jmdict["words"]:
        if rank_of(entry_tags(entry)) == 9999:
            continue
        for kanji_form in entry.get("kanji", []):
            text = kanji_form["text"]
            if any(tag in {"rK", "sK"} for tag in kanji_form.get("tags") or []):
                continue
            form_rank = rank_of(kanji_form.get("tags") or entry_tags(entry))
            level = vocab_level.get(text)
            seen_in_word = set()
            for ch in text:
                if not is_kanji_char(ch) or ch in seen_in_word:
                    continue
                seen_in_word.add(ch)
                keyword_index[ch].append((text, level, form_rank))

    svg_text: dict[str, str] = {}

    def fetch_svg(char: str) -> str | None:
        code = f"{ord(char):05x}"
        dest = SVG_DIR / f"{code}.svg"
        cached = CACHE / "kanjivg" / f"{code}.svg"
        if dest.exists() and dest.stat().st_size > 200:
            return dest.read_text(encoding="utf8")
        if cached.exists():
            text = cached.read_text(encoding="utf8")
            dest.write_text(text, encoding="utf8")
            return text
        try:
            with urllib.request.urlopen(KANJIVG.format(code=code), timeout=30) as response:
                text = response.read().decode("utf8")
        except Exception:
            return None
        cached.parent.mkdir(parents=True, exist_ok=True)
        cached.write_text(text, encoding="utf8")
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(text, encoding="utf8")
        return text

    SVG_DIR.mkdir(parents=True, exist_ok=True)
    print("fetching kanji drawings")
    with ThreadPoolExecutor(max_workers=16) as pool:
        fetched = list(pool.map(fetch_svg, sorted(selected)))
    for char, text in zip(sorted(selected), fetched):
        if text:
            svg_text[char] = text

    limits = {
        "missingSvg": [],
        "missingFrench": [],
        "missingJaKeyword": [],
        "wholeDrawing": [],
        "radicalNameIsReading": [],
        "doubtfulJaKeyword": [],
        "doubtfulRadicalName": [],
    }
    kanji_rows = []
    for char in sorted(selected):
        item = by_literal.get(char)
        misc = (item or {}).get("misc", {})
        number = next((r["value"] for r in (item or {}).get("radicals", []) if r["type"] == "classical"), None)
        if number is None:
            number = 1
        radical = radical_for(number)
        seeded = seed_kanji.get(char)
        svg = svg_text.get(char)
        if svg is None:
            limits["missingSvg"].append(char)
        structure = None
        reason = "no svg"
        if seeded and "structure" in seeded:
            structure = None if seeded["structure"] is None else compact_seed_structure(seeded["structure"])
            reason = None
        elif svg:
            structure, reason = structure_from_svg(char, svg, radical)
        if structure is None and reason and char not in seed_kanji:
            limits["wholeDrawing"].append({"char": char, "reason": reason})
        if structure:
            for ref, _flag in structure["p"]:
                ensure_component(ref)
        if seeded:
            fr, en, ja = seeded["meaningsFr"], seeded["meaningsEn"], seeded["meaningsJa"]
            on, kun = seeded["on"], seeded["kun"]
            strokes, grade, level = seeded["strokes"], seeded["grade"], seeded["jlpt"]
            notes = (seeded.get("radicalNoteFr"), seeded.get("radicalNoteEn"), seeded.get("radicalNoteJa"))
        else:
            fr = glosses(char, "fr")
            en = glosses(char, "en") or [char]
            if not fr:
                fr = en
                limits["missingFrench"].append(char)
            ja, doubt = ja_keywords(keyword_index.get(char, []), char)
            if not ja:
                ja = [char]
                limits["missingJaKeyword"].append(char)
            if doubt:
                limits["doubtfulJaKeyword"].append({"char": char, "ja": ja, "why": doubt})
            readings = [r for group in item["readingMeaning"]["groups"] for r in group["readings"]] if item else []
            on = [r["value"] for r in readings if r["type"] == "ja_on"]
            kun = [r["value"] for r in readings if r["type"] == "ja_kun"]
            strokes = (misc.get("strokeCounts") or [0])[0]
            grade = misc.get("grade")
            level = levels_raw.get(char, {}).get("jlpt_new")
            notes = (None, None, None)
            if radical["id"].startswith("k") and radical["kangxi"] not in {row["kangxi"] for row in seed["radicals"]}:
                pass
        row = {
            "c": char,
            "lv": level,
            "fr": fr,
            "en": en,
            "ja": ja,
            "on": on,
            "kun": kun,
            "s": strokes,
            "g": grade,
            "r": radical["id"],
            "st": structure,
            "freq": (misc or {}).get("frequency"),
        }
        if notes[0]:
            row["nf"], row["ne"], row["nj"] = notes
        kanji_rows.append(row)

    for ref, comp in components.items():
        if ref in seed_component_ids:
            continue
        words = next((row["ja"] for row in kanji_rows if row["c"] == comp["char"]), None)
        if words and words[0] != comp["char"]:
            comp["meaningJa"] = words[0]
    limits["doubtfulRadicalName"] = doubtful_radicals

    kanji_rows.sort(key=lambda row: (-(row["lv"] or 0), row["freq"] if row["freq"] else 99999, row["c"]))
    for row in kanji_rows:
        row.pop("freq", None)

    # Words.
    our_chars = {row["c"] for row in kanji_rows}
    level_by_char = {row["c"]: row["lv"] for row in kanji_rows}
    buckets: dict[str, dict[str, list]] = defaultdict(lambda: defaultdict(list))
    seen: dict[str, set] = defaultdict(set)
    stats = {"jlpt": {"N5": 0, "N4": 0, "N3": 0}, "other": 0, "missingFrenchWord": 0, "capped": [], "unique": set()}

    def add_word(char: str, word: dict) -> None:
        key = (word["w"], word["k"])
        if key in seen[char]:
            return
        seen[char].add(key)
        level = level_by_char[char]
        file_key = {5: "n5", 4: "n4", 3: "n3", 2: "n2", 1: "n1"}.get(level, "other")
        buckets[file_key][char].append(word)
        stats["unique"].add(word["w"])

    for entry in jmdict["words"]:
        tags = entry_tags(entry)
        priority = rank_of(tags)
        forms = []
        for kanji in entry.get("kanji", []):
            if any(tag in {"rK", "sK"} for tag in kanji.get("tags") or []):
                continue
            forms.append(kanji["text"])
        if not forms:
            continue
        relevant = []
        for form in forms:
            chars = [ch for ch in form if ch in our_chars]
            if chars:
                relevant.append((form, chars))
        if not relevant:
            continue
        vocab_hit = next((vocab_level[form] for form, _chars in relevant if form in vocab_level), None)
        if priority == 9999 and vocab_hit is None:
            # The written form itself may be the vocab item even when another spelling is the common one.
            vocab_hit = next((vocab_level[form] for form, _chars in relevant if form in vocab_level), None)
        if priority == 9999 and vocab_hit is None:
            continue
        kana = ""
        for item in entry.get("kana", []):
            if item.get("common"):
                kana = item["text"]
                break
        if not kana and entry.get("kana"):
            kana = entry["kana"][0]["text"]
        english = next((g["text"] for sense in entry["sense"] for g in sense["gloss"] if g.get("text")), "")
        french = french_by_id.get(entry["id"], "")
        for form, chars in relevant:
            level = vocab_level.get(form)
            for ch in dict.fromkeys(chars):
                add_word(ch, {"w": form, "k": kana, "en": english, "fr": french, "lv": level, "rank": priority if priority < 9999 else 5000})

    # JLPT entries that never appeared in JMdict.
    attached = {word["w"] for words in seen.values() for word in ({"w": pair[0]} for pair in words)}
    # seen values are (w, k) tuples
    attached_words = {pair[0] for pairs in seen.values() for pair in pairs}
    for expression, level in vocab_level.items():
        if expression in attached_words:
            continue
        chars = [ch for ch in expression if ch in our_chars]
        if not chars:
            continue
        for ch in dict.fromkeys(chars):
            add_word(ch, {"w": expression, "k": "", "en": "", "fr": "", "lv": level, "rank": 4000})

    counts = []
    for file_key, per_char in buckets.items():
        for char, words in per_char.items():
            words.sort(key=lambda word: (LEVEL_ORDER[word["lv"]], word["rank"], word["w"]))
            jlpt_words = [word for word in words if word["lv"]]
            other_words = [word for word in words if not word["lv"]]
            if len(other_words) > OTHER_CAP:
                stats["capped"].append({"char": char, "kept": OTHER_CAP, "dropped": len(other_words) - OTHER_CAP})
                other_words = other_words[:OTHER_CAP]
            kept = jlpt_words + other_words
            for word in kept:
                if word["lv"] in stats["jlpt"]:
                    stats["jlpt"][word["lv"]] += 1
                else:
                    stats["other"] += 1
                if not word["fr"]:
                    stats["missingFrenchWord"] += 1
            for word in kept:
                word.pop("rank", None)
            per_char[char] = kept
            counts.append(len(kept))
        # drop empty
        buckets[file_key] = {char: words for char, words in per_char.items() if words}

    # Relations inside the set.
    chars_of: dict[str, set[str]] = {}
    radical_of = {}
    for row in kanji_rows:
        chars = set()
        if row["st"]:
            for ref, _flag in row["st"]["p"]:
                form_char = None
                for radical in radicals_by_number.values():
                    for form in radical["forms"]:
                        if form["id"] == ref:
                            form_char = form["char"]
                chars.add(form_char or components.get(ref, {}).get("char") or ref)
        chars_of[row["c"]] = chars
        radical_of[row["c"]] = row["r"]
    relations = {}
    for row in kanji_rows:
        char = row["c"]
        component_users = [other for other, parts in chars_of.items() if other != char and char in parts]
        same_radical = [other for other, radical in radical_of.items() if other != char and radical == row["r"]]
        relations[char] = {"c": component_users, "r": same_radical}

    index = {
        "v": 1,
        "radicals": [compact_radical(radical) for radical in radicals_by_number.values()],
        "components": [compact_component(row) for row in components.values()],
        "kanji": kanji_rows,
        "rs": radical_senses(list(radicals_by_number.values()), kanji_rows),
    }
    # Keep explicit nulls for missing structure.
    for row in index["kanji"]:
        row["st"] = row.get("st")
        if "g" not in row:
            row["g"] = None

    INDEX.write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    WORDS.mkdir(parents=True, exist_ok=True)
    for obsolete in WORDS.glob("*.json"):
        obsolete.unlink()
    for file_key, per_char in buckets.items():
        (WORDS / f"{file_key}.json").write_text(json.dumps(per_char, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    RELATIONS.write_text(json.dumps(relations, ensure_ascii=False, separators=(",", ":")), encoding="utf8")

    counts.sort()
    summary = {
        "kanji": len(kanji_rows),
        "byLevel": {str(level): sum(1 for row in kanji_rows if row["lv"] == level) for level in (5, 4, 3, 2, 1)},
        "words": {
            "attachments": sum(counts),
            "uniqueExpressions": len(stats["unique"]),
            "jlpt": stats["jlpt"],
            "otherCommon": stats["other"],
            "missingFrench": stats["missingFrenchWord"],
            "max": counts[-1] if counts else 0,
            "median": counts[len(counts) // 2] if counts else 0,
            "capped": stats["capped"],
        },
        "limits": {key: value if key == "wholeDrawing" else value for key, value in limits.items()},
        "wholeDrawingCount": len(limits["wholeDrawing"]),
    }
    # wholeDrawing can be long; keep it, but also a count
    QUALITY.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf8")
    print(json.dumps({k: summary[k] for k in ("kanji", "byLevel", "words", "wholeDrawingCount")}, ensure_ascii=False, indent=2))
    print("missing french kanji", len(limits["missingFrench"]))
    print("missing svg", limits["missingSvg"])
    print("capped", len(stats["capped"]))


def compact_seed_structure(structure: dict | None):
    if not structure:
        return None
    parts = []
    for part in structure["parts"]:
        flag = 1 if part.get("radical") else 2 if part.get("containsRadical") else 0
        parts.append([part["ref"], flag])
    return {"l": structure["layout"], "p": parts}


def compact_radical(radical: dict) -> dict:
    return {
        "id": radical["id"],
        "n": radical["kangxi"],
        "c": radical["kangxiChar"],
        "y": radical["nameJa"],
        "fr": radical["meaningFr"],
        "en": radical["meaningEn"],
        "ja": radical["meaningJa"],
        "s": radical["strokes"],
        "f": [{"id": form["id"], "c": form["char"], "y": form["nameJa"]} for form in radical["forms"]],
    }


def compact_component(row: dict) -> dict:
    return {"id": row["id"], "c": row["char"], "fr": row["meaningFr"], "en": row["meaningEn"], "ja": row["meaningJa"]}


# Extra everyday senses for the radicals Hugo named. The gloss stays too.
SENSE_EXTRAS = {
    "hito": {"fr": ["personne"], "en": ["person", "human"]},
    "gen": {"fr": ["parole"], "en": ["speech"]},
    "mizu": {"fr": ["eau"], "en": ["water"]},
}
SENSE_MIN_KANJI = 4
SENSE_CAP = 50


def clean_sense(text: str) -> list[str]:
    text = text.split("(")[0]
    words = []
    for part in re.split(r"[,/·]", text):
        word = part.strip()
        if not word or len(word) > 24:
            continue
        if "radical" in word.lower():
            continue
        words.append(word)
    return words


def radical_senses(radicals: list[dict], kanji_rows: list[dict]) -> list[dict]:
    """FR/EN senses for the radicals that actually show up often."""
    counts: dict[str, int] = defaultdict(int)
    for row in kanji_rows:
        counts[row["r"]] += 1
    ranked = sorted(
        (radical for radical in radicals if counts[radical["id"]] >= SENSE_MIN_KANJI),
        key=lambda radical: (-counts[radical["id"]], radical["id"]),
    )[:SENSE_CAP]
    table = []
    for radical in ranked:
        extra = SENSE_EXTRAS.get(radical["id"], {})
        fr: list[str] = []
        en: list[str] = []
        for word in list(extra.get("fr", [])) + clean_sense(radical["meaningFr"]):
            if word not in fr:
                fr.append(word)
        for word in list(extra.get("en", [])) + clean_sense(radical["meaningEn"]):
            if word not in en:
                en.append(word)
        if not fr and not en:
            continue
        kangxi = radical["kangxiChar"]
        forms = []
        for form in radical["forms"]:
            if form["char"] not in forms:
                forms.append(form["char"])
        variants = [char for char in forms if char != kangxi]
        chars = variants + ([kangxi] if kangxi not in variants else [])
        if kangxi not in chars:
            chars.append(kangxi)
        table.append({"id": radical["id"], "c": chars, "fr": fr[:3], "en": en[:3]})
    return table


def is_kana(ch: str) -> bool:
    return "\u3040" <= ch <= "\u30ff" or ch == "ー"


def is_kanji_char(ch: str) -> bool:
    code = ord(ch)
    return (
        0x3400 <= code <= 0x9FFF
        or 0xF900 <= code <= 0xFAFF
        or 0x20000 <= code <= 0x3FFFF
    )


def keyword_score(text: str, char: str, jlpt: str | None, rank: int) -> tuple:
    """Prefer an ordinary N5–N3 word. Compounds beat rare okurigana."""
    kana = sum(1 for ch in text if is_kana(ch))
    cores = [ch for ch in text if is_kanji_char(ch)]
    awkward = kana > 2 or len(text) > 4
    level = {"N5": 0, "N4": 1, "N3": 2}.get(jlpt or "", 9)
    compound = kana == 0 and len(cores) >= 2 and len(text) <= 4 and char in cores
    simple = bool(jlpt) and text.startswith(char) and text.count(char) == 1 and 1 <= kana <= 2
    if compound:
        shape = 0
    elif simple:
        shape = 1
    elif text == char:
        shape = 2
    else:
        shape = 4
    return (1 if awkward else 0, 0 if jlpt else 1, shape, level, rank, len(text), text)


def keyword_doubt(text: str, char: str, jlpt: str | None) -> str | None:
    kana = sum(1 for ch in text if is_kana(ch))
    cores = [ch for ch in text if is_kanji_char(ch)]
    if text == char:
        return "seulement le kanji"
    if kana > 2 or len(text) > 4:
        return "forme lourde"
    if not jlpt and not (kana == 0 and len(cores) >= 2):
        return "hors vocabulaire courant"
    return None


def ja_keywords(found: list, char: str) -> tuple[list[str], str | None]:
    if char in JA_KEYWORD_OVERRIDES:
        return list(JA_KEYWORD_OVERRIDES[char]), None
    ranked = sorted(found, key=lambda item: keyword_score(item[0], char, item[1], item[2]))
    out = []
    seen = set()
    winner = None
    for text, level, _rank in ranked:
        if text in seen:
            continue
        seen.add(text)
        if winner is None:
            winner = (text, level)
        out.append(text)
        if len(out) == 2:
            break
    if winner is None:
        return [], "aucun mot"
    return out, keyword_doubt(winner[0], char, winner[1])


if __name__ == "__main__":
    main()
