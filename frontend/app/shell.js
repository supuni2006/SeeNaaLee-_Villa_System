'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { api } from './api';
const NAV = [['','🏠 Dashboard'],['rooms','🛏 Room management'],['reservations','📅 Reservations'],['guest-services','👥 Guest services'],['pos','🍴 Restaurant and bar POS'],['events','🥂 Function hall'],['inventory','📦 Inventory'],['drinks','🥤 Soft drink stock'],['billing','💳 Billing and payments'],['reports','📊 Reports'],['settings','⚙ Settings']];
export default function Shell({ children }) {
  const path = usePathname(); const [ok, setOk] = useState(false); const [err, setErr] = useState('');
  useEffect(() => { if (sessionStorage.getItem('key')) setOk(true); }, []);
  if (path === '/book') return children;
  async function login(e) {
    e.preventDefault(); sessionStorage.setItem('key', e.target.key.value);
    try { await api('/rooms'); setOk(true); } catch (x) { sessionStorage.clear(); setErr(x.message); }
  }
  if (!ok) return <form className="card login" onSubmit={login}><h1 className="logo"><img src="/logo.png" alt="" />SeeNaaLee<small>VILLA</small></h1>
    <input name="key" type="password" placeholder="Admin key" required /><button>Log in</button><p>{err}</p></form>;
  return <div className="app"><aside><div className="logo"><img src="/logo.png" alt="" />SeeNaaLee<small>VILLA</small></div>
    {NAV.map(([h, l]) => <Link key={h} href={'/' + h} className={path === '/' + h ? 'on' : ''}>{l}</Link>)}
    <a href="/book" target="_blank">🌐 Online booking</a>
    <button onClick={() => { sessionStorage.clear(); setOk(false); }}>Log out</button></aside><main>{children}</main></div>;
}
