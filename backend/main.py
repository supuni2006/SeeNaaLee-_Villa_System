from contextvars import ContextVar
from fastapi import Request
import hashlib, secrets, re
import os, json, sqlite3, threading, datetime as dt
from fastapi import FastAPI, HTTPException, Header, Depends, Body, Request
from fastapi.middleware.cors import CORSMiddleware

KEY = os.environ["ADMIN_KEY"]
db = sqlite3.connect("villa.db", check_same_thread=False)
db.execute("create table if not exists d(id integer primary key, kind text, data text)")
lock = threading.RLock()
KINDS = {"rooms","reservations","tables","menu","orders","events","inventory","purchases","payments"}

def all_(k):
    with lock:
        return [{**json.loads(d), "id": i} for i, d in db.execute("select id,data from d where kind=?", (k,))]
def get(k, i):
    return next((x for x in all_(k) if x["id"] == int(i)), None) or fail("Record not found")
WHO = ContextVar("who", default="")
def stamp(k, x):
    if k not in ("orders", "payments"): return
    if k == "payments":
        if not x.get("id"): x["by"] = WHO.get()
        return
    t = dt.datetime.now().isoformat(timespec="minutes")
    if not x.get("id"): x["taken_by"] = WHO.get()
    if x.get("status") == "served" and not x.get("served_at"): x.update(served_by=WHO.get(), served_at=t)
    if x.get("paid") and not x.get("paid_at"): x.update(paid_by=WHO.get(), paid_at=t)

def save(k, x):
    stamp(k, x)
    i = x.pop("id", None)
    with lock, db:
        if i: db.execute("update d set data=? where id=? and kind=?", (json.dumps(x), i, k))
        else: i = db.execute("insert into d(kind,data) values(?,?)", (k, json.dumps(x))).lastrowid
    return {**x, "id": i}
def fail(m): raise HTTPException(400, m)
def now(): return dt.datetime.now().isoformat(timespec="minutes")
def today(): return dt.date.today().isoformat()

if not all_("rooms"):
    for n in [*range(101,113), *range(201,213)]:
        save("rooms", {"number": str(n), "type": "Deluxe", "rate": 25000, "status": "clean"})
    for n in range(1,9): save("tables", {"name": f"Table {n:02}", "seats": 4})
    for n,c,p in [("Rice and curry","food",1500),("Chicken kottu","food",1800),("Lime juice","bar",600),("Mojito","bar",1600)]:
        save("menu", {"name": n, "category": c, "price": p, "stock": ""})

def reserve(r):
    with lock:
        try: a, b = dt.date.fromisoformat(r["check_in"]), dt.date.fromisoformat(r["check_out"])
        except (KeyError, ValueError): fail("Enter both dates")
        if b <= a: fail("Check-out must be after check-in")
        room = next((x for x in all_("rooms") if x["number"] == str(r.get("room"))), None) or fail("No such room")
        for o in all_("reservations"):
            if o["id"] != r.get("id") and o["room"] == room["number"] and o["status"] in ("booked","in") \
               and r["check_in"] < o["check_out"] and o["check_in"] < r["check_out"]:
                fail("Room is already booked for those dates")
        r.update(room=room["number"], nights=(b-a).days, rate=r.get("rate") or room["rate"])
        r.setdefault("status","booked"); r.setdefault("source","front desk"); r.setdefault("created", now())
        return save("reservations", r)

SESSIONS = {}
def hashed(password, salt): return hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), 100_000).hex()

async def check(request: Request, x_key: str = Header("")):
    if x_key == KEY: return {"role": "admin", "name": "Admin"}
    s = next((s for s in all_("staff") if s["id"] == SESSIONS.get(x_key)), None)
    if not s: raise HTTPException(401, "Please log in again")
    me = {"role": "staff", "name": s["name"], "id": s["id"]}
    call = (request.method, request.url.path)
    if call in {("GET", p) for p in ("/me", "/places", "/menu", "/orders", "/inventory")} or call == ("POST", "/order"): return me
    if call[1].startswith(("/bill/table/", "/pay/table/")): return me
    if call == ("POST", "/orders"):
        b = await request.json()
        if set(b) == {"id", "status"} and b["status"] in ("preparing", "served"): return me
    raise HTTPException(403, "Only the admin can do this")

async def admin(request: Request, x_key: str = Header("")):
    user = await check(request, x_key)
    WHO.set(user["name"])
    return user

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("WEB_ORIGIN","http://localhost:3000,http://localhost:3001").split(","), allow_methods=["*"], allow_headers=["*"])

@app.get("/public/rooms")
def free(check_in: str, check_out: str):
    busy = {o["room"] for o in all_("reservations") if o["status"] in ("booked","in") and check_in < o["check_out"] and o["check_in"] < check_out}
    return [{k: r[k] for k in ("number","type","rate")} for r in all_("rooms") if r["number"] not in busy]

@app.post("/public/book")
def book(b: dict = Body(...)):
    if not b.get("guest") or not b.get("phone"): fail("Name and phone are required")
    r = {k: str(b.get(k,""))[:80] for k in ("guest","phone","room","check_in","check_out")}
    if r["check_in"] < today(): fail("Check-in cannot be in the past")
    r = reserve({**r, "source": "online"})
    return {"ref": r["id"]}

@app.get("/dashboard", dependencies=[Depends(admin)])
def dashboard():
    t, d = today(), dt.date.today()
    rooms, res, orders = all_("rooms"), all_("reservations"), all_("orders")
    taken = {r["room"] for r in res if r["status"] in ("booked","in") and r["check_in"] <= t < r["check_out"]}
    week = [(d - dt.timedelta(6-i)) for i in range(7)]
    chart = [{"day": w.strftime("%a"),
      "bookings": sum(r["created"].startswith(w.isoformat()) and r["source"] != "walk-in" for r in res),
      "walkins": sum(r["created"].startswith(w.isoformat()) and r["source"] == "walk-in" for r in res)} for w in week]
    activity = [(r["created"], f"New reservation, room {r['room']}") for r in res] + [(o["created"], f"{o['type'].title()} order, {o['place']}") for o in orders]
    return {"rooms": len(rooms), "available": len(rooms)-len(taken),
      "covers": sum(o.get("covers",0) for o in orders if o["created"].startswith(t)),
      "bar": sum(o["type"]=="bar" and o["created"].startswith(t) for o in orders),
      "events": sum(t <= e["date"] <= (d+dt.timedelta(6)).isoformat() for e in all_("events")),
      "chart": chart, "activity": sorted(activity, reverse=True)[:6]}

@app.post("/order", dependencies=[Depends(admin)])
def order(b: dict = Body(...)):
    with lock:
        res = None
        if b["place"].startswith("Room "):
            res = next((r for r in all_("reservations") if r["room"] == b["place"][5:] and r["status"]=="in"), None) or fail("No guest is checked in to that room")
        menu = {m["id"]: m for m in all_("menu")}
        groups = {}
        for i, q in b["items"].items():
            m, q = menu[int(i)], int(q)
            if q < 1: fail("Quantity must be at least 1")
            groups.setdefault(m["category"], []).append({"name": m["name"], "qty": q, "price": float(m["price"]), "stock": m.get("stock")})
        if not groups: fail("Add at least one item")
        for n, (cat, items) in enumerate(groups.items()):
            for it in items:
                s = next((x for x in all_("inventory") if x["name"] == it["stock"]), None)
                if s: s["qty"] = float(s["qty"]) - it["qty"]; save("inventory", s)
            save("orders", {"type": cat, "place": b["place"], "res": res and res["id"], "items": items,
              "covers": int(b.get("covers") or 0) if n == 0 else 0, "status": "new", "paid": False, "created": now()})
    return {"ok": True}

def bill(kind, i):
    if kind == "reservation":
        r = get("reservations", i)
        room = 0 if r.get("paid") else r["nights"] * float(r["rate"])
        orders = [o for o in all_("orders") if o["res"] == r["id"] and not o["paid"]]
        name, phone = r["guest"], r["phone"]
    elif kind == "event":
        e = get("events", i); room, orders, name, phone = 0, [], e["client"], e["phone"]
    else:
        room, orders, name, phone = 0, [o for o in all_("orders") if o["place"] == i and not o["res"] and not o["paid"]], i, ""
    hall = float(e["amount"]) if kind == "event" and not e.get("paid") else 0
    fnb = sum(x["qty"]*x["price"] for o in orders for x in o["items"])
    service = round((room+fnb+hall) * .10, 2)
    tax = round((room+fnb+hall+service) * float(os.getenv("TAX_PERCENT","0"))/100, 2)
    return {"name": name, "phone": phone, "room": room, "hall": hall, "fnb": fnb, "service": service, "tax": tax,
            "total": room+hall+fnb+service+tax}, orders

@app.get("/bill/{kind}/{i}", dependencies=[Depends(admin)])
def show_bill(kind: str, i: str): return bill(kind, i)[0]

@app.post("/pay/{kind}/{i}", dependencies=[Depends(admin)])
def pay(kind: str, i: str, b: dict = Body(...)):
    with lock:
        inv, orders = bill(kind, i)
        if inv["total"] <= 0: fail("Nothing to pay")
        for o in orders: save("orders", {**o, "paid": True})
        if kind in ("reservation","event"):
            k = kind + "s"; save(k, {**get(k, i), "paid": True})
        return save("payments", {**inv, "method": b["method"], "created": now()})

@app.post("/login")
def login(b: dict = Body(...)):
    name = str(b.get("username", "")).strip().lower()
    s = next((s for s in all_("staff") if s["username"] == name), None)
    if not s or hashed(str(b.get("password", "")), s["salt"]) != s["hash"]: raise HTTPException(401, "Wrong username or password")
    token = secrets.token_hex(24)
    SESSIONS[token] = s["id"]
    return {"token": token}

@app.get("/me")
def me(user: dict = Depends(admin)): return user

@app.get("/places", dependencies=[Depends(admin)])
def places(): return [t["name"] for t in all_("tables")] + ["Room " + r["room"] for r in all_("reservations") if r["status"] == "in"]

@app.get("/staff-accounts", dependencies=[Depends(admin)])
def staff_list(): return [{k: s[k] for k in ("id", "name", "username")} for s in all_("staff")]

@app.post("/staff-accounts", dependencies=[Depends(admin)])
def staff_add(b: dict = Body(...)):
    name, user, pw = str(b.get("name", "")).strip(), str(b.get("username", "")).strip().lower(), str(b.get("password", ""))
    if not name or not re.fullmatch(r"[a-z0-9]{3,20}", user): fail("Enter a name, and a username of 3 to 20 letters or numbers")
    if len(pw) < 6: fail("Password needs at least 6 characters")
    with lock:
        if any(s["username"] == user for s in all_("staff")): fail("That username is taken")
        salt = secrets.token_hex(16)
        save("staff", {"name": name, "username": user, "salt": salt, "hash": hashed(pw, salt)})
    return {"ok": True}

@app.post("/staff-accounts/{i}/remove", dependencies=[Depends(admin)])
def staff_remove(i: int):
    with lock, db: db.execute("delete from d where id=? and kind='staff'", (i,))
    return {"ok": True}

@app.get("/{kind}", dependencies=[Depends(admin)])
def index(kind: str): return all_(kind) if kind in KINDS else fail("Unknown list")

@app.post("/{kind}", dependencies=[Depends(admin)])
def upsert(kind: str, x: dict = Body(...)):
    if kind not in KINDS - {"orders","payments"} and not (kind=="orders" and x.get("id")): fail("Not allowed")
    with lock:
        to = x.pop("pass_to", None) if kind == "orders" else None
        if x.get("id"): x = {**get(kind, x["id"]), **x}
        if to:
            s = next((s for s in all_("staff") if s["id"] == int(to)), None) or fail("No such staff member")
            if x["status"] == "served": fail("This order is already served")
            x["passes"] = x.get("passes", []) + [{"staff_id": s["id"], "name": s["name"], "by": WHO.get(), "at": now()}]
        if kind == "reservations": return reserve(x)
        if kind == "events":
            if any(e["hall"]==x["hall"] and e["date"]==x["date"] and e["id"]!=x.get("id") for e in all_("events")): fail("Hall is already booked that day")
        if kind == "purchases" and not x.get("id"):
            s = next((s for s in all_("inventory") if s["name"]==x["item"]), None) or fail("Add the item to inventory first")
            s["qty"] = float(s["qty"]) + float(x["qty"]); save("inventory", s); x["created"] = now()
        sell = kind == "inventory" and float(x.get("price") or 0) > 0
        if sell: x["group"] = "soft drink"
        y = save(kind, x)
        if sell:
            m = next((m for m in all_("menu") if m["name"].lower() == y["name"].lower()), {"category": "bar"})
            save("menu", {**m, "name": y["name"], "price": float(y["price"]), "stock": y["name"]})
        return y

@app.post("/delete/{kind}/{i}", dependencies=[Depends(admin)])
def delete(kind: str, i: int):
    if kind not in KINDS: fail("Unknown list")
    with lock:
        x = get(kind, i)
        if kind == "rooms" and any(r["room"] == x["number"] and r["status"] in ("booked","in") for r in all_("reservations")):
            fail("This room has an active reservation")
        if kind == "reservations" and any(o["res"] == i and not o["paid"] for o in all_("orders")):
            fail("This reservation has unpaid orders")
        with db: db.execute("delete from d where id=? and kind=?", (i, kind))
    return {"ok": True}
