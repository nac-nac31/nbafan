"""Forma numaraları. ESPN'in fantezi verisinde numara yok; Sleeper'ın herkese açık oyuncu listesinden alınır.

fetch.py her çalıştığında data/jerseys.json yenilenir; Sleeper'a ulaşılamazsa eski dosya kullanılır.
"""
import json, pathlib, re, unicodedata, urllib.request

PATH = pathlib.Path(__file__).resolve().parent.parent / "data" / "jerseys.json"  # lig klasöründen çalışınca da aynı dosya


def norm(name):
    s = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z]", "", re.sub(r"\b(jr|sr|ii|iii|iv)\b", "", s))


def fetch():
    req = urllib.request.Request("https://api.sleeper.app/v1/players/nba", headers={"User-Agent": "nbafan-stats"})
    with urllib.request.urlopen(req, timeout=60) as r:
        players = json.load(r)
    out = {"espn": {}, "sleeper": {}, "name": {}}
    for pid, p in sorted(players.items()):
        no = p.get("number")
        if no is None or not p.get("team"):
            continue
        out["sleeper"][pid] = str(no)
        out["name"][norm(p.get("full_name") or "")] = str(no)
        if p.get("espn_id"):
            out["espn"][str(p["espn_id"])] = str(no)
    if len(out["sleeper"]) < 200:
        raise RuntimeError(f"beklenenden az oyuncu: {len(out['sleeper'])}")
    PATH.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":"), sort_keys=True) + "\n")
    print("forma numaraları ok:", len(out["sleeper"]))


def apply(data):
    """Kadrolardaki oyunculara "no" ekler; numarası bilinmeyen oyuncunun forması numarasız çizilir."""
    if not PATH.exists():
        return
    J = json.loads(PATH.read_text())
    ids = J["sleeper" if data.get("source") == "sleeper" else "espn"]
    for p in data.get("players", []):
        no = ids.get(str(p["id"])) or J["name"].get(norm(p["name"]))
        if p["team"] and no is not None:
            p["no"] = no


if __name__ == "__main__":
    fetch()
