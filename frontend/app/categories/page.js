'use client';
import { useEffect, useState } from 'react';
import { api } from '../api';
import CatPick from '../catpick';
export default function Categories() {
  const [cats, setCats] = useState([]), [menu, setMenu] = useState([]), [msg, setMsg] = useState(''), [version, setVersion] = useState(0);
  const [c, setC] = useState({ name: '', parent: '', queue: 'food' }), [m, setM] = useState({ name: '', price: '', cat: '', sub: '' });
  const load = () => Promise.all([api('/categories'), api('/menu')]).then(([a, b]) => { setCats(a); setMenu(b); });
  useEffect(() => { load().catch(e => setMsg(e.message)); }, []);
  async function run(job) { try { await job(); setMsg('Saved'); await load(); setVersion(v => v + 1); } catch (e) { setMsg(e.message); } }
  const del = (kind, x) => confirm(`Delete ${x.name}?`) && run(() => api(`/delete/${kind}/${x.id}`, {}));
  const tops = cats.filter(x => !x.parent), subs = p => cats.filter(x => x.parent === p);
  return <><h1>Menu categories</h1><p role="status">{msg}</p>
    <section className="card"><h2>Add category or subcategory</h2><form onSubmit={e => { e.preventDefault(); run(async () => { await api('/categories', c); setC({ ...c, name: '' }); }); }}>
      <label>Name<input required value={c.name} onChange={e => setC({ ...c, name: e.target.value })}/></label>
      <label>Under<select value={c.parent} onChange={e => setC({ ...c, parent: e.target.value })}><option value="">New main category</option>{tops.map(t => <option key={t.id}>{t.name}</option>)}</select></label>
      {!c.parent && <label>Send orders to<select value={c.queue} onChange={e => setC({ ...c, queue: e.target.value })}><option value="food">Kitchen</option><option value="bar">Bar</option></select></label>}
      <button>Add</button></form>
      {tops.map(t => <div className="row" key={t.id} data-nosearch=""><span><b>{t.name}</b> {subs(t.name).map(s => <button key={s.id} onClick={() => del('categories', s)}>{s.name} ✕</button>)}</span><button onClick={() => del('categories', t)}>Delete</button></div>)}</section>
    <section className="card" key={version}><h2>Add menu item</h2><form onSubmit={e => { e.preventDefault(); if (!m.cat) return setMsg('Choose a category'); run(async () => { await api('/menu', { name: m.name, price: +m.price, group: m.cat, sub: m.sub, stock: '' }); setM({ name: '', price: '', cat: m.cat, sub: '' }); }); }}>
      <label>Name<input required value={m.name} onChange={e => setM({ ...m, name: e.target.value })}/></label>
      <label>Price<input type="number" min="0" required value={m.price} onChange={e => setM({ ...m, price: e.target.value })}/></label>
      <CatPick value={m} onChange={setM}/><button>Add item</button></form></section>
    <section className="card"><h2>Menu items</h2><div className="scroll"><table><thead><tr><th>Item</th><th>Price</th><th>Category</th><th>Subcategory</th><th></th></tr></thead><tbody>
      {menu.map(x => <tr key={x.id}><td>{x.name}</td><td>Rs. {x.price}</td>
        <td><select value={x.group || ''} onChange={e => run(() => api('/menu', { id: x.id, group: e.target.value, sub: '' }))}>{tops.map(t => <option key={t.id}>{t.name}</option>)}</select></td>
        <td><select value={x.sub || ''} onChange={e => run(() => api('/menu', { id: x.id, group: x.group, sub: e.target.value }))}><option value="">None</option>{subs(x.group).map(s => <option key={s.id}>{s.name}</option>)}</select></td>
        <td><button onClick={() => del('menu', x)}>Delete</button></td></tr>)}</tbody></table></div></section></>;
}
