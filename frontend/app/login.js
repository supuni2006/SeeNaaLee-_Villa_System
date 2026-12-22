'use client';
import { useState } from 'react';
import { api } from './api';

export default function Login({ onDone }) {
  const [show, setShow] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    const f = Object.fromEntries(new FormData(e.target));
    try {
      const key = f.username.trim().toLowerCase() === 'admin' ? f.password : (await api('/login', f)).token;
      sessionStorage.setItem('key', key);
      onDone(await api('/me'));
    } catch (x) {
      sessionStorage.clear(); setBusy(false);
      setErr(x.message === 'Please log in again' ? 'Wrong username or password' : x.message);
    }
  }
  return <div className="signin"><form onSubmit={submit}>
    <img src="/logo.png" alt="" />
    <h1>SEENAALEE <span>VILLA</span></h1>
    <p className="tag">Stay, dine, celebrate</p>
    <h2>Welcome back</h2>
    <p className="muted">Sign in to your SeeNaaLee Villa account</p>
    <label htmlFor="u">Username</label>
    <div className="field"><i>👤</i><input id="u" name="username" autoComplete="username" required /></div>
    <label htmlFor="p">Password</label>
    <div className="field"><i>🔒</i><input id="p" name="password" type={show ? 'text' : 'password'} autoComplete="current-password" required />
      <button type="button" className="eye" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>{show ? '🙈' : '👁'}</button></div>
    <button className="go" disabled={busy}>{busy ? 'Signing in…' : 'Sign In'}</button>
    <p className="err" role="alert">{err}</p>
    <p className="muted">🔒 Accounts are created by your admin. Ask them for your username and password.</p>
  </form></div>;
}
