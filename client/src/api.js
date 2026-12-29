export async function api(path, method = 'GET', body) {
  const token = sessionStorage.getItem('re_token');
  const res = await fetch('/api/' + path, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) }, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) { sessionStorage.clear(); location.reload(); }
  if (!res.ok) throw new Error(data.error || 'Server not reachable. Check that npm run dev is running.');
  return data;
}
export const day = d => new Date(d).toLocaleDateString('en-IN');
