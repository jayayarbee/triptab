import { cookies } from "next/headers.js";

const cookieName = "triptab-session";
export function configured() {
  return Boolean(process.env.TRIPTAB_SUPABASE_URL && process.env.TRIPTAB_SUPABASE_KEY && process.env.TRIPTAB_OWNER_ID);
}

export async function supabase(path, { token, headers, ...options } = {}) {
  return fetch(new URL(path, process.env.TRIPTAB_SUPABASE_URL), {
    ...options, cache: "no-store", signal: AbortSignal.timeout(10000),
    headers: { apikey: process.env.TRIPTAB_SUPABASE_KEY, "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }), ...headers },
  });
}

export async function getSession() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!configured() || !token) return null;
  try {
    const response = await supabase("/auth/v1/user", { token });
    if (!response.ok) return null;
    const user = await response.json();
    return user.id === process.env.TRIPTAB_OWNER_ID ? { token, user } : null;
  } catch {
    return null;
  }
}

export function sameOrigin(request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  try { return Boolean(origin && host && new URL(origin).host === host); }
  catch { return false; }
}

export async function setSession(token, maxAge) {
  (await cookies()).set(cookieName, token, {
    httpOnly: true, sameSite: "strict", path: "/", maxAge,
    secure: Boolean(process.env.VERCEL) || process.env.TRIPTAB_SECURE_COOKIES === "true",
  });
}
