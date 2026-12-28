#!/usr/bin/env python3
"""Compare a site's evaluate-site checks.json against the winning design run's.
Usage: drift-compare.py <baseline checks.json> <site checks.json>
Exit 0: no screen regressed. Exit 1: regressions, one per line. Exit 2: invalid input (unreadable or incomplete)."""
import json, sys

BOOL_GOOD = ("data_scene_ok", "rtl_ok", "twin_link", "theme_changes")


def load(p):
    try:
        d = json.load(open(p))
    except (OSError, ValueError) as e:
        print(f"invalid: cannot read {p}: {e}"); sys.exit(2)
    if not d.get("complete") or not isinstance(d.get("screens"), dict):
        print(f"invalid: {p} is incomplete"); sys.exit(2)
    return d


def regressions(base, site):
    out = []
    if site.get("built", 0) < base.get("built", 0):
        out.append(f"built: {base['built']} -> {site.get('built', 0)}")
    for key, b in base["screens"].items():
        s = site["screens"].get(key)
        if s is None:
            out.append(f"{key}: missing from site"); continue
        if b.get("status") == 200 and s.get("status") != 200:
            out.append(f"{key}: status 200 -> {s.get('status')}")
            continue
        for f in ("console_errors", "axe_serious_critical"):
            if s.get(f, 0) > b.get(f, 0):
                out.append(f"{key}: {f} {b.get(f, 0)} -> {s.get(f)}")
        for f in BOOL_GOOD:
            if b.get(f) is True and s.get(f) is not True:
                out.append(f"{key}: {f} true -> {s.get(f)}")
        if b.get("overflow_375") is False and s.get("overflow_375") is not False:
            out.append(f"{key}: overflow_375 false -> {s.get('overflow_375')}")
    return out


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print(__doc__); sys.exit(2)
    regs = regressions(load(sys.argv[1]), load(sys.argv[2]))
    for r in regs:
        print(r)
    print(f"drift: {len(regs)} regression(s)")
    sys.exit(1 if regs else 0)
