const URL_ = process.env.NEXT_PUBLIC_API || 'http://localhost:8000';
export async function api(path, body) {
  const r = await fetch(URL_ + path, { method: body ? 'POST' : 'GET', cache: 'no-store',
    headers: { 'Content-Type': 'application/json', 'X-Key': sessionStorage.getItem('key') || '' },
    body: body && JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok) throw new Error(typeof j.detail === 'string' ? j.detail : 'Check the form and try again');
  return j;
}
