"""Tahmin oyunu: lig üyeleri sıradaki haftanın maçlarını tahmin eder, doğru tahminler puan getirir.

Site statik olduğu için kendi sunucumuz yok. Tahminler şöyle akar:
1. Tarayıcı tahmini imzalayıp ntfy.sh'ta ligin tahmin kanalına (<önek>-tahmin) gönderir.
   ntfy mesajları 12 saat saklar; Actions günde dört kez (en uzun ara ~8 saat) çalıştığı için hiçbiri kaçmaz.
2. Her güncellemede bu betik kanaldaki mesajları okur, imzayı doğrular, kilit saatinden (haftanın ilk
   NBA maçı) sonra gelenleri atar ve data/predictions.json'a ekler. Bu dosya repoya commit edilir,
   yani kalıcı kayıt burasıdır.
3. Biten haftalar ESPN sonucuyla puanlanır, liderlik tablosu data["predict"] olarak sayfaya gider.

Kimlik: ilk tahminde tarayıcı bir RSA anahtar çifti üretir (WebCrypto, RSASSA-PKCS1-v1_5 / SHA-256),
özel anahtar tarayıcıda kalır. Bir takma ad ilk kullanan anahtara bağlanır; başkası aynı adla tahmin
gönderemez (kanal herkese açık olsa da imzasız ya da başka anahtarla imzalı mesaj kabul edilmez).

Yarışma türleri (contests) genel tutuldu: şimdilik "week" (haftalık maç kazananları). Gelecek sezon
"standings" (sezon sonu sıralaması) ve "playoff" (şampiyon / finalistler) aynı mesaj biçimiyle, sadece
yeni bir kilit + puanlama fonksiyonu eklenerek gelir (SCORERS)."""
import base64, datetime, hashlib, json, os, pathlib, re, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
STORE = ROOT / "data" / "predictions.json"
UNDERDOG = 0.40  # kilitteki model ihtimali bunun altındaysa doğru tahmin 2 puan
MAX_SEEN = 2000
NAME_RE = re.compile(r"^[\w .\-'çğıöşüÇĞİÖŞÜ]{2,20}$")
DIGEST_SHA256 = bytes.fromhex("3031300d060960864801650304020105000420")


def b64u(s):
    return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))


def verify(jwk, msg, sig):
    """RSASSA-PKCS1-v1_5 + SHA-256 imza doğrulaması (yalnızca standart kütüphane)."""
    try:
        n, e = int.from_bytes(b64u(jwk["n"]), "big"), int.from_bytes(b64u(jwk["e"]), "big")
        k = (n.bit_length() + 7) // 8
        if k < 256 or e not in (3, 65537):
            return False
        s = int.from_bytes(b64u(sig), "big")
        if s >= n:
            return False
        em = pow(s, e, n).to_bytes(k, "big")
        t = DIGEST_SHA256 + hashlib.sha256(msg.encode()).digest()
        return em == b"\x00\x01" + b"\xff" * (k - len(t) - 3) + b"\x00" + t
    except Exception:
        return False


def nick_key(name):
    return " ".join(name.split()).casefold()


def topic_for(data):
    pre = (data.get("notify") or {}).get("prefix")
    if not pre:
        import alerts
        pre = alerts.prefix(os.environ.get("ESPN_LEAGUE_ID", "1540046349"))
    return os.environ.get("PREDICT_TOPIC") or pre + "-tahmin"


def week_plan(raw, data, season):
    """Bitmemiş her normal sezon haftası için maçlar ve kilit zamanı (haftanın ilk NBA maçı, ms)."""
    M, L, sched = raw.get("matchups") or {}, raw.get("league") or {}, raw.get("proschedule")
    keys = {}
    for m in M.get("schedule", []):
        if "home" in m:
            keys.setdefault(m["matchupPeriodId"], set()).update(int(k) for k in (m["home"].get("pointsByScoringPeriod") or {}))
    first = {}
    for t in (sched or {}).get("settings", {}).get("proTeams", []):
        for sp, gl in (t.get("proGamesByScoringPeriod") or {}).items():
            for g in gl:
                first[int(sp)] = min(first.get(int(sp), g["date"]), g["date"])
    known = sorted(w for w in keys if keys[w])
    length = 7 * (L.get("settings", {}).get("scheduleSettings", {}).get("matchupPeriodLength") or 1)
    plan = {}
    weeks = sorted({m["matchupPeriodId"] for m in M.get("schedule", [])})
    for w in weeks:
        games = [(m["home"]["teamId"], m["away"]["teamId"], m.get("winner"))
                 for m in M["schedule"] if m["matchupPeriodId"] == w and "home" in m and "away" in m]
        if not games:
            continue
        if w in keys and keys[w]:
            start = min(keys[w])
        elif known:
            start = min(keys[known[-1]]) + length * (w - known[-1])  # bilinen son haftanın ilk gününden
        else:
            start = 1 + length * (w - 1)
        lock = next((first[sp] for sp in range(start, start + length) if sp in first), None)
        if lock is None:
            continue
        plan[w] = {"lock": lock, "games": games}
    return plan


def fetch_messages(server, topic):
    url = f"{server.rstrip('/')}/{topic}/json?poll=1&since=all"
    req = urllib.request.Request(url, headers={"User-Agent": "nbafan-stats"})
    with urllib.request.urlopen(req, timeout=30) as r:
        out = []
        for line in r.read().decode().splitlines():
            try:
                m = json.loads(line)
            except ValueError:
                continue
            if m.get("event") == "message":
                out.append(m)
        return out


def load_store():
    if STORE.exists():
        return json.loads(STORE.read_text())
    return {"v": 1, "players": {}, "contests": {}, "seen": []}


def sync_contests(store, plan, season, h2h, now_ms):
    for w, p in plan.items():
        cid = f"w:{season}:{w}"
        c = store["contests"].setdefault(cid, {"type": "week", "season": season, "week": w, "entries": {}})
        locked = now_ms >= c.get("lock", p["lock"])
        if not locked:  # kilide kadar maçlar, kilit saati ve model ihtimalleri günceldir; sonra donar
            c["lock"] = p["lock"]
            c["games"] = [[h, a, (h2h.get(str(h)) or {}).get(str(a))] for h, a, _ in p["games"]]
        res = {f"{h}-{a}": {"HOME": "H", "AWAY": "A", "TIE": "T"}[win] for h, a, win in p["games"] if win in ("HOME", "AWAY", "TIE")}
        if res:
            c["result"] = res


def ingest(store, msgs):
    seen = set(store.get("seen", []))
    added = 0
    for m in sorted(msgs, key=lambda x: x.get("time", 0)):
        if m["id"] in seen:
            continue
        seen.add(m["id"])
        store["seen"].append(m["id"])
        try:
            env = json.loads(m.get("message") or "")
            d, k, s = env["d"], env["k"], env["s"]
            body = json.loads(d)
        except (ValueError, KeyError, TypeError):
            continue
        if not verify(k, d, s):
            print("tahmin: imza geçersiz, atlandı", m["id"])
            continue
        name = " ".join(str(body.get("n", "")).split())
        if not NAME_RE.match(name):
            continue
        nk = nick_key(name)
        pl = store["players"].get(nk)
        if pl and pl["key"] != k["n"]:
            print(f"tahmin: '{name}' başka bir anahtara ait, atlandı")
            continue
        if not pl:
            pl = store["players"][nk] = {"name": name, "key": k["n"], "since": m["time"]}
        if isinstance(body.get("tm"), int):
            pl["team"] = body["tm"]
        c = store["contests"].get(body.get("c"))
        if not c or m["time"] * 1000 >= c.get("lock", 0):
            print(f"tahmin: {name} {body.get('c')} kilitten sonra ya da bilinmeyen yarışma, atlandı")
            continue
        valid = {f"{g[0]}-{g[1]}": {g[0], g[1]} for g in c.get("games", [])}
        picks = {mk: v for mk, v in (body.get("p") or {}).items() if mk in valid and v in valid[mk]}
        if not picks:
            continue
        c["entries"][nk] = {"p": picks, "t": m["time"]}
        added += 1
    store["seen"] = store["seen"][-MAX_SEEN:]
    return added


def score_week(c):
    """Doğru kazanan 1 puan; kilitte modelin %40'ın altında gördüğü takımı doğru bilmek 2 puan. Beraberlik 0."""
    res = c.get("result") or {}
    odds = {f"{h}-{a}": (h, a, p) for h, a, p in c.get("games", [])}
    out = {}
    for nk, e in c["entries"].items():
        pts = n = ok = 0
        for mk, pick in e["p"].items():
            r = res.get(mk)
            if r is None or mk not in odds:
                continue
            h, a, ph = odds[mk]
            n += 1
            win = h if r == "H" else a if r == "A" else None
            if win is not None and pick == win:
                ok += 1
                pw = ph if pick == h else (None if ph is None else 1 - ph)
                pts += 2 if pw is not None and pw < UNDERDOG else 1
        out[nk] = {"pts": pts, "ok": ok, "n": n}
    return out


def model_week(c):
    """Kıyas için 'Model': kilitteki ihtimale göre hep favoriyi seçer."""
    p = {f"{h}-{a}": (h if (ph or 0.5) >= 0.5 else a) for h, a, ph in c.get("games", [])}
    return score_week({**c, "entries": {"__model": {"p": p}}})["__model"]


SCORERS = {"week": score_week}  # "standings" / "playoff" gelecek sezon buraya eklenir


def public_view(store, topic, server, now_ms):
    """Sayfaya giden veri: açık hafta(lar), kilitli haftaların tahminleri, liderlik tablosu.
    Kilitlenmemiş haftanın tahminleri gizli kalır (sadece kimlerin tahmin yaptığı görünür)."""
    players = store["players"]
    board = {nk: {"name": p["name"], "team": p.get("team"), "pts": 0, "ok": 0, "n": 0, "weeks": 0, "best": 0} for nk, p in players.items()}
    model = {"pts": 0, "ok": 0, "n": 0}
    weeks, open_ = [], []
    for cid, c in sorted(store["contests"].items(), key=lambda x: (x[1].get("season", 0), x[1].get("week", 0))):
        if c["type"] != "week" or not c.get("games"):
            continue
        locked = now_ms >= c["lock"]
        row = {"id": cid, "week": c["week"], "lock": c["lock"], "games": c["games"], "locked": locked}
        if not locked:
            row["who"] = {nk: e["t"] for nk, e in c["entries"].items()}
            open_.append(row)
            continue
        row["picks"] = {nk: e["p"] for nk, e in c["entries"].items()}
        row["result"] = c.get("result") or {}
        sc = SCORERS[c["type"]](c)
        row["score"] = sc
        done = c.get("result") and len(c["result"]) == len(c["games"])
        row["done"] = bool(done)
        if c.get("result"):
            ms = model_week(c)
            row["model"] = ms
            for k in model:
                model[k] += ms[k]
        top = max((v["pts"] for v in sc.values()), default=0)
        for nk, v in sc.items():
            b = board.get(nk)
            if not b:
                continue
            for k in ("pts", "ok", "n"):
                b[k] += v[k]
            b["weeks"] += 1
            if done and top > 0 and v["pts"] == top:
                b["best"] += 1
        weeks.append(row)
    lb = sorted(board.values(), key=lambda b: (-b["pts"], -(b["ok"] / b["n"] if b["n"] else 0), b["name"].casefold()))
    return {"server": server, "topic": topic, "underdog": UNDERDOG, "open": open_[:2], "weeks": weeks[-30:],
            "board": lb, "model": model, "names": {nk: p["name"] for nk, p in players.items()}}


def run(data, raw, season):
    server = (data.get("notify") or {}).get("server") or os.environ.get("NTFY_SERVER", "https://ntfy.sh")
    topic = topic_for(data)
    store = load_store()
    now_ms = int(datetime.datetime.now(datetime.timezone.utc).timestamp() * 1000)
    plan = week_plan(raw, data, season)
    upcoming = [w for w in sorted(plan) if plan[w]["lock"] > now_ms][:2]  # tahmine açık: sıradaki iki hafta
    plan = {w: p for w, p in plan.items() if w in upcoming or f"w:{season}:{w}" in store["contests"]}
    sync_contests(store, plan, season, (data.get("sim") or {}).get("h2h") or {}, now_ms)
    try:
        msgs = fetch_messages(server, topic) if os.environ.get("PREDICT_FETCH", "1") == "1" else []
        print(f"tahmin: kanal {topic}, {len(msgs)} mesaj, {ingest(store, msgs)} yeni tahmin")
    except Exception as e:  # ntfy erişilemezse mesajlar 12 saat bekler, bir sonraki çalışmada alınır
        print("tahmin kanalı okunamadı:", e)
    # sadece maçı olan ve ya tahmini olan ya da hâlâ açık haftalar saklanır (dosya şişmesin)
    store["contests"] = {cid: c for cid, c in store["contests"].items()
                         if c.get("entries") or now_ms < c.get("lock", 0)}
    STORE.write_text(json.dumps(store, ensure_ascii=False, indent=1))
    data["predict"] = public_view(store, topic, server, now_ms)
    pv = data["predict"]
    print(f"tahmin: {len(pv['board'])} oyuncu, açık hafta {[o['week'] for o in pv['open']]}, {len(pv['weeks'])} kilitli hafta")
