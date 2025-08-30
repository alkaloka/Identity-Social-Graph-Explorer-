import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ThemeToggle from "../components/ThemeToggle";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Memory API Demo",
  description: "Query social + identity graphs via a server-side proxy",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        <header className="site-header">
          <div className="container header-inner">
            <a className="brand" href="/">Memory API Demo</a>
            <nav className="nav">
              <a className="nav-link" href="https://api.memoryproto.co/docs" target="_blank" rel="noreferrer">Docs</a>
              <ThemeToggle />
            </nav>
          </div>
        </header>
        <div className="site-main">
          {children}
        </div>
        <footer className="site-footer">
          <div className="container footer-inner">
            <span>Powered by Memory API</span>
            <a className="nav-link" href="https://memoryproto.co" target="_blank" rel="noreferrer">memoryproto.co</a>
          </div>
        </footer>
      </body>
    </html>
  );
}
