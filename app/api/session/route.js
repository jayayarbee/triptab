import { configured, sameOrigin, setSession, supabase } from "../../../lib/server-session.js";

export async function POST(request) {
  if (!sameOrigin(request)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  if (!configured()) return Response.json({ error: "TripTab owner access is not configured." }, { status: 503 });
  try {
    const { email, password } = await request.json();
    if (typeof email !== "string" || typeof password !== "string" || email.length > 254 || password.length > 256) {
      return Response.json({ error: "Enter your email and password." }, { status: 400 });
    }
    const result = await supabase("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email, password }) });
    const session = await result.json();
    if (!result.ok || session.user?.id !== process.env.TRIPTAB_OWNER_ID || !session.access_token) {
      return Response.json({ error: "Sign-in failed. Check your owner account details." }, { status: 401 });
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
