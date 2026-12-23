'use client';
import Profile from './profile';
import { Fragment, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { api } from './api';
import Login from './login';
const NAV = [['','🏠 Dashboard'],['rooms','🛏 Room management'],['reservations','📅 Reservations'],['pos','🍴 Restaurant and bar POS'],['events','🥂 Function hall'],['categories','🗂 Menu categories'],['inventory','📦 Inventory'],['drinks','🥤 Soft drink stock'],['billing','💳 Billing and payments'],['expenses','💸 Expenses'],['reports','📊 Reports'],['activity','🕒 Staff activity'],['team','🧑‍🍳 Staff members'],['staff','📋 Staff panel'],['settings','⚙ Settings']];
const GROUPS = [['Rooms', ['rooms', 'reservations']], ['Restaurant and events', ['pos', 'events']], ['Stock', ['categories', 'inventory', 'drinks']], ['Money', ['billing', 'expenses', 'reports']], ['Staff', ['activity', 'team', 'staff']]];
import SearchBar from './search';
const Logo = () => <div className="logo"><img src="/logo.png" alt="" />SeeNaaLee<small>VILLA</small></div>;
export default function Shell({ children }) {
  const path = usePathname();
  const [user, setUser] = useState(), [tab, setTab] = useState('admin'), [err, setErr] = useState('');
  useEffect(() => {
    const label = () => document.querySelectorAll('main table').forEach(t => {
      const heads = [...t.querySelectorAll('thead th')].map(h => h.textContent);
      if (!heads.length) return;
      t.dataset.cards = '';
      t.querySelectorAll('tbody tr').forEach(r => [...r.cells].forEach((c, i) => { c.dataset.label = heads[i] || ''; }));
    });
    label();
    const watch = new MutationObserver(label);
    watch.observe(document.body, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, []);
  const signIn = u => { sessionStorage.setItem('role', u.role); setUser(u); };
  const out = () => { sessionStorage.clear(); setUser(); };
  useEffect(() => { if (sessionStorage.getItem('key')) api('/me').then(signIn).catch(out); }, []);
  const staff = user?.role === 'staff', blocked = staff && !['/staff', '/reservations', '/pos', '/bills'].includes(path);
  useEffect(() => { if (blocked && path !== '/book') window.location.replace('/staff'); }, [blocked, path]);
  const [openGroup, setOpenGroup] = useState(null);
  if (path === '/book') return children;
  if (!user) return <Login onDone={signIn}/>;
  const nav = staff ? [['staff', '📋 My dashboard'], ['reservations', '📅 Reservations'], ['pos', '🍴 Restaurant and bar POS'], ['bills', '🧾 Bills']] : NAV;
  return <div className="app"><aside><Logo/>
    {nav.map(([h, l]) => {
      const group = !staff && GROUPS.find(g => g[1].includes(h));
      const current = GROUPS.find(g => g[1].includes(path.slice(1)))?.[0];
      const open = !group || group[0] === (openGroup ?? current);
      return <Fragment key={h}>
        {group && group[1][0] === h && <button type="button" className="group" aria-expanded={open} onClick={() => setOpenGroup(open ? '' : group[0])}>{group[0]} {open ? '▾' : '▸'}</button>}
        <Link href={'/' + h} className={(path === '/' + h ? 'on' : '') + (open ? '' : ' closed')}>{l}</Link></Fragment>;
    })}
    {!staff && <a href="/book" target="_blank">🌐 Online booking</a>}
    <Profile user={user} /><button onClick={out}>Log out</button></aside><main>{blocked ? null : <><SearchBar key={path}/>{children}</>}</main></div>;
}
