import { configured, sameOrigin, setSession, supabase } from "../../../lib/server-session.js";

export async function POST(request) {
  if (!sameOrigin(request)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  if (!configured()) return Response.json({ error: "TripTab sign-in is unavailable." }, { status: 503 });
  try {
    const { email, password } = await request.json();
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password || email.length > 254 || password.length > 256) {
      return Response.json({ error: "Enter your email and password." }, { status: 400 });
    }
    const result = await supabase("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email: email.trim(), password }) });
    const session = await result.json();
    if (result.status === 429) return Response.json({ error: "Too many sign-in attempts. Wait a minute and try again." }, { status: 429 });
    if (session.error_code === "email_not_confirmed") return Response.json({ error: "Confirm your email before signing in." }, { status: 403 });
    if (!result.ok || !session.user?.id || !session.access_token) {
      return Response.json({ error: "Sign-in failed. Check your email and password." }, { status: 401 });
    }
    await setSession(session.access_token, session.expires_in);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "The sign-in service is unavailable." }, { status: 503 });
  }
}

export async function DELETE(request) {
  if (!sameOrigin(request)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  await setSession("", 0);
  return Response.json({ ok: true });
}
