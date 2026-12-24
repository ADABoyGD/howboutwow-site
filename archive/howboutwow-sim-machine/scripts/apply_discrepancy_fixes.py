#!/usr/bin/env python3
"""Apply label, sample-count, range, and runtime-data fixes from the discrepancy audit."""
from __future__ import annotations

import csv
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from discrepancy_lib import (
    BIG_BOARDS_TOTAL,
    R1_MOCKS_TOTAL,
    big_board_label,
    dump_json,
    load_json,
    projected_range_for,
    r1_mock_label,
    repo_path,
    rewrite_board_language,
    rewrite_mock_language,
)

SCOUTING_BATCHES = [
    "data/scouting_reports_23_60.json",
    "data/scouting_reports_61_120.json",
    "data/scouting_reports_121_180.json",
    "data/scouting_reports_181_240.json",
    "data/scouting_reports_241_300.json",
]


def attach_display_fields(row, grading_row):
    counted = int(row.get("mocks_counted") or 0)
    boards = int(row.get("big_boards_counted") or 0)
    row["r1_mock_avg"] = row.get("avg_mock")
    row["r1_mocks_total"] = R1_MOCKS_TOTAL
    row["big_boards_total"] = BIG_BOARDS_TOTAL
    row["r1_mock_avg_label"] = r1_mock_label(row.get("avg_mock"), counted)
    row["big_board_avg_label"] = big_board_label(row.get("avg_big_board"), boards)
    row["r1_mock_thin_sample"] = counted <= 2
    row["r1_mock_suppressed"] = counted <= 1
    row["big_board_thin_sample"] = boards <= 3
    if grading_row:
        row["expected_draft_slot"] = grading_row["expected_draft_slot"]
        row["realistic_range"] = grading_row["realistic_range_label"]
        row["realistic_range_low"] = grading_row["realistic_range_low"]
        row["realistic_range_high"] = grading_row["realistic_range_high"]
    return row


def rewrite_report_text(report):
    sr = report.get("scouting_report") or {}
    for key in ("stock_note", "note", "broadcast_hook", "scheme_fit", "production"):
        if key in sr and isinstance(sr[key], str):
            sr[key] = rewrite_board_language(
                rewrite_mock_language(sr[key], report.get("avg_mock"), report.get("mocks_counted")),
                report.get("avg_big_board"),
                report.get("big_boards_counted"),
            )
    report["scouting_report"] = sr
    return report


def update_consensus(grading_map):
    board = load_json("data/consensus_board_2027.json")
    md = board["metadata"]
    md["methodology"] = [
        line.replace(
            "Average big board and average mock are simple means over the sources where the prospect appears; appearance counts are stored.",
            "Big board avg and R1 mock avg are simple means over the sources where the prospect appears; appearance counts are stored with every average.",
        ).replace(
            "Average mock: mean pick across 19 December Round 1 mock drafts. Players not mocked in Round 1 show null in JSON and N/A in the CSV.",
            "R1 mock avg (JSON field avg_mock, CSV field r1_mock_avg): mean Round 1 pick across the 19 December Round 1 mocks where the player was actually mocked in Round 1. It is not overall average draft position. Players not mocked in Round 1 show null in JSON and N/A in the CSV. Display suppresses or grays the average when mocks_counted is 0 or 1, and flags a thin sample when mocks_counted is 2 or fewer.",
        ).replace(
            "Projected range: Top 5 or Top 10 when the adjusted mock average (missing Round 1 appearances count as pick 33) is 5.5 or less, or 10.5 or less. Otherwise Round 1 for consensus ranks 1 to 32 or players in 3 or more Round 1 mocks; Round 2 for ranks 33 to 64; Round 3 for 65 to 100; Rounds 4-5 for 101 to 170; Rounds 6-7 for 171 to 260; Late Day 3 / Priority FA for 261 to 300.",
            "Projected range follows expected_draft_slot: Top 5 or Top 10 when expected slot is in Round 1 and the adjusted R1 mock average (missing Round 1 appearances count as pick 33) is 5.5 or less, or 10.5 or less. Otherwise Round 1 for expected slots 1 to 32; Round 2 for 33 to 64; Round 3 for 65 to 100; Rounds 4-5 for 101 to 170; Rounds 6-7 for 171 to 260; Late Day 3 / Priority FA for 261 to 300. Mock appearance counts alone do not pull projected_range away from expected slot.",
        )
        for line in md["methodology"]
    ]
    md["r1_mocks_total"] = R1_MOCKS_TOTAL
    md["big_boards_total"] = BIG_BOARDS_TOTAL
    md["field_definitions"] = {
        "avg_big_board": "Mean rank across boards where the player appears. Always read with big_boards_counted / 23.",
        "avg_mock": "Conditional Round 1-only mean. Same value as r1_mock_avg. Always read with mocks_counted / 19. Not overall average draft position.",
        "adjusted_avg_mock": "Round 1 mock mean counting missing Round 1 appearances as pick 33. Used only as a calibration input, never as a user-facing average.",
        "expected_draft_slot": "Calibrated expected overall pick used for grading, CPU value, and availability.",
        "projected_range": "Draft band reconciled to expected_draft_slot, with Top 5 / Top 10 reserved for Round 1 expected slots.",
    }
    changed_ranges = []
    for p in board["prospects"]:
        g = grading_map[p["consensus_rank"]]
        new_range = projected_range_for(p, g["expected_draft_slot"])
        if new_range != p["projected_range"]:
            changed_ranges.append((p["consensus_rank"], p["name"], p["projected_range"], new_range, g["expected_draft_slot"]))
            p["projected_range"] = new_range
        attach_display_fields(p, g)
        if p.get("note"):
            p["note"] = rewrite_mock_language(p["note"], p.get("avg_mock"), p.get("mocks_counted"))
        if p.get("scouting_report"):
            rewrite_report_text(p)
    dump_json("data/consensus_board_2027.json", board)
    return board, changed_ranges


def write_consensus_csv(board):
    cols = [
        "consensus_rank",
        "pos_rank",
        "player",
        "pos",
        "school",
        "class",
        "draft_status",
        "draft_status_note",
        "height",
        "weight",
        "avg_big_board",
        "big_boards_counted",
        "big_boards_total",
        "consensus_score",
        "r1_mock_avg",
        "mocks_counted",
        "r1_mocks_total",
        "projected_range",
        "expected_draft_slot",
        "realistic_range",
        "previous_top60_rank",
        "has_scouting_report",
        "note",
    ]
    path = repo_path("data/consensus_board_2027.csv")
    with open(path, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=cols, lineterminator="\n")
        w.writeheader()
        for p in board["prospects"]:
            w.writerow({
                "consensus_rank": p["consensus_rank"],
                "pos_rank": p["position_rank"],
                "player": p["name"],
                "pos": p["position"],
                "school": p["school"],
                "class": p["class_year"],
                "draft_status": p["draft_status"],
                "draft_status_note": p.get("draft_status_note") or "",
                "height": p["height"],
                "weight": p["weight"],
                "avg_big_board": p["avg_big_board"],
                "big_boards_counted": p["big_boards_counted"],
                "big_boards_total": BIG_BOARDS_TOTAL,
                "consensus_score": p["consensus_score"],
                "r1_mock_avg": "N/A" if p["avg_mock"] is None else p["avg_mock"],
                "mocks_counted": p["mocks_counted"],
                "r1_mocks_total": R1_MOCKS_TOTAL,
                "projected_range": p["projected_range"],
                "expected_draft_slot": p["expected_draft_slot"],
                "realistic_range": p["realistic_range"],
                "previous_top60_rank": p.get("previous_top60_rank") or "",
                "has_scouting_report": "yes",
                "note": p.get("note") or "",
            })


def update_scouting_master(board_map, grading_map):
    master = load_json("data/scouting_reports_2027_300.json")
    extra = [
        "r1_mock_avg",
        "r1_mocks_total",
        "r1_mock_avg_label",
        "big_board_avg_label",
        "expected_draft_slot",
        "realistic_range",
    ]
    fields = list(master["schema"]["entry_fields"])
    for key in extra:
        if key not in fields:
            fields.append(key)
    master["schema"]["entry_fields"] = fields
    master["method"] = (
        master.get("method", "")
        + " R1 mock avg is the conditional Round 1-only mean and is always stored with mocks_counted / 19. Big board avg is always stored with big_boards_counted / 23."
    )
    for r in master["reports"]:
        b = board_map[r["consensus_rank"]]
        g = grading_map[r["consensus_rank"]]
        r["projected_range"] = b["projected_range"]
        r["avg_big_board"] = b["avg_big_board"]
        r["big_boards_counted"] = b["big_boards_counted"]
        r["avg_mock"] = b["avg_mock"]
        r["mocks_counted"] = b["mocks_counted"]
        r["draft_status"] = b["draft_status"]
        if b.get("draft_status_note"):
            r["draft_status_note"] = b["draft_status_note"]
        attach_display_fields(r, g)
        rewrite_report_text(r)
    dump_json("data/scouting_reports_2027_300.json", master)
    return master


def update_batches(board_map):
    for rel in SCOUTING_BATCHES:
        payload = load_json(rel)
        reports = payload["reports"] if isinstance(payload, dict) and "reports" in payload else payload
        for r in reports:
            b = board_map[r["consensus_rank"]]
            r["projected_range"] = b["projected_range"]
            r["avg_mock"] = b["avg_mock"]
            r["mocks_counted"] = b["mocks_counted"]
            r["avg_big_board"] = b["avg_big_board"]
            r["big_boards_counted"] = b["big_boards_counted"]
            rewrite_report_text(r)
        dump_json(rel, payload)


def update_grading_ranges(board_map):
    grading = load_json("data/grading_calibration_2027.json")
    for p in grading["prospects"]:
        p["projected_range"] = board_map[p["consensus_rank"]]["projected_range"]
        p["r1_mock_avg"] = p.get("avg_mock")
        p["r1_mocks_total"] = R1_MOCKS_TOTAL
        p["r1_mock_avg_label"] = r1_mock_label(p.get("avg_mock"), p.get("mocks_counted"))
    method = grading.get("methodology", {}).get("expected_draft_slot", [])
    grading["methodology"]["expected_draft_slot"] = [
        line.replace("average mock slot", "R1 mock avg slot").replace("average mock", "R1 mock avg")
        for line in method
    ]
    templates = grading.get("on_screen_templates", {})
    if "qb_lift" in templates:
        templates["qb_lift"] = (
            "{name} is No. {consensus_rank} on the consensus board but has R1 mock avg {avg_mock} "
            "across the Round 1 mocks where he was picked. Draft day QB demand pulls his expected slot to {expected_draft_slot}."
        )
    dump_json("data/grading_calibration_2027.json", grading, indent=1)

    slot_path = repo_path("data/expected_slot_calibration_2027.csv")
    with open(slot_path, encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
        fieldnames = list(rows[0].keys())
    if "avg_mock" in fieldnames:
        fieldnames = ["r1_mock_avg" if c == "avg_mock" else c for c in fieldnames]
    if "r1_mocks_total" not in fieldnames:
        fieldnames.insert(fieldnames.index("mocks_counted") + 1, "r1_mocks_total")
    with open(slot_path, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fieldnames, lineterminator="\n")
        w.writeheader()
        gmap = {p["consensus_rank"]: p for p in grading["prospects"]}
        for row in rows:
            if "avg_mock" in row:
                row["r1_mock_avg"] = row.pop("avg_mock")
            g = gmap[int(row["consensus_rank"])]
            row["expected_draft_slot"] = g["expected_draft_slot"]
            row["realistic_range_low"] = g["realistic_range_low"]
            row["realistic_range_high"] = g["realistic_range_high"]
            row["realistic_range_label"] = g["realistic_range_label"]
            row["r1_mocks_total"] = R1_MOCKS_TOTAL
            w.writerow(row)


def sim_sr(report):
    sr = report.get("scouting_report") or {}
    out = {}
    for key in ("broadcast_hook", "production", "strengths", "weaknesses", "scheme_fit", "stock_note"):
        if sr.get(key):
            out[key] = sr[key]
    if report.get("media_links"):
        out["media_links"] = [
            {"type": m.get("type"), "label": m.get("label"), "url": m.get("url")}
            for m in report["media_links"]
        ]
    return out


def rebuild_simulator(board, master):
    sim = load_json("simulator/data.json")
    smap = {r["consensus_rank"]: r for r in master["reports"]}
    new_prospects = []
    for p in board["prospects"]:
        r = smap[p["consensus_rank"]]
        new_prospects.append({
            "consensus_rank": p["consensus_rank"],
            "position_rank": p["position_rank"],
            "name": p["name"],
            "position": p["position"],
            "school": p["school"],
            "class_year": p["class_year"],
            "draft_status": p["draft_status"],
            "draft_status_note": r.get("draft_status_note") or p.get("draft_status_note") or "",
            "height": p["height"],
            "weight": p["weight"],
            "avg_big_board": p["avg_big_board"],
            "big_boards_counted": p["big_boards_counted"],
            "big_boards_total": BIG_BOARDS_TOTAL,
            "avg_mock": p["avg_mock"],
            "r1_mock_avg": p["avg_mock"],
            "mocks_counted": p["mocks_counted"],
            "r1_mocks_total": R1_MOCKS_TOTAL,
            "r1_mock_avg_label": p["r1_mock_avg_label"],
            "projected_range": p["projected_range"],
            "expected_draft_slot": p["expected_draft_slot"],
            "realistic_range": p["realistic_range"],
            "note": p.get("note") or "",
            "sr": sim_sr(r),
        })
    sim["prospects"] = new_prospects
    sim["updated"] = "Dec 19, 2026"
    path = repo_path("simulator/data.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(sim, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    return os.path.getsize(path)


def table_mock_cell(report):
    counted = int(report.get("mocks_counted") or 0)
    if counted <= 1:
        return r1_mock_label(report.get("avg_mock"), counted)
    return f"{report['avg_mock']} ({counted}/{R1_MOCKS_TOTAL})" + (" thin" if counted <= 2 else "")


def table_board_cell(report):
    counted = int(report.get("big_boards_counted") or 0)
    flag = " thin" if counted <= 3 else ""
    return f"{report['avg_big_board']} ({counted}/{BIG_BOARDS_TOTAL}{flag})"


def entry_md(r, level="##"):
    sr = r["scouting_report"]
    L = [f"{level} No. {r['consensus_rank']}: {r['name']}, {r['position']}, {r['school']}", ""]
    prof = f"**Profile:** {r['height']}, {r['weight']} lbs | {r['class_year']} | {r['position_rank']} | Status: {r['draft_status']}"
    if r.get("draft_status_note") and not str(r["draft_status_note"]).startswith(str(r["draft_status"]).rstrip(".")):
        prof += f" | {r['draft_status_note']}"
    L += [prof, ""]
    L += [f"**Broadcast hook:** {sr['broadcast_hook']}", ""]
    L += [f"**Production:** {sr['production']}", ""]
    L += ["**Strengths**"] + [f"- {s}" for s in sr["strengths"]] + [""]
    L += ["**Weaknesses**"] + [f"- {s}" for s in sr["weaknesses"]] + [""]
    L += [f"**Scheme fit / projection:** {sr['scheme_fit']}", ""]
    L += [
        f"**Draft range:** {r['projected_range']} | {r['big_board_avg_label']} | {r['r1_mock_avg_label']} | expected slot {r['expected_draft_slot']} | realistic range {r['realistic_range']}",
        "",
    ]
    L += [f"**Stock note:** {sr['stock_note']}", ""]
    if sr.get("note") and sr["note"] not in sr["stock_note"]:
        L += [f"**Note:** {sr['note']}", ""]
    if sr.get("scouting_depth") and r["consensus_rank"] > 180:
        L += [f"**Scouting depth:** {sr['scouting_depth']}", ""]
    L += ["**Links**"] + [f"- {m['type'].capitalize()}: [{m['label']}]({m['url']})" for m in r["media_links"]] + [""]
    return "\n".join(L)


def write_reports(master):
    reports = master["reports"]
    top_head = [
        "# Draftcaster. The Ultimate NFL Draft Simulator.",
        "",
        "## 2027 NFL Draft: Radio-Ready Scouting Reports, Top 60",
        "",
        "Draftcaster Consensus Big Board (Top 300), a How Bout Wow product hosted on howboutwow.com. Updated Saturday, Dec 19, 2026. Averages from 23 big boards and 19 Round 1 mocks. Ranks reflect the 300-player edition, which uses a depth-adjusted consensus score. R1 mock avg is the conditional Round 1-only mean and is shown with mocks counted / 19. Big board avg is shown with boards counted / 23.",
        "",
        "All 60 Top 60 prospects are listed below in consensus order, including No. 20 Boubacar Traore and No. 21 Trey'Dez Green, whose full reports were newly researched and added in the Dec 19 merge. Every prospect carries a broadcast hook, production, strengths, weaknesses, a league-neutral scheme fit, draft range and live-checked player card links. The full 300-player set is in reports/scouting_reports_2027_300.md and data/scouting_reports_2027_300.json.",
        "",
        "",
        "| Rank | Pos Rank | Player | Pos | School | Big board avg | R1 mock avg | Range | Expected slot |",
        "|---|---|---|---|---|---|---|---|---|",
    ]
    for r in reports[:60]:
        top_head.append(
            f"| {r['consensus_rank']} | {r['position_rank']} | {r['name']} | {r['position']} | {r['school']} | {table_board_cell(r)} | {table_mock_cell(r)} | {r['projected_range']} | {r['expected_draft_slot']} |"
        )
    top_head.append("")
    top = "\n".join(top_head) + "\n" + "\n".join(entry_md(r) for r in reports[:60])
    with open(repo_path("reports/top_prospects_2027.md"), "w", encoding="utf-8") as f:
        f.write(top.rstrip() + "\n")

    full = [
        "# Draftcaster. The Ultimate NFL Draft Simulator.",
        "",
        "## 2027 NFL Draft Scouting Reports: Consensus Ranks 1-300",
        "",
        "Draftcaster Consensus Big Board, a How Bout Wow product hosted on howboutwow.com. Updated Saturday, Dec 19, 2026. 300 prospects in consensus order. Averages from 23 big boards and 19 Round 1 mocks. R1 mock avg counts Round 1 mock appearances only and is shown with mocks counted / 19; suppressed means the player was mocked in 0 or 1 of 19 Round 1 mocks. Big board avg is shown with boards counted / 23. Scheme fits are written in league-neutral terms. Structured data: data/scouting_reports_2027_300.json.",
        "",
        "| Rank | Pos Rank | Player | Pos | School | Status | Big board avg | R1 mock avg | Range | Expected slot |",
        "|---|---|---|---|---|---|---|---|---|---|",
    ]
    for r in reports:
        full.append(
            f"| {r['consensus_rank']} | {r['position_rank']} | {r['name']} | {r['position']} | {r['school']} | {r['draft_status']} | {table_board_cell(r)} | {table_mock_cell(r)} | {r['projected_range']} | {r['expected_draft_slot']} |"
        )
    full.append("")
    body = "\n".join(full) + "\n"
    sections = [(1, 60, "Ranks 1-60"), (61, 120, "Ranks 61-120"), (121, 180, "Ranks 121-180"), (181, 240, "Ranks 181-240"), (241, 300, "Ranks 241-300")]
    for a, b, t in sections:
        body += f"\n# {t}\n\n" + "\n".join(entry_md(r) for r in reports[a - 1 : b])
    with open(repo_path("reports/scouting_reports_2027_300.md"), "w", encoding="utf-8") as f:
        f.write(body.rstrip() + "\n")


def main():
    grading = load_json("data/grading_calibration_2027.json")
    grading_map = {p["consensus_rank"]: p for p in grading["prospects"]}
    board, changed = update_consensus(grading_map)
    board_map = {p["consensus_rank"]: p for p in board["prospects"]}
    write_consensus_csv(board)
    master = update_scouting_master(board_map, grading_map)
    update_batches(board_map)
    update_grading_ranges(board_map)
    size = rebuild_simulator(board, master)
    write_reports(master)
    print("range changes", len(changed))
    for row in changed:
        print(" ", row)
    print("simulator/data.json bytes", size)


if __name__ == "__main__":
    main()
