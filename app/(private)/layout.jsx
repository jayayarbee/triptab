import { redirect } from "next/navigation";
import { Header, Footer } from "../../components/chrome.jsx";
import { TripProvider } from "../../components/trip-context.jsx";
import { getSession } from "../../lib/server-session.js";

export default async function PrivateLayout({ children }) {
  if (!await getSession()) redirect("/login");
  return <TripProvider><Header /><main id="content" className="shell main-shell">{children}</main><Footer /></TripProvider>;
}
