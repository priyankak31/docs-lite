export async function api(userId, method, path, body) {
  const isForm = body instanceof FormData;
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(userId && { 'X-User-Id': userId }),
        ...(body && !isForm && { 'Content-Type': 'application/json' }),
      },
      body: isForm ? body : body && JSON.stringify(body),
    });
  } catch {
    throw new Error('Cannot reach the server');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    const error = new Error(data?.error ?? `Request failed (${res.status})`);
    error.status = res.status;
    throw error;
  }
  return data;
}
