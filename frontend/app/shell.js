'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { api } from './api';
import Login from './login';
import Notice from './notice';
const NAV = [['','🏠 Dashboard'],['rooms','🛏 Room management'],['reservations','📅 Reservations'],['guest-services','👥 Guest services'],['pos','🍴 Restaurant and bar POS'],['events','🥂 Function hall'],['inventory','📦 Inventory'],['drinks','🥤 Soft drink stock'],['billing','💳 Billing and payments'],['reports','📊 Reports'],['activity','🕒 Staff activity'],['team','🧑‍🍳 Staff members'],['staff','📋 Staff panel'],['settings','⚙ Settings']];
const Logo = () => <div className="logo"><img src="/logo.png" alt="" />SeeNaaLee<small>VILLA</small></div>;
export default function Shell({ children }) {
  const path = usePathname();
  const [user, setUser] = useState(), [tab, setTab] = useState('admin'), [err, setErr] = useState('');
  const signIn = u => { sessionStorage.setItem('role', u.role); setUser(u); };
  const out = () => { sessionStorage.clear(); setUser(); };
  useEffect(() => { if (sessionStorage.getItem('key')) api('/me').then(signIn).catch(out); }, []);
  const staff = user?.role === 'staff', blocked = staff && !['/staff', '/pos', '/bills'].includes(path);
  useEffect(() => { if (blocked && path !== '/book') window.location.replace('/staff'); }, [blocked, path]);
  if (path === '/book') return children;
  if (!user) return <Login onDone={signIn}/>;
  const nav = staff ? [['staff', '📋 My dashboard'], ['pos', '🍴 Restaurant and bar POS'], ['bills', '🧾 Bills']] : NAV;
  return <div className="app"><aside><Logo/>
    {nav.map(([h, l]) => <Link key={h} href={'/' + h} className={path === '/' + h ? 'on' : ''}>{l}</Link>)}
    {!staff && <a href="/book" target="_blank">🌐 Online booking</a>}
    <button onClick={out}>Log out</button></aside>{staff && <Notice me={user.id}/>}<main>{blocked ? null : children}</main></div>;
}
