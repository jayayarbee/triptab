import { redirect } from "next/navigation";
import { configured, getSession } from "../../lib/server-session.js";
import { OwnerLogin } from "../../components/owner-login.jsx";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getSession()) redirect("/");
  return <main className="shell owner-login-shell"><OwnerLogin configured={configured()} /></main>;
}
