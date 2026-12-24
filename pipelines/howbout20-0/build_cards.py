#!/usr/bin/env python3
"""Build the verified howbout20-0 Cowboys player-season pool.

Stats come from downloaded sources. This script never invents a counting stat.
Ratings are a design-target transform of those real stats and honors.

Sources:
- Offense 1970-2025: Pro Football Reference season lines via
  https://historicalfantasyfootballstats.com/data/csv/all-seasons.csv
  (targets before 1992 and some fumble splits are estimated there; those
  fractional fields are ignored).
- Defense 1999-2025: nflverse stats_player regular-season files.
- Offensive line snaps 2013-2025: nflverse snap_counts.
- Honors and 1966-1969 season lines: Wikipedia player pages and the
  Dallas Cowboys Ring of Honor page.
- Head coaches 1966-2025: Wikipedia "List of Dallas Cowboys seasons".
- Trades: nflverse trades release. Draft tags: nflverse rosters plus
  https://raw.githubusercontent.com/leesharpe/nfldata/master/data/draft_picks.csv
"""

from __future__ import annotations

import csv
import gzip
import json
import re
import time
import urllib.parse
import urllib.request
from collections import defaultdict
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]  # repo root: pipelines/howbout20-0/build_cards.py
OUT = ROOT / "data" / "howbout20" / "cards.json"
CACHE = Path("/tmp/cowboys-data")
UA = "howbout20-0-builder/1.0 (fan game; local data build)"

SEASON_MIN = 1966
SEASON_MAX = 2025
SB_SEASONS = {1971, 1977, 1992, 1993, 1995}
HEARTBREAK_SEASONS = {1975, 1978, 1981, 1988, 1989, 1994, 2000, 2001, 2007, 2014, 2015, 2016}
DYNASTY_SEASONS = set(range(1991, 1997))

HONOR_PAGES = [
    "Rayfield Wright",
    "Ralph Neely",
    "John Niland (American football)",
    "Nate Newton (American football)",
    "Mark Tuinei",
    "Mark Stepnoski",
    "Erik Williams",
    "Larry Allen",
    "Flozell Adams",
    "Andre Gurode",
    "Travis Frederick",
    "Tyron Smith",
    "Zack Martin",
    "Pat Donovan (American football)",
    "Tom Rafferty",
    "Herbert Scott (American football)",
    "Blaine Nye",
    "Bob Lilly",
    "George Andrie",
    "Jethro Pugh",
    "Harvey Martin",
    "Randy White (American football)",
    "Too Tall Jones",
    "Jim Jeffcoat",
    "Charles Haley",
    "Tony Tolbert",
    "Leon Lett",
    "Russell Maryland",
    "Chad Hennings",
    "Lee Roy Jordan",
    "Chuck Howley",
    "D. D. Lewis (1970s linebacker)",
    "Bob Breunig",
    "Thomas Henderson (American football)",
    "Dexter Coakley",
    "Ken Norton Jr.",
    "Dat Nguyen",
    "Mel Renfro",
    "Cornell Green (defensive back)",
    "Cliff Harris",
    "Charlie Waters",
    "Dennis Thurman",
    "Everson Walls",
    "Darren Woodson",
    "Deion Sanders",
    "Larry Brown (cornerback)",
    "Kevin Smith (cornerback)",
    "Bill Bates",
    "Mike Ditka",
    "Billy Joe DuPree",
    "Doug Cosbie",
    "Jay Novacek",
]

STAT_PAGES = [
    "Don Meredith",
    "Craig Morton",
    "Don Perkins",
    "Calvin Hill",
    "Duane Thomas (American football)",
    "Bob Hayes (American football)",
    "Bob Hayes",
    "Lance Rentzel",
    "Roger Staubach",
    "Herschel Walker",
    "Tony Dorsett",
    "Drew Pearson (American football)",
    "Mike Ditka",
    "Billy Joe DuPree",
]


def fetch(url: str, dest: Path) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 200:
        return dest
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=90) as response:
        dest.write_bytes(response.read())
    return dest


def wiki(title: str, prop: str) -> str:
    safe = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    dest = CACHE / "wiki" / f"{safe}.{prop}.txt"
    if dest.exists() and dest.stat().st_size > 50:
        return dest.read_text(encoding="utf-8", errors="replace")
    url = "https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode(
        {
            "action": "parse",
            "page": title,
            "prop": prop,
            "format": "json",
            "formatversion": "2",
            "redirects": "1",
        }
    )
    payload = None
    for attempt in range(6):
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=60) as response:
                payload = json.load(response)
            break
        except Exception as exc:  # noqa: BLE001
            code = getattr(exc, "code", None)
            if code == 429 and attempt < 5:
                time.sleep(2.5 * (attempt + 1))
                continue
            print("wiki fail", title, exc)
            return ""
    if payload is None or "error" in payload:
        print("wiki miss", title, None if payload is None else payload["error"].get("code"))
        return ""
    text = payload["parse"]["wikitext"] if prop == "wikitext" else payload["parse"]["text"]
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(text, encoding="utf-8")
    time.sleep(0.2)
    return text


def slug(name: str) -> str:
    name = name.replace("'", "").replace(".", "")
    name = name.lower()
    return re.sub(r"[^a-z0-9]+", "-", name).strip("-")


def num(value: str | None) -> float:
    if value is None:
        return 0.0
    value = str(value).strip().replace(",", "")
    if value in {"", "NA", "None", "null"}:
        return 0.0
    try:
        return float(value)
    except ValueError:
        return 0.0


def is_int_text(value: str | None) -> bool:
    if value is None:
        return False
    value = str(value).strip().replace(",", "")
    return bool(re.fullmatch(r"-?\d+", value))


def clean_name(name: str) -> str:
    name = name.replace('"', "").replace("“", "").replace("”", "")
    name = re.sub(r"\s+", " ", name).strip()
    name = name.replace(" ,", ",")
    return name


PAGE_POSITION = {
    "Deion Sanders": "SEC",
    "Ken Norton Jr.": "F7",
    "Dennis Thurman": "SEC",
    "Andre Gurode": "OL",
    "D. D. Lewis (1970s linebacker)": "F7",
    "John Niland (American football)": "OL",
    "Herbert Scott (American football)": "OL",
    "Too Tall Jones": "F7",
    "Mike Ditka": "TE",
}


class TableGrid(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.tables: list[list[list[str]]] = []
        self._table = None
        self._row = None
        self._cell = None
        self._capture = False
        self._skip_depth = 0

    def handle_starttag(self, tag, attrs):
        if tag == "table":
            if self._table is None:
                self._table = []
                self._skip_depth = 0
            else:
                self._skip_depth += 1
            return
        if self._table is None or self._skip_depth:
            return
        if tag == "tr":
            self._row = []
        elif tag in {"td", "th"} and self._row is not None:
            data = dict(attrs)
            self._cell = {
                "text": [],
                "rowspan": int(data.get("rowspan") or 1),
                "colspan": int(data.get("colspan") or 1),
            }
            self._capture = True

    def handle_endtag(self, tag):
        if tag == "table":
            if self._skip_depth:
                self._skip_depth -= 1
                return
            if self._table is not None:
                grid = expand(self._table)
                if grid:
                    self.tables.append(grid)
            self._table = None
            return
        if self._table is None or self._skip_depth:
            return
        if tag in {"td", "th"} and self._capture and self._cell is not None and self._row is not None:
            text = re.sub(r"\s+", " ", " ".join(self._cell["text"])).strip()
            self._cell["text"] = text
            self._row.append(self._cell)
            self._capture = False
            self._cell = None
        elif tag == "tr" and self._row is not None:
            if self._row:
                self._table.append(self._row)
            self._row = None

    def handle_data(self, data):
        if self._capture and self._cell is not None:
            self._cell["text"].append(data)


def expand(rows: list[list[dict]]) -> list[list[str]]:
    grid: list[list[str]] = []
    pending: dict[tuple[int, int], str] = {}
    for r_index, row in enumerate(rows):
        grid.append([])
        col = 0
        cells = list(row)
        cell_i = 0
        while cell_i < len(cells) or (r_index, col) in pending:
            if (r_index, col) in pending:
                grid[r_index].append(pending.pop((r_index, col)))
                col += 1
                continue
            cell = cells[cell_i]
            cell_i += 1
            for _ in range(cell["colspan"]):
                grid[r_index].append(cell["text"])
                for extra in range(1, cell["rowspan"]):
                    pending[(r_index + extra, col)] = cell["text"]
                col += 1
    width = max((len(row) for row in grid), default=0)
    for row in grid:
        while len(row) < width:
            row.append("")
    return grid


def header_map(grid: list[list[str]]) -> tuple[int, dict[int, str]]:
    year_row = None
    for i, row in enumerate(grid[:6]):
        if any(cell == "Year" or cell.startswith("Year") for cell in row):
            year_row = i
            break
    if year_row is None:
        return -1, {}
    labels: dict[int, list[str]] = defaultdict(list)
    for r in range(year_row, min(year_row + 3, len(grid))):
        if r > year_row and any(re.fullmatch(r"(19|20)\d{2}", cell) for cell in grid[r]):
            break
        for c, cell in enumerate(grid[r]):
            if cell and cell not in labels[c]:
                labels[c].append(cell)
    named = {c: " ".join(parts) for c, parts in labels.items()}
    return year_row, named


def column_index(named: dict[int, str], *needles: str, exclude: tuple[str, ...] = ()) -> int | None:
    for index, label in named.items():
        low = label.lower()
        if any(item in low for item in exclude):
            continue
        if all(needle.lower() in low for needle in needles):
            return index
    return None


def parse_stat_tables(html: str) -> list[dict]:
    parser = TableGrid()
    parser.feed(html)
    found = []
    for grid in parser.tables:
        start, named = header_map(grid)
        if start < 0:
            continue
        blob = " ".join(" ".join(row) for row in grid[:4]).lower()
        if "playoff" in blob or "postseason" in blob:
            continue
        year_i = column_index(named, "year")
        team_i = column_index(named, "team")
        if year_i is None or team_i is None:
            continue
        gp_i = column_index(named, "gp") or column_index(named, "games")
        gs_i = column_index(named, "gs")

        def pick(*needles: str, group: str | None = None, exclude: tuple[str, ...] = ()) -> int | None:
            for index, label in named.items():
                low = label.lower()
                if any(item in low for item in exclude):
                    continue
                if group and group not in low:
                    continue
                if all(needle in low for needle in needles):
                    return index
            return None

        pass_yds = pick("yard", group="pass") or pick("yds", group="pass")
        pass_td = pick("td", group="pass")
        pass_int = pick("int", group="pass")
        pass_att = pick("att", group="pass")
        pass_cmp = pick("cmp", group="pass") or pick("comp", group="pass")
        rush_yds = pick("yard", group="rush") or pick("yds", group="rush")
        rush_td = pick("td", group="rush")
        rush_att = pick("att", group="rush")
        rec_yds = pick("yard", group="receiv") or pick("yds", group="receiv")
        rec_td = pick("td", group="receiv")
        rec_i = pick("rec", group="receiv")
        if rec_i is None:
            rec_i = pick("rec", exclude=("record",))

        for row in grid[start + 1 :]:
            year_text = row[year_i]
            year_match = re.search(r"(19|20)\d{2}", year_text)
            team = row[team_i]
            if not year_match or "DAL" not in team:
                continue
            year = int(year_match.group(0))
            if year < SEASON_MIN or year > SEASON_MAX:
                continue

            def cell_int(index: int | None) -> int | None:
                if index is None or index >= len(row):
                    return None
                raw = row[index].replace(",", "").replace("\u2212", "-").replace("\u2013", "-")
                match = re.search(r"-?\d+", raw)
                return int(match.group(0)) if match else None

            item = {
                "season": year,
                "games": cell_int(gp_i),
                "starts": cell_int(gs_i),
                "passCmp": cell_int(pass_cmp),
                "passAtt": cell_int(pass_att),
                "passYds": cell_int(pass_yds),
                "passTd": cell_int(pass_td),
                "passInt": cell_int(pass_int),
                "rushAtt": cell_int(rush_att),
                "rushYds": cell_int(rush_yds),
                "rushTd": cell_int(rush_td),
                "rec": cell_int(rec_i),
                "recYds": cell_int(rec_yds),
                "recTd": cell_int(rec_td),
            }
            found.append(item)
    return found


def infobox_chunk(text: str) -> str:
    match = re.search(r"\{\{Infobox[^\n]*", text)
    if not match:
        return ""
    lines = []
    for line in text[match.end() :].splitlines():
        if line.strip() == "}}":
            break
        lines.append(line)
    return "\n".join(lines)


def infobox_field(text: str, field: str) -> str:
    chunk = infobox_chunk(text)
    match = re.search(rf"\|\s*{re.escape(field)}\s*=\s*", chunk)
    if not match:
        return ""
    lines = []
    for line in chunk[match.end() :].splitlines():
        if re.match(r"^\s*\|\s*[A-Za-z0-9_]+\s*=", line):
            break
        lines.append(line)
    return "\n".join(lines)


NAME_OVERRIDE = {
    "Too Tall Jones": "Ed Too Tall Jones",
}


def person_name(wikitext: str, title: str) -> str:
    if title in NAME_OVERRIDE:
        return NAME_OVERRIDE[title]
    return clean_name(re.sub(r"\s*\([^)]*\)$", "", title).strip())


def plain_wiki(text: str) -> str:
    text = re.sub(r"\[\[(?:[^\]|]+\|)?([^\]]+)\]\]", r"\1", text)
    text = re.sub(r"<[^>]+>", " ", text)
    text = text.replace("&ndash;", "-").replace("&mdash;", "-")
    text = text.replace("\u2013", "-").replace("\u2014", "-")
    return re.sub(r"\s+", " ", text).strip()


def position_code(wikitext: str) -> str | None:
    field = plain_wiki(infobox_field(wikitext, "position")).lower()
    checks = [
        ("defensive tackle", "F7"),
        ("nose tackle", "F7"),
        ("defensive end", "F7"),
        ("linebacker", "F7"),
        ("cornerback", "SEC"),
        ("safety", "SEC"),
        ("defensive back", "SEC"),
        ("quarterback", "QB"),
        ("running back", "RB"),
        ("fullback", "RB"),
        ("wide receiver", "WR"),
        ("tight end", "TE"),
        ("offensive guard", "OL"),
        ("offensive tackle", "OL"),
        ("offensive lineman", "OL"),
        ("guard", "OL"),
        ("center", "OL"),
    ]
    for needle, code in checks:
        if needle in field:
            return code
    if "tackle" in field and "defensive" not in field:
        return "OL"
    return None


def cowboys_years(wikitext: str) -> set[int]:
    field = infobox_field(wikitext, "past_teams")
    years: set[int] = set()
    bullets = re.split(r"(?:^|\n)\s*\*\s*", field)
    for bullet in bullets:
        if "Dallas Cowboys" not in bullet:
            continue
        spanned: set[int] = set()
        for start, end in re.findall(r"\{\{NFL Year\|(\d{4})(?:\|(\d{4}))?\}\}", bullet):
            stop = int(end) if end else int(start)
            spanned.update(range(int(start), stop + 1))
        if not spanned:
            found = [int(value) for value in re.findall(r"\b(?:19[6-9]\d|20[0-2]\d)\b", bullet)]
            if len(found) >= 2:
                spanned.update(range(min(found), max(found) + 1))
            else:
                spanned.update(found)
        years.update(year for year in spanned if SEASON_MIN <= year <= SEASON_MAX)
    return years


def honor_years(bullet: str) -> list[int]:
    text = bullet.replace("\u2013", "-").replace("\u2014", "-").replace("&ndash;", "-")
    groups = re.split(r",(?![^\[]*\])", text)
    years: list[int] = []
    for group in groups:
        linked = []
        for title, display in re.findall(r"\[\[([^\]|]+)(?:\|([^\]]+))?\]\]", group):
            display = display or ""
            season = None
            shown = re.fullmatch(r"\d{4}", display.strip())
            if shown:
                season = int(display.strip())
            elif "Pro Bowl" in title:
                title_year = re.search(r"(19|20)\d{2}", title)
                if title_year:
                    season = int(title_year.group(0)) - 1
            else:
                title_year = re.search(r"(19|20)\d{2}", title)
                if title_year:
                    season = int(title_year.group(0))
            if season and SEASON_MIN <= season <= SEASON_MAX:
                linked.append(season)
        if not linked:
            linked = [int(value) for value in re.findall(r"\b(?:19[6-9]\d|20[0-2]\d)\b", group)]
            linked = [year for year in linked if SEASON_MIN <= year <= SEASON_MAX]
        if len(linked) >= 2 and "-" in group:
            years.extend(range(min(linked), max(linked) + 1))
        else:
            years.extend(linked)
    return sorted(set(years))


def parse_honors(wikitext: str) -> dict[int, set[str]]:
    highlights = infobox_field(wikitext, "highlights")
    by_year: dict[int, set[str]] = defaultdict(set)
    for bullet in re.split(r"\n\*", highlights):
        low = bullet.lower()
        if any(word in low for word in ["all-american", "heisman", "college", "usfl", "rookie team"]):
            continue
        if "all-pro" not in low and "pro bowl" not in low:
            continue
        kind = None
        if "all-pro" in low:
            kind = "allpro2" if "second-team" in low or "second team" in low else "allpro1"
        elif "pro bowl" in low:
            kind = "probowl"
        if not kind:
            continue
        for year in honor_years(bullet):
            by_year[year].add(kind)
    return by_year


def slot_list(code: str) -> list[str]:
    if code == "WR":
        return ["WR", "FLEX"]
    if code == "TE":
        return ["FLEX"]
    return [code]


def comma(value: int) -> str:
    return f"{value:,}"


def offense_line(stats: dict) -> str:
    parts = []
    if (stats.get("passAtt") or 0) >= 20:
        parts.append(
            f"{comma(stats['passAtt'])} att, {comma(stats.get('passYds') or 0)} pass yds, {stats.get('passTd') or 0} TD, {stats.get('passInt') or 0} INT"
        )
    if (stats.get("rushAtt") or 0) >= 10 or (stats.get("rushTd") or 0) >= 2:
        parts.append(
            f"{comma(stats.get('rushAtt') or 0)} car, {comma(stats.get('rushYds') or 0)} rush yds, {stats.get('rushTd') or 0} TD"
        )
    if (stats.get("rec") or 0) >= 5:
        parts.append(
            f"{stats['rec']} rec, {comma(stats.get('recYds') or 0)} yds, {stats.get('recTd') or 0} TD"
        )
    games = stats.get("games")
    if games:
        parts.append(f"{games} games")
    return ", ".join(parts)


def new_card(**kwargs) -> dict:
    card = {
        "honors": [],
        "buckets": [],
        "stats": {},
        "games": None,
        "starts": None,
    }
    card.update(kwargs)
    return card


def add_card(pool: dict[tuple, dict], card: dict) -> None:
    key = (card["playerId"], card["season"], card["slots"][0])
    current = pool.get(key)
    if current is None:
        pool[key] = card
        return
    # Prefer a counting-stat card. Merge honors, buckets, and a richer stat line.
    if card.get("stats") and not current.get("stats"):
        card["honors"] = sorted(set(current["honors"]) | set(card["honors"]))
        card["buckets"] = sorted(set(current["buckets"]) | set(card["buckets"]))
        pool[key] = card
        return
    current["honors"] = sorted(set(current["honors"]) | set(card["honors"]))
    current["buckets"] = sorted(set(current["buckets"]) | set(card["buckets"]))
    if card.get("starts") and not current.get("starts"):
        current["starts"] = card["starts"]
    if card.get("games") and not current.get("games"):
        current["games"] = card["games"]


def load_offense() -> list[dict]:
    path = fetch(
        "https://historicalfantasyfootballstats.com/data/csv/all-seasons.csv",
        CACHE / "all-seasons.csv",
    )
    cards = []
    with path.open(newline="", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            if row["team"] != "DAL":
                continue
            year = int(row["year"])
            if year < 1970 or year > SEASON_MAX:
                continue
            position = row["position"]
            if position not in {"QB", "RB", "WR", "TE"}:
                continue
            stats = {
                "games": int(row["games"] or 0),
                "starts": int(row["games_started"] or 0) if is_int_text(row["games_started"]) else None,
                "passCmp": int(row["pass_cmp"] or 0),
                "passAtt": int(row["pass_att"] or 0),
                "passYds": int(row["pass_yds"] or 0),
                "passTd": int(row["pass_td"] or 0),
                "passInt": int(row["pass_int"] or 0),
                "rushAtt": int(row["rush_att"] or 0),
                "rushYds": int(row["rush_yds"] or 0),
                "rushTd": int(row["rush_td"] or 0),
                "rec": int(row["rec"] or 0),
                "recYds": int(row["rec_yds"] or 0),
                "recTd": int(row["rec_td"] or 0),
            }
            if is_int_text(row["rec_tgt"]) and year >= 1992:
                stats["targets"] = int(row["rec_tgt"])
            keep = False
            if position == "QB" and stats["passAtt"] >= 40:
                keep = True
            elif position == "RB" and (stats["rushAtt"] >= 40 or (stats["rushAtt"] >= 20 and stats["rec"] >= 10)):
                keep = True
            elif position == "WR" and (stats["rec"] >= 15 or stats["recYds"] >= 200):
                keep = True
            elif position == "TE" and (stats["rec"] >= 12 or stats["recYds"] >= 150):
                keep = True
            if not keep:
                continue
            code = position
            cards.append(
                {
                    "name": clean_name(row["player"]),
                    "season": year,
                    "position": code,
                    "slots": slot_list(code),
                    "games": stats["games"],
                    "starts": stats["starts"],
                    "stats": {key: value for key, value in stats.items() if value not in (0, None)},
                    "statLine": offense_line(stats),
                    "source": "Pro Football Reference season line (historicalfantasyfootballstats all-seasons.csv)",
                    "kind": "skill",
                }
            )
    return cards


def load_defense() -> list[dict]:
    cards = []
    for year in range(1999, SEASON_MAX + 1):
        path = fetch(
            f"https://github.com/nflverse/nflverse-data/releases/download/stats_player/stats_player_reg_{year}.csv.gz",
            CACHE / "seasons" / f"{year}.csv.gz",
        )
        with gzip.open(path, "rt", encoding="utf-8") as handle:
            for row in csv.DictReader(handle):
                if row["recent_team"] != "DAL":
                    continue
                group = row["position_group"]
                position = row["position"]
                if group not in {"DL", "LB", "DB"} and position not in {
                    "DE",
                    "DT",
                    "NT",
                    "LB",
                    "ILB",
                    "OLB",
                    "CB",
                    "S",
                    "FS",
                    "SS",
                    "DB",
                    "EDGE",
                }:
                    continue
                sacks = num(row["def_sacks"])
                interceptions = num(row["def_interceptions"])
                tackles = num(row["def_tackles_solo"]) + num(row["def_tackle_assists"])
                passes_defended = num(row["def_pass_defended"])
                tfl = num(row["def_tackles_for_loss"])
                forced = num(row["def_fumbles_forced"])
                games = num(row["games"])
                if not (sacks >= 3 or interceptions >= 2 or tackles >= 45 or passes_defended >= 8 or tfl >= 6):
                    continue
                code = "SEC" if group == "DB" or position in {"CB", "S", "FS", "SS", "DB"} else "F7"
                stats = {
                    "games": int(games),
                    "sacks": round(sacks, 1),
                    "ints": int(interceptions),
                    "tackles": int(tackles),
                    "pd": int(passes_defended),
                    "tfl": round(tfl, 1),
                    "ff": int(forced),
                }
                bits = [f"{int(games)} games"]
                if sacks:
                    bits.append(f"{sacks:.1f} sacks".replace(".0", ""))
                if interceptions:
                    bits.append(f"{int(interceptions)} INT")
                if tackles:
                    bits.append(f"{int(tackles)} tackles")
                if passes_defended:
                    bits.append(f"{int(passes_defended)} PD")
                cards.append(
                    {
                        "name": clean_name(row["player_display_name"] or row["player_name"]),
                        "season": year,
                        "position": code,
                        "slots": [code],
                        "games": int(games),
                        "starts": None,
                        "stats": {key: value for key, value in stats.items() if value},
                        "statLine": ", ".join(bits),
                        "source": "nflverse stats_player regular season",
                        "kind": "defense",
                        "raw": sacks * 4 + interceptions * 3.2 + passes_defended * 0.45 + tfl * 1.15 + tackles * 0.08 + forced * 1.3,
                    }
                )
    return cards


def load_snaps() -> list[dict]:
    grouped: dict[tuple[str, int], dict] = {}
    for year in range(2013, SEASON_MAX + 1):
        path = fetch(
            f"https://github.com/nflverse/nflverse-data/releases/download/snap_counts/snap_counts_{year}.csv.gz",
            CACHE / "snaps" / f"{year}.csv.gz",
        )
        if path.stat().st_size < 1000:
            continue
        with gzip.open(path, "rt", encoding="utf-8") as handle:
            for row in csv.DictReader(handle):
                if row["team"] != "DAL" or row.get("game_type") not in {"REG", "REG"}:
                    continue
                if row["position"] not in {"T", "G", "C", "OT", "OG", "OL"}:
                    continue
                snaps = int(float(row["offense_snaps"] or 0))
                if snaps <= 0:
                    continue
                key = (row["player"], year)
                bucket = grouped.setdefault(
                    key,
                    {"name": row["player"], "season": year, "snaps": 0, "games": 0, "position": row["position"]},
                )
                bucket["snaps"] += snaps
                bucket["games"] += 1
    cards = []
    for item in grouped.values():
        if item["snaps"] < 350:
            continue
        cards.append(
            {
                "name": clean_name(item["name"]),
                "season": item["season"],
                "position": "OL",
                "slots": ["OL"],
                "games": item["games"],
                "starts": None,
                "stats": {"games": item["games"], "offenseSnaps": item["snaps"]},
                "statLine": f"{item['games']} games, {comma(item['snaps'])} offensive snaps",
                "source": "nflverse snap_counts",
                "kind": "ol",
                "raw": item["snaps"] / 900,
            }
        )
    return cards


def coach_rating(wins: int, losses: int, ties: int, result: str) -> int:
    games = wins + losses + ties
    win_pct = wins / games if games else 0
    bonus = {"sb_win": 18, "sb_loss": 10, "nfc_loss": 6, "playoff_win": 3, "playoff_loss": 1, "none": 0}[result]
    return max(60, min(96, round(58 + (win_pct * 100 + bonus) * 0.34)))


def playoff_result(post_plain: str) -> str:
    if re.search(r"super bowl", post_plain, re.I) and re.search(r"\bwon\b", post_plain, re.I):
        return "sb_win"
    if re.search(r"super bowl", post_plain, re.I):
        return "sb_loss"
    if re.search(r"nfc championship", post_plain, re.I) and re.search(r"\bwon\b", post_plain, re.I):
        return "sb_loss"
    if re.search(r"nfc championship", post_plain, re.I):
        return "nfc_loss"
    if re.search(r"\bwon\b", post_plain, re.I):
        return "playoff_win"
    if post_plain:
        return "playoff_loss"
    return "none"


RESULT_LABEL = {
    "sb_win": "won the Super Bowl",
    "sb_loss": "lost the Super Bowl",
    "nfc_loss": "lost the NFC Championship",
    "playoff_win": "won a playoff game",
    "playoff_loss": "lost in the playoffs",
    "none": "missed the playoffs",
}


def load_coaches() -> list[dict]:
    html = wiki("List of Dallas Cowboys seasons", "text")
    parser = TableGrid()
    parser.feed(html)
    cards = []
    for grid in parser.tables:
        if not grid or "Head coach" not in grid[0]:
            continue
        for row in grid[1:]:
            if not re.fullmatch(r"(19|20)\d{2}", row[0].strip()):
                continue
            year = int(row[0])
            if year < SEASON_MIN or year > SEASON_MAX:
                continue
            if not re.fullmatch(r"\d+", row[6].strip()) or not re.fullmatch(r"\d+", row[7].strip()):
                continue
            team_wins = int(row[6])
            team_losses = int(row[7])
            team_ties = int(row[8]) if re.fullmatch(r"\d+", row[8].strip()) else 0
            result = playoff_result(plain_wiki(row[10]))
            coach_cell = plain_wiki(row[12])
            coach_cell = re.sub(r"\[[^\]]+\]", "", coach_cell).strip()
            splits = re.findall(
                r"([A-Za-z][A-Za-z.'’ \-]+?)\s*\(\s*(\d+)\s*[\-\u2013]\s*(\d+)\s*\)",
                coach_cell,
            )
            if len(splits) >= 2:
                people = [(name.strip(), int(wins), int(losses), 0) for name, wins, losses in splits]
            else:
                people = [(coach_cell, team_wins, team_losses, team_ties)]
            for name, wins, losses, ties in people:
                name = re.sub(r"\s+", " ", name).strip(" -")
                if not name:
                    continue
                record = f"{wins}-{losses}" + (f"-{ties}" if ties else "")
                games = wins + losses + ties
                cards.append(
                    {
                        "name": name,
                        "season": year,
                        "position": "HC",
                        "slots": ["HC"],
                        "games": games,
                        "starts": games,
                        "stats": {"wins": wins, "losses": losses, "ties": ties, "playoff": result},
                        "statLine": f"{record}, {RESULT_LABEL[result]}",
                        "source": "Wikipedia: List of Dallas Cowboys seasons",
                        "kind": "coach",
                        "rating": coach_rating(wins, losses, ties, result),
                        "honors": [],
                    }
                )
        break
    return cards


def apply_ratings(cards: list[dict]) -> None:
    groups: dict[str, list[dict]] = defaultdict(list)
    for card in cards:
        if "rating" in card:
            continue
        groups[card["kind"] + ":" + card["slots"][0]].append(card)

    def assign(group: list[dict], raw_of) -> None:
        scored = [(raw_of(card), card) for card in group]
        scored.sort(key=lambda item: item[0])
        last = len(scored) - 1
        for index, (raw, card) in enumerate(scored):
            pct = 0 if last == 0 else index / last
            card["rating"] = int(round(46 + 53 * (pct ** 1.45)))
            card["raw"] = round(raw, 3)

    for key, group in groups.items():
        kind = key.split(":")[0]
        if kind == "skill":
            slot = key.split(":")[1]

            def raw_skill(card, slot=slot):
                stats = card["stats"]
                games = max(card.get("games") or 1, 1)
                if slot == "QB":
                    att = stats.get("passAtt") or 1
                    interceptions = stats.get("passInt") or 0
                    any_a = (
                        (stats.get("passYds") or 0)
                        + 20 * (stats.get("passTd") or 0)
                        - 55 * interceptions
                        + 0.4 * (stats.get("rushYds") or 0)
                    ) / att
                    any_a -= (interceptions / att) * 70
                    volume = min(1, att / 420) * min(1, games / 14)
                    return any_a * (0.3 + 0.7 * volume) + ((stats.get("passYds") or 0) / games) / 120
                if slot == "RB":
                    production = (
                        (stats.get("rushYds") or 0)
                        + 0.4 * (stats.get("recYds") or 0)
                        + 18 * (stats.get("rushTd") or 0)
                        + 12 * (stats.get("recTd") or 0)
                    )
                    touches = (stats.get("rushAtt") or 0) + (stats.get("rec") or 0)
                    sample = min(1, touches / 180) * min(1, games / 12)
                    return production * sample / 100
                production = (
                    (stats.get("recYds") or 0)
                    + 22 * (stats.get("recTd") or 0)
                    + 4 * (stats.get("rec") or 0)
                    + 0.4 * (stats.get("rushYds") or 0)
                )
                sample = min(1, (stats.get("rec") or 0) / 50) * min(1, games / 12)
                return production * sample / 100

            assign(group, raw_skill)
        elif kind == "defense":
            assign(group, lambda card: card.get("raw") or 0)
        elif kind == "ol":
            def raw_ol(card):
                base = card.get("raw") or 0
                honors = set(card.get("honors") or [])
                if "First-team All-Pro" in honors:
                    base += 0.55
                elif "Second-team All-Pro" in honors:
                    base += 0.35
                elif "Pro Bowl" in honors:
                    base += 0.18
                return base

            assign(group, raw_ol)
        elif kind == "honor":
            for card in group:
                honors = set(card["honors"])
                if "First-team All-Pro" in honors:
                    card["rating"] = 92
                elif "Second-team All-Pro" in honors:
                    card["rating"] = 85
                else:
                    card["rating"] = 78

    for card in cards:
        rating = int(card["rating"])
        if rating >= 90:
            card["tier"] = "Legend"
        elif rating >= 82:
            card["tier"] = "Star"
        elif rating >= 72:
            card["tier"] = "Starter"
        elif rating >= 60:
            card["tier"] = "Role"
        else:
            card["tier"] = "Whammy"
        card.pop("raw", None)
        card.pop("kind", None)


def main() -> None:
    CACHE.mkdir(parents=True, exist_ok=True)
    pool: dict[tuple, dict] = {}

    for item in load_offense():
        card = new_card(
            name=item["name"],
            playerId=slug(item["name"]),
            season=item["season"],
            position=item["position"],
            slots=item["slots"],
            games=item["games"],
            starts=item["starts"],
            stats=item["stats"],
            statLine=item["statLine"],
            source=item["source"],
            kind=item["kind"],
        )
        add_card(pool, card)

    for item in load_defense():
        card = new_card(
            name=item["name"],
            playerId=slug(item["name"]),
            season=item["season"],
            position=item["position"],
            slots=item["slots"],
            games=item["games"],
            starts=item["starts"],
            stats=item["stats"],
            statLine=item["statLine"],
            source=item["source"],
            kind=item["kind"],
            raw=item["raw"],
        )
        add_card(pool, card)

    for item in load_snaps():
        card = new_card(
            name=item["name"],
            playerId=slug(item["name"]),
            season=item["season"],
            position=item["position"],
            slots=item["slots"],
            games=item["games"],
            starts=item["starts"],
            stats=item["stats"],
            statLine=item["statLine"],
            source=item["source"],
            kind=item["kind"],
            raw=item["raw"],
        )
        add_card(pool, card)

    for item in load_coaches():
        card = new_card(
            name=item["name"],
            playerId=slug(item["name"]),
            season=item["season"],
            position="HC",
            slots=["HC"],
            games=item["games"],
            starts=item["starts"],
            stats=item["stats"],
            statLine=item["statLine"],
            source=item["source"],
            kind="coach",
            rating=item["rating"],
        )
        add_card(pool, card)

    print("after counting stats", len(pool))

    for title in HONOR_PAGES:
        text = wiki(title, "wikitext")
        if not text:
            continue
        name = person_name(text, title)
        code = PAGE_POSITION.get(title) or position_code(text)
        years = cowboys_years(text)
        honors = parse_honors(text)
        if not code or not years or not honors:
            print("honor skip", title, "pos", code, "years", len(years), "honors", len(honors), "name", name)
            continue
        labels = {
            "allpro1": "First-team All-Pro",
            "allpro2": "Second-team All-Pro",
            "probowl": "Pro Bowl",
        }
        for year, kinds in honors.items():
            if year not in years:
                continue
            honor_names = [labels[kind] for kind in ["allpro1", "allpro2", "probowl"] if kind in kinds]
            add_card(
                pool,
                new_card(
                    name=name,
                    playerId=slug(name),
                    season=year,
                    position=code,
                    slots=slot_list(code),
                    games=None,
                    starts=None,
                    stats={},
                    statLine=", ".join(honor_names),
                    honors=honor_names,
                    source=f"Wikipedia: {title} (honors and Cowboys tenure)",
                    kind="honor",
                ),
            )

    for title in STAT_PAGES:
        html = wiki(title, "text")
        wikitext = wiki(title, "wikitext")
        if not html or not wikitext:
            continue
        name = person_name(wikitext, title)
        code = PAGE_POSITION.get(title) or position_code(wikitext)
        if not code:
            print("stat page no pos", title)
            continue
        rows = parse_stat_tables(html)
        kept = 0
        for row in rows:
            year = row["season"]
            # Counting-stat file already covers 1970+ skill players, except split DAL rows
            # such as 1989 Herschel Walker that the season file rolled into 2TM.
            existing = (slug(name), year, slot_list(code)[0]) in pool
            if existing and not (name == "Herschel Walker" and year == 1989):
                continue
            if year >= 1970 and name != "Herschel Walker":
                continue
            stats = {key: value for key, value in row.items() if key not in {"season", "starts"} and value}
            if code == "QB" and ((stats.get("passAtt") or 0) < 30 or not stats.get("passYds")):
                continue
            if code in {"RB", "WR", "TE", "FLEX"} and not (
                (stats.get("rushAtt") or 0) >= 20 or (stats.get("rec") or 0) >= 8 or (stats.get("passAtt") or 0) >= 30
            ):
                continue
            if name == "Herschel Walker" and year == 1989:
                # Keep the Dallas split only.
                pass
            add_card(
                pool,
                new_card(
                    name=name,
                    playerId=slug(name),
                    season=year,
                    position=code if code != "FLEX" else "TE",
                    slots=slot_list(code),
                    games=row.get("games"),
                    starts=row.get("starts"),
                    stats=stats,
                    statLine=offense_line({**stats, "games": row.get("games")}),
                    source=f"Wikipedia: {title} regular-season table",
                    kind="skill",
                ),
            )
            kept += 1
        print("stat page", title, "parsed", len(rows), "kept", kept)

    roh_html = wiki("Dallas Cowboys Ring of Honor", "text")
    roh_names = set()
    if roh_html:
        parser = TableGrid()
        parser.feed(roh_html)
        for grid in parser.tables:
            header = " ".join(grid[0]) if grid else ""
            if "Name" not in header:
                continue
            name_i = next(i for i, cell in enumerate(grid[0]) if "Name" in cell)
            for row in grid[1:]:
                if len(row) <= name_i:
                    continue
                person = plain_wiki(row[name_i])
                person = re.sub(r"\s+", " ", person).strip()
                if person and person.lower() not in {"name", "position"}:
                    roh_names.add(person)
    print("roh", len(roh_names))

    def norm(value: str) -> str:
        value = value.lower().replace("'", "")
        value = re.sub(r"[^a-z0-9]+", " ", value)
        return re.sub(r"\s+", " ", value).strip()

    roh_norm = {norm(name) for name in roh_names}

    trades_path = fetch(
        "https://github.com/nflverse/nflverse-data/releases/download/trades/trades.csv.gz",
        CACHE / "trades.csv.gz",
    )
    traded: dict[str, int] = {}
    with gzip.open(trades_path, "rt", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            if row.get("received") == "DAL" and row.get("pfr_name"):
                key = norm(row["pfr_name"])
                season = int(row["season"])
                traded[key] = min(season, traded.get(key, season))

    draft_path = fetch(
        "https://raw.githubusercontent.com/leesharpe/nfldata/master/data/draft_picks.csv",
        CACHE / "draft_picks.csv",
    )
    drafted_years: dict[str, int] = {}
    with draft_path.open(newline="", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            if row.get("full_name"):
                drafted_years[norm(row["full_name"])] = int(float(row["season"]))

    undrafted_names: set[str] = set()
    for year in (2018, 2020, 2022, 2024, 2025):
        path = fetch(
            f"https://github.com/nflverse/nflverse-data/releases/download/rosters/roster_{year}.csv",
            CACHE / f"roster_{year}.csv",
        )
        with path.open(newline="", encoding="utf-8") as handle:
            reader = csv.DictReader(handle)
            if "draft_number" not in (reader.fieldnames or []):
                continue
            for row in reader:
                if row.get("team") != "DAL":
                    continue
                number = (row.get("draft_number") or "").strip()
                club = (row.get("draft_club") or "").strip()
                entry = (row.get("entry_year") or "").strip()
                if number or club or not entry:
                    continue
                try:
                    if int(entry) < 2000:
                        continue
                except ValueError:
                    continue
                undrafted_names.add(norm(row["full_name"]))

    cards = list(pool.values())
    for card in cards:
        buckets = set(card["buckets"])
        if card["season"] in SB_SEASONS:
            buckets.add("sb")
        if 1966 <= card["season"] <= 1988:
            buckets.add("landry")
        if card["season"] in DYNASTY_SEASONS:
            buckets.add("nineties")
        if card["season"] in HEARTBREAK_SEASONS:
            buckets.add("heartbreak")
        if 2000 <= card["season"] <= 2009:
            buckets.add("y2k")
        if norm(card["name"]) in roh_norm:
            buckets.add("roh")
        trade_year = traded.get(norm(card["name"]))
        if trade_year is not None and card["season"] >= trade_year and card["position"] != "HC":
            buckets.add("trade")
        card["buckets"] = sorted(buckets)
        card["undraftedFlag"] = norm(card["name"]) in undrafted_names
        draft_year = drafted_years.get(norm(card["name"]))
        if draft_year and 2000 <= draft_year <= 2009:
            card["buckets"] = sorted(set(card["buckets"]) | {"y2k"})

    apply_ratings(cards)

    for card in cards:
        if card.pop("undraftedFlag", False) and card["rating"] >= 74 and card["position"] != "HC":
            card["buckets"] = sorted(set(card["buckets"]) | {"undrafted"})

    peaks: dict[str, dict] = {}
    for card in cards:
        current = peaks.get(card["playerId"])
        if current is None or card["rating"] > current["rating"] or (
            card["rating"] == current["rating"] and card["season"] > current["season"]
        ):
            peaks[card["playerId"]] = card
    for card in cards:
        card["peakId"] = f"{peaks[card['playerId']]['season']}-{card['playerId']}"
        card["id"] = f"{card['season']}-{card['playerId']}"

    cards.sort(key=lambda card: (card["season"], card["slots"][0], -card["rating"], card["name"]))

    # Spot checks against the approved data pack. Fail the build if a locked
    # stat line drifted.
    by_id = {card["id"]: card for card in cards}

    def expect(card_id: str, **stats):
        card = by_id.get(card_id)
        if card is None:
            raise SystemExit(f"missing card {card_id}")
        for key, value in stats.items():
            if card["stats"].get(key) != value:
                raise SystemExit(f"{card_id} {key} is {card['stats'].get(key)} not {value}")

    expect("1989-michael-irvin", rec=26, recYds=378, games=6)
    expect("1989-herschel-walker", games=5, rushAtt=81, rushYds=246)
    expect("2000-troy-aikman", games=11, passYds=1632, passTd=7, passInt=14)
    expect("2001-ryan-leaf", games=4, passYds=494, passTd=1, passInt=3)
    expect("2003-quincy-carter", passYds=3302, passTd=17, passInt=21)
    expect("1971-roger-staubach", passYds=1882, passTd=15, passInt=4)
    expect("1966-don-meredith", passYds=2805, passTd=24, passInt=12)
    if "1967-craig-morton" in by_id:
        expect("1967-craig-morton", passYds=978, passTd=10, passInt=10)
    long_names = [card["name"] for card in cards if len(card["name"]) > 40]
    if long_names:
        raise SystemExit(f"bad names {long_names[:5]}")
    expect("1995-emmitt-smith", rushYds=1773, rushTd=25)
    expect("1995-michael-irvin", rec=111, recYds=1603, recTd=10)
    expect("2023-ceedee-lamb", rec=135, recYds=1749, recTd=12)

    def tier_of(card_id: str) -> str:
        return by_id[card_id]["tier"]

    for card_id in ("1989-michael-irvin", "2000-troy-aikman", "2001-ryan-leaf"):
        if tier_of(card_id) != "Whammy":
            raise SystemExit(f"{card_id} tier {tier_of(card_id)} rating {by_id[card_id]['rating']}")
    if tier_of("2003-quincy-carter") not in {"Whammy", "Role"}:
        raise SystemExit(f"carter tier {tier_of('2003-quincy-carter')}")
    for card_id in ("1995-emmitt-smith", "1995-michael-irvin", "2008-demarcus-ware", "2023-ceedee-lamb", "2023-micah-parsons"):
        if card_id not in by_id:
            raise SystemExit(f"missing {card_id}")
        if tier_of(card_id) != "Legend":
            raise SystemExit(f"{card_id} tier {tier_of(card_id)} rating {by_id[card_id]['rating']}")

    if len(cards) < 600:
        raise SystemExit(f"only {len(cards)} cards")
    seasons = {card["season"] for card in cards}
    missing = [year for year in range(SEASON_MIN, SEASON_MAX + 1) if year not in seasons]
    if missing:
        raise SystemExit(f"missing seasons {missing}")

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(cards, separators=(",", ":")), encoding="utf-8")
    print("wrote", OUT, "cards", len(cards), "bytes", OUT.stat().st_size)
    from collections import Counter

    print(Counter(card["slots"][0] for card in cards))
    print(Counter(card["tier"] for card in cards))
    print("buckets", Counter(bucket for card in cards for bucket in card["buckets"]))
    for sample in [
        "1989-michael-irvin",
        "2000-troy-aikman",
        "2001-ryan-leaf",
        "2003-quincy-carter",
        "1995-emmitt-smith",
        "1995-larry-allen",
        "2008-demarcus-ware",
        "1977-tony-dorsett",
        "2025-brian-schottenheimer",
        "1992-jimmy-johnson",
        "1989-jimmy-johnson",
    ]:
        card = by_id.get(sample)
        if card:
            print(sample, card["rating"], card["tier"], card["statLine"])
        else:
            print("NO", sample)


if __name__ == "__main__":
    main()
