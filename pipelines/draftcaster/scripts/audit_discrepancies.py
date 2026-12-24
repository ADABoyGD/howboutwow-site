#!/usr/bin/env python3
"""Audit confusing board, mock, range, and grading discrepancies across the 300-player set."""
from __future__ import annotations

import csv
import json
import os
import sys
from collections import Counter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from discrepancy_lib import (
    ADP_RE,
    BARE_LABEL_RE,
    BIG_BOARDS_TOTAL,
    EMDASH_RE,
    R1_MOCKS_TOTAL,
    ROOT,
    THIN_BOARDS,
    THIN_MOCKS,
    load_json,
    range_round,
    ranges_overlap,
    repo_path,
    slot_band,
)

SCAN_DIRS = ["simulator", "reports", "data", "scripts"]
SCAN_FILES = ["README.md"]
USER_FACING = ["simulator", "reports", "README.md"]


def walk_files(targets):
    files = []
    for target in targets:
        path = repo_path(target) if not os.path.isabs(target) else target
        if os.path.isfile(path):
            files.append(path)
            continue
        for dp, dn, fn in os.walk(path):
            dn[:] = [d for d in dn if d not in (".git", "__pycache__")]
            for name in fn:
                files.append(os.path.join(dp, name))
    return files


def read_text(path):
    try:
        with open(path, encoding="utf-8") as f:
            return f.read()
    except (UnicodeDecodeError, OSError):
        return None


def scan_labels(targets, pattern):
    hits = []
    for path in walk_files(targets):
        text = read_text(path)
        if text is None:
            continue
        for i, line in enumerate(text.splitlines(), 1):
            if pattern.search(line):
                hits.append((os.path.relpath(path, ROOT), i, line.strip()[:180]))
    return hits


def scan_emdash(targets):
    hits = []
    for path in walk_files(targets):
        text = read_text(path)
        if text is None:
            continue
        if EMDASH_RE.search(text) or "\\u2014" in text:
            hits.append(os.path.relpath(path, ROOT))
    return hits


def csv_rows(rel):
    with open(repo_path(rel), encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def main():
    board = load_json("data/consensus_board_2027.json")
    prospects = board["prospects"]
    grading = load_json("data/grading_calibration_2027.json")
    gmap = {p["consensus_rank"]: p for p in grading["prospects"]}
    scouting = load_json("data/scouting_reports_2027_300.json")
    smap = {p["consensus_rank"]: p for p in scouting["reports"]}
    sim = load_json("simulator/data.json")
    sim_map = {p["consensus_rank"]: p for p in sim["prospects"]}
    csv_board = csv_rows("data/consensus_board_2027.csv")
    csv_slot = csv_rows("data/expected_slot_calibration_2027.csv")

    mock_counts = Counter(p["mocks_counted"] for p in prospects)
    board_counts = Counter(p["big_boards_counted"] for p in prospects)
    zero_mock = [p for p in prospects if p["mocks_counted"] == 0]
    one_mock = [p for p in prospects if p["mocks_counted"] == 1]
    two_mock = [p for p in prospects if p["mocks_counted"] == 2]
    thin_boards = [p for p in prospects if p["big_boards_counted"] <= THIN_BOARDS]
    one_board = [p for p in prospects if p["big_boards_counted"] == 1]

    range_vs_slot = []
    range_vs_realistic = []
    mock_pulled_range = []
    for p in prospects:
        g = gmap[p["consensus_rank"]]
        expected = g["expected_draft_slot"]
        slot_r = slot_band(expected)
        range_r = range_round(p["projected_range"])
        if range_r != slot_r:
            range_vs_slot.append((p, g, slot_r, range_r))
        if not ranges_overlap(p["projected_range"], g["realistic_range_low"], g["realistic_range_high"]):
            range_vs_realistic.append((p, g))
        rank_band = slot_band(p["consensus_rank"])
        if range_r != rank_band and p["mocks_counted"] >= 1:
            mock_pulled_range.append((p, g, rank_band, range_r, slot_r))

    sim_missing = []
    required_sim = [
        "mocks_counted",
        "big_boards_counted",
        "expected_draft_slot",
        "realistic_range",
        "draft_status",
        "draft_status_note",
    ]
    for p in prospects:
        s = sim_map[p["consensus_rank"]]
        missing = [k for k in required_sim if k not in s]
        if missing:
            sim_missing.append((p["consensus_rank"], p["name"], missing))

    count_gaps = []
    for p in prospects:
        s = smap[p["consensus_rank"]]
        if s.get("mocks_counted") != p["mocks_counted"] or s.get("big_boards_counted") != p["big_boards_counted"]:
            count_gaps.append(("scouting", p["consensus_rank"], p["name"]))
        if s.get("avg_mock") != p["avg_mock"] or s.get("projected_range") != p["projected_range"]:
            count_gaps.append(("scouting-values", p["consensus_rank"], p["name"]))
        sim_p = sim_map[p["consensus_rank"]]
        if sim_p.get("avg_mock") != p["avg_mock"] or sim_p.get("projected_range") != p["projected_range"]:
            count_gaps.append(("simulator", p["consensus_rank"], p["name"]))

    csv_header = list(csv_board[0].keys()) if csv_board else []
    slot_header = list(csv_slot[0].keys()) if csv_slot else []

    html = read_text(repo_path("simulator/index.html")) or ""
    grading_uses_avg_mock = []
    for needle in ("avg_mock", "adjusted_avg_mock"):
        if needle in html and "expected_draft_slot" not in html:
            grading_uses_avg_mock.append(needle)
    html_grade_avg = "avg_mock" in html and (
        "value=pick.o-player.avg_mock" in html.replace(" ", "")
        or "player.avg_mock" in html and "rankScore" in html
    )

    py_hits = []
    for path in walk_files(["scripts"]):
        if not path.endswith(".py"):
            continue
        text = read_text(path) or ""
        rel = os.path.relpath(path, ROOT)
        if rel.endswith("audit_discrepancies.py") or rel.endswith("discrepancy_lib.py") or rel.endswith("apply_discrepancy_fixes.py"):
            continue
        for i, line in enumerate(text.splitlines(), 1):
            if "avg_mock" in line or "adjusted_avg_mock" in line:
                py_hits.append((rel, i, line.strip()[:180]))

    bare_user = scan_labels(USER_FACING, BARE_LABEL_RE)
    bare_all = scan_labels(SCAN_DIRS + SCAN_FILES, BARE_LABEL_RE)
    adp_hits = scan_labels(SCAN_DIRS + SCAN_FILES, ADP_RE)
    emdash_hits = scan_emdash(["README.md", "data", "reports", "simulator"])

    print("=== COUNTS ===")
    print(f"prospects {len(prospects)}")
    print(f"big_boards_total {board['metadata'].get('big_boards_averaged')} expected {BIG_BOARDS_TOTAL}")
    print(f"r1_mocks_total {board['metadata'].get('mock_drafts_averaged')} expected {R1_MOCKS_TOTAL}")
    print(f"0-mock {len(zero_mock)}")
    print(f"1-mock {len(one_mock)}")
    print(f"2-mock {len(two_mock)}")
    print(f"mocks_counted <= 2 {sum(1 for p in prospects if p['mocks_counted'] <= THIN_MOCKS)}")
    print(f"big_boards_counted <= 3 {len(thin_boards)}")
    print(f"big_boards_counted == 1 {len(one_board)}")
    print(f"mocks_counted distribution {dict(sorted(mock_counts.items()))}")
    print(f"big_boards_counted distribution {dict(sorted(board_counts.items()))}")

    print("\n=== 1-MOCK PROSPECTS ===")
    for p in one_mock:
        g = gmap[p["consensus_rank"]]
        print(
            f"#{p['consensus_rank']} {p['name']} R1 mock avg {p['avg_mock']} "
            f"({p['mocks_counted']}/{R1_MOCKS_TOTAL}) range={p['projected_range']} "
            f"expected={g['expected_draft_slot']} realistic={g['realistic_range_label']} "
            f"big board avg {p['avg_big_board']} ({p['big_boards_counted']}/{BIG_BOARDS_TOTAL})"
        )

    print("\n=== 2-MOCK PROSPECTS ===")
    for p in two_mock:
        g = gmap[p["consensus_rank"]]
        print(
            f"#{p['consensus_rank']} {p['name']} R1 mock avg {p['avg_mock']} "
            f"({p['mocks_counted']}/{R1_MOCKS_TOTAL}) range={p['projected_range']} "
            f"expected={g['expected_draft_slot']} realistic={g['realistic_range_label']}"
        )

    print("\n=== RANGE VS EXPECTED SLOT ROUND ===")
    print(f"count {len(range_vs_slot)}")
    for p, g, slot_r, range_r in range_vs_slot:
        print(
            f"#{p['consensus_rank']} {p['name']} range={p['projected_range']} ({range_r}) "
            f"expected={g['expected_draft_slot']} ({slot_r}) realistic={g['realistic_range_label']} "
            f"mocks={p['mocks_counted']}"
        )

    print("\n=== RANGE ENTIRELY OUTSIDE REALISTIC RANGE ===")
    print(f"count {len(range_vs_realistic)}")
    for p, g in range_vs_realistic:
        print(
            f"#{p['consensus_rank']} {p['name']} range={p['projected_range']} "
            f"realistic={g['realistic_range_label']} expected={g['expected_draft_slot']}"
        )

    print("\n=== RANGE PULLED AWAY FROM CONSENSUS RANK BAND BY MOCKS ===")
    print(f"count {len(mock_pulled_range)}")
    for p, g, rank_band, range_r, slot_r in mock_pulled_range:
        print(
            f"#{p['consensus_rank']} {p['name']} rank_band={rank_band} range={p['projected_range']} "
            f"expected_band={slot_r} mocks={p['mocks_counted']} expected={g['expected_draft_slot']}"
        )

    print("\n=== SIMULATOR FIELD GAPS ===")
    print(f"prospects missing required runtime fields {len(sim_missing)}")
    if sim_missing:
        print(" sample", sim_missing[0])

    print("\n=== CROSS-FILE COUNT/VALUE GAPS ===")
    print(f"count {len(count_gaps)}")
    for row in count_gaps[:20]:
        print(" ", row)

    print("\n=== CSV HEADERS ===")
    print("consensus", csv_header)
    print("expected_slot", slot_header)

    print("\n=== BARE USER-FACING LABELS ===")
    print(f"count {len(bare_user)}")
    for hit in bare_user[:40]:
        print(f" {hit[0]}:{hit[1]} {hit[2]}")

    print("\n=== BARE LABELS REPO-WIDE ===")
    print(f"count {len(bare_all)}")
    for hit in bare_all[:40]:
        print(f" {hit[0]}:{hit[1]} {hit[2]}")

    print("\n=== ADP HITS ===")
    print(f"count {len(adp_hits)}")
    for hit in adp_hits:
        print(f" {hit[0]}:{hit[1]} {hit[2]}")

    print("\n=== SCRIPT avg_mock / adjusted_avg_mock LINES ===")
    print(f"count {len(py_hits)}")
    for hit in py_hits:
        print(f" {hit[0]}:{hit[1]} {hit[2]}")

    print("\n=== HTML avg_mock CHECK ===")
    print("avg_mock present in index.html", "avg_mock" in html)
    print("expected_draft_slot present in index.html", "expected_draft_slot" in html)
    print("grade uses avg_mock", html_grade_avg)
    print("cpuPick uses consensus_rank", "p.consensus_rank-pick.o" in html.replace(" ", "") or "p.consensus_rank - pick.o" in html)

    print("\n=== EMDASH ===")
    print(f"count {len(emdash_hits)} {emdash_hits}")

    print("\n=== OMOSIGHO ===")
    o = next(p for p in prospects if p["name"] == "Samuel Omosigho")
    g = gmap[o["consensus_rank"]]
    s = sim_map[o["consensus_rank"]]
    print("consensus", {k: o.get(k) for k in ("consensus_rank", "avg_mock", "mocks_counted", "avg_big_board", "big_boards_counted", "projected_range", "adjusted_avg_mock")})
    print("grading", {k: g.get(k) for k in ("expected_draft_slot", "realistic_range_label", "avg_mock", "mocks_counted")})
    print("simulator", {k: s.get(k) for k in ("avg_mock", "mocks_counted", "big_boards_counted", "expected_draft_slot", "realistic_range", "projected_range")})

    failures = []
    if len(prospects) != 300:
        failures.append("prospect count")
    if sim_missing:
        failures.append("simulator missing sample/expected fields")
    if range_vs_realistic:
        failures.append("projected_range entirely outside realistic_range")
    if bare_user:
        failures.append("bare mock-average labels in user-facing files")
    if emdash_hits:
        failures.append("em-dashes present")
    if count_gaps:
        failures.append("cross-file value gaps")
    if "r1_mock_avg" not in csv_header and "avg_mock" in csv_header:
        failures.append("CSV still uses avg_mock header")
    if html_grade_avg:
        failures.append("simulator grading still keyed off avg_mock")

    print("\n=== SUMMARY ===")
    if failures:
        print("FAIL", failures)
        return 1
    print("PASS remaining clear discrepancies: none")
    print(f"intentional range-vs-slot leftovers {len(range_vs_slot)}")
    print(f"intentional rank-band leftovers {len(mock_pulled_range)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
