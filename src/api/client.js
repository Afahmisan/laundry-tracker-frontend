// Satu pembungkus Fetch API untuk seluruh aplikasi.
// Respons non-2xx dilempar sebagai ApiError { status, code, message, fields }.
export class ApiError extends Error {
  constructor(status, { code = 'UNKNOWN', message = 'Terjadi kesalahan', fields, ...extra } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields ?? {};
    this.extra = extra;
  }
}

// Dipanggil saat 401, mis. untuk mengarahkan ke /login (di-set oleh AuthProvider).
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

export async function api(path, { method = 'GET', body, query } = {}) {
  const url = new URL(`/api${path}`, window.location.origin);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
  }

  let res;
  try {
    res = await fetch(url, {
      method,
      credentials: 'include',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, { code: 'NETWORK_ERROR', message: 'Tidak bisa terhubung ke server. Cek internet.' });
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 401 && path !== '/auth/login' && path !== '/auth/me') onUnauthorized();
    throw new ApiError(res.status, data?.error);
  }
  return data;
}
