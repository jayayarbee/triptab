import { GeistSans } from "geist/font/sans";
import "./globals.css";

export const metadata = {
  title: { default: "TripTab — Split trip expenses", template: "%s | TripTab" },
  description: "Track your trip expenses, turn notes into editable drafts with Gemini, and see who owes whom.",
};

export default function RootLayout({ children }) {
  return <html lang="en" className={GeistSans.variable}><body>{children}</body></html>;
}
