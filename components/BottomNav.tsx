"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Home, TrendingUp, Wallet, GraduationCap } from "lucide-react";

const tabs = [
  { href: "/onboarding", label: "Başla", icon: Home },
  { href: "/invest-track", label: "Hayalmetre", icon: TrendingUp },
  { href: "/act-track", label: "Yüzleş", icon: Wallet },
  { href: "/learn-track", label: "Öğren", icon: GraduationCap },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 glass border-t border-white/10 shadow-2xl shadow-black/40">
      <div className="flex h-16 items-center justify-around max-w-lg mx-auto px-2">
        {tabs.map(({ href, label, icon: Icon }) => {
          const isActive = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className="flex flex-col items-center gap-0.5 flex-1 py-2 relative"
            >
              {isActive && (
                <motion.div
                  layoutId="nav-indicator"
                  className="absolute -top-px left-2 right-2 h-0.5 rounded-full"
                  style={{ background: "linear-gradient(90deg, oklch(0.558 0.252 280), oklch(0.42 0.19 305))" }}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              {isActive ? (
                <div className="relative">
                  <div className="absolute inset-0 rounded-lg gradient-primary opacity-20 blur-sm" />
                  <Icon className="h-5 w-5 relative text-primary drop-shadow-[0_0_8px_oklch(0.558_0.252_280)]" />
                </div>
              ) : (
                <Icon className="h-5 w-5 text-muted-foreground" />
              )}
              <span
                className={`text-[10px] font-medium transition-colors ${
                  isActive ? "text-primary" : "text-muted-foreground"
                }`}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
