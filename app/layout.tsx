import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import BottomNav from "@/components/BottomNav";
import DemoUserSelector from "@/components/DemoUserSelector";
import FinanceCoach from "@/components/FinanceCoach";
import StreakBanner from "@/components/StreakBanner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AgeSA LifeStart — Küsüratları Yuvarla, Hayalini Yaşa",
  description:
    "Küçük tasarruflarla büyük hayallere ulaş. AgeSA BES entegrasyonuyla geleceğini inşa et.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {/* Demo kullanıcı seçici — sağ üst, jüri demosu için */}
        <DemoUserSelector />
        {/* Günlük seri banner */}
        <StreakBanner />
        {/* Sayfa içeriği */}
        <main className="flex-1 pb-20">{children}</main>
        {/* Alt navigasyon */}
        <BottomNav />
        {/* Finans Koçu FAB */}
        <FinanceCoach />
        {/* Bildirimler */}
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
