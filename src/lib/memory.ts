export async function queryIdentity(type: string, id: string) {
  const res = await fetch(`/api/memory/${encodeURIComponent(type)}/${encodeURIComponent(id)}`);
  if (!res.ok) {
    let message = `Request failed with ${res.status}`;
    try {
      const payload = await res.json();
      if (payload?.error) message = `${message}: ${payload.error}`;
    } catch {}
    throw new Error(message);
  }
  return res.json();
}

