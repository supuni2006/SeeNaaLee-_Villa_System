'use client';
import { useEffect, useState } from 'react';
import { api } from './api';
export default function Dashboard() {
  const [d, setD] = useState();
  useEffect(() => { const load = () => api('/dashboard').then(setD); load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, []);
  if (!d) return <p>Loading…</p>;
  const max = Math.max(4, ...d.chart.flatMap(c => [c.bookings, c.walkins]));
  const line = k => d.chart.map((c, i) => `${20 + i * 90},${180 - c[k] / max * 160}`).join(' ');
  return <><h1>Dashboard</h1><div className="stats">
    {[['🛏','Rooms',d.rooms,`Available: ${d.available}`,'#3e6381'],['🍴','Restaurant',d.covers,"Today's covers",'#379873'],['🍸','Bar',d.bar,"Today's orders",'#2f4f6b'],['📅','Events',d.events,'Next 7 days','#2b7a5c']].map(([i,t,n,s,c]) =>
      <div key={t} style={{ background: c }}><i>{i}</i><span>{t}<b>{n}</b>{s}</span></div>)}</div>
    <div className="two"><section className="card"><h2>Booking overview</h2><p><em style={{color:'#3e6381'}}>● Room bookings</em> <em style={{color:'#379873'}}>● Walk-ins</em></p>
      <svg viewBox="0 0 580 205"><polyline points={line('bookings')} fill="none" stroke="#3e6381" strokeWidth="3"/><polyline points={line('walkins')} fill="none" stroke="#379873" strokeWidth="3"/>
      {d.chart.map((c, i) => <text key={i} x={8 + i * 90} y="200" fontSize="12">{c.day}</text>)}</svg></section>
    <section className="card"><h2>Today’s activity</h2>{d.activity.map(([t, s], i) => <p className="row" key={i}>{s}<small>{t.replace('T', ' ')}</small></p>)}</section></div></>;
}
