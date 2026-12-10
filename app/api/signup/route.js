import { configured, sameOrigin, setSession, supabase } from "../../../lib/server-session.js";

export async function POST(request) {
  if (!sameOrigin(request)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  if (!configured()) return Response.json({ error: "TripTab registration is unavailable." }, { status: 503 });

  let email;
  let password;
  try {
    const raw = await request.text();
    if (raw.length > 3500) return Response.json({ error: "Registration request is too large." }, { status: 413 });
    const input = JSON.parse(raw);
    email = typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";
    password = input?.password;
  } catch {
    return Response.json({ error: "Enter an email address and password." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || typeof password !== "string" || password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    return Response.json({ error: "Enter a valid email and a password between 8 characters and 72 bytes." }, { status: 400 });
  }

  try {
    const redirect = new URL("/login", request.headers.get("origin"));
    const path = "/auth/v1/signup?" + new URLSearchParams({ redirect_to: redirect.href });
    const response = await supabase(path, { method: "POST", body: JSON.stringify({ email, password }) });
    const result = await response.json();
    if (response.status === 429) return Response.json({ error: "Too many registration attempts. Wait and try again." }, { status: 429 });
    if (["email_address_not_authorized", "signup_disabled"].includes(result.error_code)) {
      return Response.json({ error: "Registration is temporarily unavailable." }, { status: 503 });
    }
    if (!response.ok && result.error_code !== "user_already_exists") {
      const error = result.error_code === "weak_password" ? "Choose a stronger password." : "Could not create the account. Try again.";
      return Response.json({ error }, { status: response.status < 500 ? 400 : 502 });
    }
    if (result.user?.id && result.access_token) {
      await setSession(result.access_token, result.expires_in);
      return Response.json({ signedIn: true }, { status: 201 });
    }
    return Response.json({ signedIn: false }, { status: 202 });
  } catch {
    return Response.json({ error: "The registration service is unavailable." }, { status: 503 });
  }
}
