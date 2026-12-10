import Link from "next/link";
import { DemoTripProvider } from "../../components/trip-context.jsx";

export const metadata = { title: "Interactive demo" };

export default function DemoLayout({ children }) {
  return <DemoTripProvider>
    <header className="topbar"><a className="skip" href="#content">Skip to content</a><div className="shell nav-shell">
      <Link href="/demo" aria-label="TripTab demo home"><img src="/triptab-logo.svg" width="130" height="40" alt="TripTab" /></Link>
      <Link className="button secondary" href="/login">Owner sign in</Link>
    </div></header>
    <main id="content" className="shell main-shell">
      <p className="notice mb-4">Interactive demo · Sample trip with changes saved in this tab.</p>
      {children}
    </main>
  </DemoTripProvider>;
}
