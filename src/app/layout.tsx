import type { Metadata, Viewport } from "next";
import { Newsreader, Noto_Sans_JP, Noto_Serif_JP, Outfit } from "next/font/google";
import { basePath } from "@/lib/base-path";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-newsreader",
});

const notoSans = Noto_Sans_JP({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  variable: "--font-noto-sans",
  display: "swap",
  preload: false,
});

const notoSerif = Noto_Serif_JP({
  weight: ["500", "600"],
  subsets: ["latin"],
  variable: "--font-noto-serif",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: "Radikan",
    template: "%s · Radikan",
  },
  description: "Dix-sept kanji, lus par leurs pièces. Le radical est marqué en rouge.",
  applicationName: "Radikan",
  appleWebApp: {
    capable: true,
    title: "Radikan",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: `${basePath}/icon-192.png`, sizes: "192x192", type: "image/png" },
      { url: `${basePath}/icon-512.png`, sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: `${basePath}/apple-touch-icon.png`, sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f3efe6",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${outfit.variable} ${newsreader.variable} ${notoSans.variable} ${notoSerif.variable}`}
    >
      <body className="antialiased">
        <div className="mx-auto min-h-dvh w-full max-w-[430px] bg-paper md:shadow-[0_24px_60px_rgba(40,30,20,0.16)]">
          {children}
        </div>
      </body>
    </html>
  );
}
