"""Build validated browser, CSV and JSON snapshots from field-reviewed source observations."""
import csv
import json
import re
from contextlib import closing
from sqlite3 import connect
from pathlib import Path
from urllib.parse import urlsplit
from observations import DATE, ENTITIES, FUNDS, SOURCES

ROOT = Path(__file__).resolve().parents[1]

def canonical(name):
    return re.sub(r"[^a-z0-9]", "", name.lower())

def validate():
    if len({f["id"] for f in FUNDS}) != len(FUNDS) or len({canonical(f["fields"]["name"]) for f in FUNDS}) != len(FUNDS):
        raise ValueError("Duplicate scheme identity")
    if len({row["url"] for row in SOURCES.values()}) != len(SOURCES):
        raise ValueError("Duplicate sources")
    for key, record in SOURCES.items():
        url = urlsplit(record["url"])
        if url.scheme != "https" or not url.hostname or url.username or url.password:
            raise ValueError(f"Invalid evidence URL for {key}")
    for fund in FUNDS:
        f = fund["fields"]
        if fund["fme"] not in ENTITIES or (f["minimum"] is not None and (f["minimum"] < 0 or not f["currency"])):
            raise ValueError(f"Invalid scheme reference or ticket: {fund['id']}")
        for key, value in f.items():
            if key == "detailed" or value is None:
                continue
            evidence = fund["evidence"].get(key)
            if not evidence or evidence[0] not in SOURCES or not evidence[1]:
                raise ValueError(f"{fund['id']} missing evidence for {key}")
        for conflict in fund["conflicts"]:
            if len(set(conflict["sources"])) < 2 or any(key not in SOURCES for key in conflict["sources"]):
                raise ValueError("Conflict needs at least two valid sources")
    for entity in ENTITIES.values():
        if entity["source"] not in SOURCES:
            raise ValueError("Unknown source on entity")
        if entity["lat"] is not None and (not -90 <= entity["lat"] <= 90 or not -180 <= entity["lon"] <= 180 or entity["coordinate_source"] not in SOURCES):
            raise ValueError("Unverifiable coordinates")

def build():
    validate()
    out = ROOT / "app" / "data"
    out.mkdir(parents=True, exist_ok=True)
    snapshot = dict(as_of=DATE, entities=ENTITIES, funds=FUNDS, sources=SOURCES, market=dict(
        date="2026-09-30", entities=246, schemes=425, source="bulletin"),
        regulatory=[
            ["LRS limit and headroom","Resident individuals have a USD 250,000 aggregate limit per financial year (April–March) under the standard LRS route. Earlier eligible remittances use that headroom.","rbi","LRS master direction, section A"],
            ["IFSC remittance and FEMA","RBI permits resident individuals to remit for permitted LRS purposes to an IFSC through authorised persons. Confirm purpose, source of funds and onboarding with the authorised dealer.","rbi-ifsc","Circular of 10 July 2024"],
            ["TCS for investment remittances","Investment remittances are generally subject to 20% TCS on the annual aggregate above INR 10 lakh under LRS. The collection can be credited against tax liability. Ask the remitting bank to calculate the cash requirement.","tcs","Section 394 explanatory table; see also HDFC retail FAQ Q10–11"],
            ["Registration and retail eligibility","IFSCA regulates fund management entities and schemes in the IFSC. Scheme authorization, actual subscriptions and investor eligibility require separate verification.","regs","Fund Management Regulations 2025 and amendments"],
            ["Tax and post-tax NAV","The HDFC retail FAQ describes fund-level trust taxation and explains short- and long-term post-tax redemption NAV. Other structures may differ. Confirm treatment and reporting with a qualified adviser.","hd-tax","Questions 12–17"],
        ])
    serialized = json.dumps(snapshot, indent=2, ensure_ascii=False, allow_nan=False)
    (out / "snapshot.json").write_text(serialized + "\n", encoding="utf-8")
    (out / "snapshot.js").write_text("globalThis.GIFT_DATA = " + serialized + ";\n", encoding="utf-8")
    with (out / "funds.csv").open("w", encoding="utf-8-sig", newline="") as stream:
        keys = list(dict.fromkeys(key for fund in FUNDS for key in fund["fields"]))
        writer = csv.DictWriter(stream, fieldnames=["id","fme",*keys,"evidence","conflicts"])
        writer.writeheader()
        for fund in FUNDS:
            row = {**fund["fields"], **{key: fund[key] for key in ("id","fme","evidence","conflicts")}}
            writer.writerow({k: json.dumps(v, ensure_ascii=False) if isinstance(v,(dict,list)) else v for k,v in row.items()})
    db = out / "research.sqlite"
    db.unlink(missing_ok=True)  # Generated exclusively from the reviewed snapshot.
    with closing(connect(db)) as conn, conn:
        conn.executescript("""
            PRAGMA foreign_keys=ON;
            CREATE TABLE source(id TEXT PRIMARY KEY, data TEXT NOT NULL);
            CREATE TABLE entity(id TEXT PRIMARY KEY, data TEXT NOT NULL);
            CREATE TABLE fund(id TEXT PRIMARY KEY, fme TEXT NOT NULL REFERENCES entity(id), data TEXT NOT NULL);
            CREATE TABLE evidence(fund TEXT REFERENCES fund(id), field TEXT, source TEXT REFERENCES source(id),
                                  section TEXT, PRIMARY KEY(fund,field));
        """)
        conn.executemany("INSERT INTO source VALUES (?,?)", ((key,json.dumps(value)) for key,value in SOURCES.items()))
        conn.executemany("INSERT INTO entity VALUES (?,?)", ((key,json.dumps(value)) for key,value in ENTITIES.items()))
        for row in FUNDS:
            conn.execute("INSERT INTO fund VALUES (?,?,?)", (row["id"],row["fme"],json.dumps(row["fields"])))
            conn.executemany("INSERT INTO evidence VALUES (?,?,?,?)", ((row["id"],field,*link) for field,link in row["evidence"].items()))
    print(f"Built {len(FUNDS)} schemes, {len(ENTITIES)} entities, {len(SOURCES)} reviewed or contextual sources")

if __name__ == "__main__":
    build()

