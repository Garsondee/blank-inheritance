"""Check every Japanese word the opening uses against JMdict (EDRDG, CC BY-SA 4.0).

A word passes only if JMdict has an entry whose kanji headword (keb) is exactly the word, whose readings (reb)
include the expected reading, and whose English glosses contain the expected meaning. The report lists, for each
word, the entry's sequence number, readings and first glosses, so a human can see the evidence.

Run:  python tools/opening-v2/kanji_check.py [--dict third-party/jmdict/JMdict_e.gz] [--out report.json]
Exit 1 if any word fails.
"""
import argparse, gzip, json, os, sys
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))


def load_entries(path, wanted):
    """Stream JMdict and keep only entries whose kanji headwords include a wanted word."""
    opener = gzip.open if path.endswith(".gz") else open
    found = {w: [] for w in wanted}
    with opener(path, "rb") as f:
        for _, el in ET.iterparse(f, events=("end",)):
            if el.tag != "entry":
                continue
            kebs = [k.text for k in el.iter("keb")]
            hit = [w for w in kebs if w in found]
            if hit:
                entry = {
                    "seq": el.findtext("ent_seq"),
                    "kanji": kebs,
                    "readings": [r.text for r in el.iter("reb")],
                    "glosses": [g.text for g in el.iter("gloss") if g.text],
                }
                for w in hit:
                    found[w].append(entry)
            el.clear()
    return found


def check(words, found):
    rows = []
    for w in words:
        k, reading, means = w["kanji"], w["reading"], w["means"].lower()
        ok, evidence = False, None
        for e in found.get(k, []):
            if reading in e["readings"] and any(means in g.lower() for g in e["glosses"]):
                ok, evidence = True, e
                break
        if evidence is None and found.get(k):
            evidence = found[k][0]
        rows.append({"kanji": k, "reading": reading, "means": w["means"], "use": w.get("use"), "ok": ok,
                     "seq": evidence and evidence["seq"], "readings": evidence and evidence["readings"],
                     "glosses": evidence and evidence["glosses"][:6]})
    return rows


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--dict", default=os.path.join(ROOT, "third-party", "jmdict", "JMdict_e.gz"))
    ap.add_argument("--words", default=os.path.join(HERE, "kanji.json"))
    ap.add_argument("--out")
    a = ap.parse_args(argv)
    words = json.load(open(a.words, encoding="utf-8"))["words"]
    rows = check(words, load_entries(a.dict, {w["kanji"] for w in words}))
    out = sys.stdout
    try:
        out.reconfigure(encoding="utf-8")
    except Exception:
        pass
    for r in rows:
        mark = "PASS" if r["ok"] else "FAIL"
        out.write(f"{mark} {r['kanji']} ({r['reading']}) JMdict {r['seq']}: {'; '.join(r['glosses'] or [])}\n")
    if a.out:
        json.dump(rows, open(a.out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return 0 if all(r["ok"] for r in rows) else 1


if __name__ == "__main__":
    sys.exit(main())
