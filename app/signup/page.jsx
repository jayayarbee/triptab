import { redirect } from "next/navigation";
import { AccountForm } from "../../components/account-form.jsx";
import { configured, getSession } from "../../lib/server-session.js";

export const metadata = { title: "Create an account" };

export default async function SignupPage() {
  if (await getSession()) redirect("/");
  return <main className="shell owner-login-shell"><AccountForm configured={configured()} signup /></main>;
}
