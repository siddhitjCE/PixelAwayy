import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/ui/ThemeProvider";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Pixel Away",
  description: "A quiet, turn-by-turn shared pixel art sheet for two.",
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('pixelaway:theme');if(t==='linen'||t==='mist'||t==='dusk'||t==='yuletide'||t==='lakeside'){document.documentElement.dataset.theme=t;}else{document.documentElement.dataset.theme='linen';}}catch(e){document.documentElement.dataset.theme='linen';}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] antialiased selection:bg-[var(--accent-warm)]/20">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
