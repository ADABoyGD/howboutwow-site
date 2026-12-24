import type { Metadata } from "next";
import { Oswald, Source_Sans_3 } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const display = Oswald({ subsets: ["latin"], variable: "--font-display" });
const body = Source_Sans_3({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "How Bout Wow",
  description: "How Bout Wow is a Dallas Cowboys podcast. Play howbout20-0, the Cowboys-only 20-0 roster game.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${body.variable}`}>
        <header className="site-header">
          <Link className="brand" href="/">HOW BOUT WOW</Link>
          <nav className="nav">
            <Link href="/">Home</Link>
            <Link href="/howbout20-0">howbout20-0</Link>
          </nav>
        </header>
        {children}
        <footer className="site-footer">
          <p>
            Unofficial fan game. Not affiliated with the Dallas Cowboys, the NFL, or the NFL Players Association.
            How Bout Wow is a Cowboys podcast. Historical season lines are used for a fan game. howboutwow.com
          </p>
        </footer>
      </body>
    </html>
  );
}
