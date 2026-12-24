#!/usr/bin/env python3
"""Shared helpers for the confusing-discrepancies audit and label cleanup."""
from __future__ import annotations

import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R1_MOCKS_TOTAL = 19
BIG_BOARDS_TOTAL = 23
THIN_MOCKS = 2
SUPPRESS_MOCKS = 1
THIN_BOARDS = 3

RANGE_BOUNDS = {
    "Top 5": (1, 5),
    "Top 10": (1, 10),
    "Round 1": (1, 32),
    "Round 2": (33, 64),
    "Round 3": (65, 100),
    "Rounds 4-5": (101, 170),
    "Rounds 6-7": (171, 260),
    "Late Day 3 / Priority FA": (261, 300),
}

BARE_LABEL_RE = re.compile(
    r'(?<!R1 )(?<!r1_)(?<!Round 1 )(?<!1-)\b(?:mock avg|Mock Avg|Avg Mock|Avg mock|average mock|Average mock|mock average|Mock average)\b'
)
ADP_RE = re.compile(r"\bADP\b")
EMDASH_RE = re.compile("\u2014")


def repo_path(*parts):
    return os.path.join(ROOT, *parts)


def load_json(rel):
    with open(repo_path(rel), encoding="utf-8") as f:
        return json.load(f)


def dump_json(rel, obj, indent=2):
    path = repo_path(rel)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, indent=indent, ensure_ascii=False)
        f.write("\n")


def slot_band(slot):
    s = float(slot)
    if s <= 32:
        return "Round 1"
    if s <= 64:
        return "Round 2"
    if s <= 100:
        return "Round 3"
    if s <= 170:
        return "Rounds 4-5"
    if s <= 260:
        return "Rounds 6-7"
    return "Late Day 3 / Priority FA"


def range_round(projected_range):
    if projected_range in ("Top 5", "Top 10", "Round 1"):
        return "Round 1"
    return projected_range


def projected_range_for(prospect, expected_slot):
    band = slot_band(expected_slot)
    if band == "Round 1":
        adj = prospect.get("adjusted_avg_mock")
        if adj is not None and adj <= 5.5:
            return "Top 5"
        if adj is not None and adj <= 10.5:
            return "Top 10"
        return "Round 1"
    return band


def r1_mock_label(avg_mock, mocks_counted, suppress_thin=True):
    counted = int(mocks_counted or 0)
    if counted <= 0 or avg_mock is None:
        return f"no R1 mock avg (0/{R1_MOCKS_TOTAL} mocks)"
    if suppress_thin and counted <= SUPPRESS_MOCKS:
        return f"R1 mock avg suppressed ({counted}/{R1_MOCKS_TOTAL} mocks, thin sample)"
    label = f"R1 mock avg {avg_mock} ({counted}/{R1_MOCKS_TOTAL} mocks"
    if counted <= THIN_MOCKS:
        label += ", thin sample"
    return label + ")"


def big_board_label(avg_big_board, big_boards_counted):
    counted = int(big_boards_counted or 0)
    label = f"big board avg {avg_big_board} ({counted}/{BIG_BOARDS_TOTAL} boards"
    if counted <= THIN_BOARDS:
        label += ", thin sample"
    return label + ")"


def ranges_overlap(projected_range, low, high):
    bounds = RANGE_BOUNDS.get(projected_range)
    if not bounds:
        return True
    lo, hi = bounds
    return not (high < lo or low > hi)


def rewrite_mock_language(text, avg_mock=None, mocks_counted=None):
    if not text:
        return text
    counted = 0 if mocks_counted is None else int(mocks_counted)
    label = r1_mock_label(avg_mock, counted)
    text = text.replace("no Round 1 mock average", f"no R1 mock avg (0/{R1_MOCKS_TOTAL} mocks)")
    text = text.replace("higher than his mock average", "higher than his R1 mock avg")
    text = text.replace("Highest average mock slot", "Highest R1 mock avg slot")
    text = text.replace("average mock slot", "R1 mock avg slot")
    if avg_mock is None or counted <= 0:
        text = re.sub(r"average mock N/A", label, text)
        text = re.sub(r"Avg mock: N/A", f"R1 mock avg: {label}", text)
    else:
        text = re.sub(
            rf"average mock {re.escape(str(avg_mock))}(?: \(\d+ mocks\))?",
            label,
            text,
        )
        text = re.sub(
            rf"Avg mock: {re.escape(str(avg_mock))}(?: \(\d+ mocks\))?",
            label,
            text,
        )
    text = text.replace("average mock", "R1 mock avg")
    text = text.replace("Avg mock", "R1 mock avg")
    text = text.replace("Avg Mock", "R1 mock avg")
    text = text.replace("mock average", "R1 mock avg")
    return text


def rewrite_board_language(text, avg_big_board=None, big_boards_counted=None):
    if not text:
        return text
    if avg_big_board is not None and big_boards_counted is not None:
        old = f"average big board {avg_big_board} ({big_boards_counted} boards)"
        text = text.replace(old, big_board_label(avg_big_board, big_boards_counted))
        old2 = f"average big board {avg_big_board}"
        if old2 in text and f"{big_boards_counted}/" not in text:
            text = text.replace(old2, big_board_label(avg_big_board, big_boards_counted))
        text = text.replace(
            f"Avg big board: {avg_big_board} ({big_boards_counted} boards)",
            big_board_label(avg_big_board, big_boards_counted),
        )
    text = text.replace("Avg big board:", "Big board avg:")
    text = text.replace("average big board", "big board avg")
    return text
