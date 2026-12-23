from pathlib import Path
import re

files = {}
def swap(path, old, new):
    s = files.get(path) or Path(path).read_text()
    if old not in s: raise SystemExit(f"Not found in {path}, nothing changed: {old}")
    files[path] = s.replace(old, new, 1)

m, c = "backend/main.py", "frontend/app/billcards.js"
if "/cancel-bill" in Path(m).read_text(): raise SystemExit("Already updated")

swap(m, 'for o in all_("orders"):\n        paid = (o.get("paid_at") or f"old{o[\'id\']}") if o["paid"] else ""\n',
     'for o in all_("orders") + all_("cancelled"):\n        paid = (o.get("paid_at") or f"old{o[\'id\']}") if o["paid"] else ""\n        if o.get("cancelled_at"): paid = "x" + o["cancelled_at"]\n')
swap(m, '"paid": bool(paid),', '"paid": bool(paid) and not paid.startswith("x"), "cancelled": paid.startswith("x"), "ids": [o["id"] for o in rows],')
swap(m, '"time": paid if paid', '"time": paid.lstrip("x") if paid')
swap(m, '@app.get("/{kind}"', '''@app.post("/cancel-bill", dependencies=[Depends(admin)])
def cancel_bill(b: dict = Body(...)):
    with lock:
        for o in [o for o in all_("orders") if o["id"] in b.get("ids", []) and not o["paid"]]:
            for it in o["items"]:
                st = next((s for s in all_("inventory") if s["name"] == it.get("stock")), None)
                if st: st["qty"] = float(st["qty"]) + it["qty"]; save("inventory", st)
            o.update(cancelled_at=now(), cancelled_by=WHO.get())
            i = o.pop("id")
            with db: db.execute("update d set kind='cancelled', data=? where id=?", (json.dumps(o), i))
    return {"ok": True}

@app.get("/{kind}"''')

swap(c, "[show, setShow] = useState(false)", "[show, setShow] = useState('unpaid')")
s = files[c]
s, a = re.subn(r"  async function pay\(c\).*?const list = [^\n]*\n", lambda x: """  const stateOf = c => c.cancelled ? 'cancelled' : c.paid ? 'paid' : c.ready ? 'completed' : 'unpaid';
  const serve = async c => { for (const id of c.ids) await api('/orders', { id, status: 'served' }); };
  async function act(job, next) { try { await job(); setShow(next); setMsg(''); load(); } catch (e) { setMsg(e.message); load(); } }
  const complete = c => act(() => serve(c), 'completed');
  const pay = c => confirm(`${c.ready ? '' : 'Mark as served and '}record ${rs(c.total)} paid by ${method}?`) && act(async () => { if (!c.ready) await serve(c); await api('/pay/table/' + encodeURIComponent(c.place), { method }); }, 'paid');
  const cancel = c => confirm(`Cancel orders ${nos(c)}? Stock will be returned.`) && act(() => api('/cancel-bill', { ids: c.ids }), 'cancelled');
  const list = cards.filter(c => stateOf(c) === show);
""", s, flags=re.S)
s, b = re.subn(r"<button className=\{show \? '' : 'on'\}.*?>Paid</button>", lambda x: """{['unpaid', 'completed', 'paid', 'cancelled'].map(t => <button key={t} className={show === t ? 'on' : ''} onClick={() => setShow(t)} style={{ textTransform: 'capitalize' }}>{t} ({cards.filter(c => stateOf(c) === t).length})</button>)}""", s, flags=re.S)
s, d = re.subn(r"\{!c\.paid && !c\.room && \(.*?\)\}</div>", lambda x: """{!c.paid && !c.cancelled && <p>{!c.ready && <button onClick={() => complete(c)}>Completed</button>}
          {!c.room && <button onClick={() => pay(c)}>Paid</button>}
          {sessionStorage.getItem('role') === 'admin' && <button style={{ background: '#c0392b' }} onClick={() => cancel(c)}>Cancel</button>}</p>}</div>""", s, flags=re.S)
s, e = re.subn(r"<em>\{c\.paid \? 'Paid' : 'Unpaid'\}</em>", lambda x: "<em style={{ textTransform: 'capitalize', color: c.cancelled ? '#c0392b' : undefined }}>{stateOf(c)}</em>", s)
if not (a and b and d and e): raise SystemExit("billcards.js does not match, nothing changed")
files[c] = s

for path, text in files.items():
    Path(path).write_text(text)
print("Done")
