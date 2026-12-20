import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "bip — Аналитика 9:16 трафика со всех платформ",
  description:
    "Единый дашборд для арбитражников и контент-мейкеров: YouTube Shorts, TikTok, Instagram Reels, VK Клипы, Snapchat Spotlight, Likee и Rutube Shorts.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru" className="dark">
      <body className="min-h-screen bg-[#09090b] text-zinc-100 selection:bg-violet-500/30 selection:text-violet-200">
        {children}
      </body>
    </html>
  );
}
