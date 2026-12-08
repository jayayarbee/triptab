import { GeistSans } from "geist/font/sans";
import { Footer, Header } from "../components/chrome.jsx";
import { TripProvider } from "../components/trip-context.jsx";
import "./globals.css";

export const metadata = {
  title: { default: "TripTab — Split trip expenses", template: "%s | TripTab" },
  description: "Track your trip expenses, turn notes into editable drafts with Gemini, and see who owes whom.",
};

export default function RootLayout({ children }) {
  return <html lang="en" className={GeistSans.variable}><body><TripProvider><Header /><main id="content" className="shell main-shell">{children}</main><Footer /></TripProvider></body></html>;
}
