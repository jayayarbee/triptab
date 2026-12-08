import { redirect } from "next/navigation";
import { SignOut } from "../../../components/chrome.jsx";
import { getSession } from "../../../lib/server-session.js";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  return <>
    <div className="page-heading"><h1>Settings</h1></div>
    <section className="panel content-panel stack login-panel account-panel">
      <div><h2>Account</h2><p className="hint">{session.user.email}</p></div>
      <SignOut />
    </section>
  </>;
}
