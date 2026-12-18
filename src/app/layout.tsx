import type { Metadata } from "next";
import Link from "next/link";
import ThemeSwitcher from "./components/ThemeSwitcher";
import { THEME_KEY } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "The Inquizitor · Pub Quiz", template: "%s · The Inquizitor" },
  description: "A pub quiz you can play any night of the week. Pick a round, grab a pen.",
};

const FONTS =
  "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..900;1,9..144,400..900&family=Libre+Franklin:wght@400..700&family=Caveat:wght@500..700&family=Cabin+Sketch:wght@400;700&display=swap";

// Applied before paint so the saved theme never flashes the default.
// A ?theme= link (pub, chalk, garden) wins over the saved one and is saved.
const themeScript = `try{var q=new URLSearchParams(location.search).get("theme"),k="${THEME_KEY}";if(/^(pub|chalk|garden)$/.test(q))localStorage.setItem(k,q);var t=localStorage.getItem(k);if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="pub" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href={FONTS} />
      </head>
      <body className="min-h-screen flex flex-col">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <header className="site-header">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
            <Link href="/" className="group flex items-baseline gap-3">
              <span className="masthead text-2xl sm:text-3xl">
                The <em className="font-black">Inquizitor</em>
              </span>
              <span className="hidden text-xs font-semibold uppercase tracking-[0.2em] opacity-90 md:inline">
                Pub quiz · Open every night
              </span>
            </Link>
            <ThemeSwitcher />
          </div>
        </header>
        <main id="main" tabIndex={-1} className="w-full flex-1 px-4 py-8 sm:px-6 sm:py-12 focus:outline-none">{children}</main>
        <footer className="site-footer border-t border-on-bg/10 px-4 py-6 text-center text-sm text-on-bg-muted">
          Phones face down. No googling. The quizmaster&apos;s decision is final.
        </footer>
      </body>
    </html>
  );
}
