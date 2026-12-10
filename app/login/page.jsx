import { redirect } from "next/navigation";
import { configured, getSession } from "../../lib/server-session.js";
import { AccountForm } from "../../components/account-form.jsx";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getSession()) redirect("/");
  return <main className="shell owner-login-shell"><AccountForm configured={configured()} /></main>;
}
