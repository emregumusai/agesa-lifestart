"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import SwipeCard, { type SwipeCardHandle } from "@/components/SwipeCard";
import { fetchScenarios, fetchInvestmentRates } from "@/lib/data";
import { calculateRiskLevel, resolveLockedFund, RISK_LABELS, FUND_LABELS } from "@/lib/riskScoring";
import { useAppStore } from "@/store/useAppStore";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import type { Scenario } from "@/types";

type Phase = "loading" | "cards" | "result";

export default function OnboardingPage() {
  const router = useRouter();
  const { setRiskProfile, completeOnboarding } = useAppStore();

  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [riskSwipeCount, setRiskSwipeCount] = useState(0);
  const [phase, setPhase] = useState<Phase>("loading");
  const [resultProfile, setResultProfile] = useState<"low" | "medium" | "high" | null>(null);

  // Programatik swipe ref — butonlardan SwipeCard'a erişim
  const cardRef = useRef<SwipeCardHandle>(null);

  useEffect(() => {
    fetchScenarios()
      .then((data) => {
        setScenarios(data);
        setPhase("cards");
      })
      .catch(console.error);
  }, []);

  const handleSwipe = (direction: "right" | "left") => {
    const card = scenarios[currentIndex];
    const isRiskSwipe =
      (direction === "right" && card.right_adds_risk) ||
      (direction === "left" && !card.right_adds_risk);

    const newRiskCount = isRiskSwipe ? riskSwipeCount + 1 : riskSwipeCount;
    const nextIndex = currentIndex + 1;

    if (nextIndex >= scenarios.length) {
      // Tüm kartlar bitti — profil hesapla
      const level = calculateRiskLevel(newRiskCount, scenarios.length);
      setResultProfile(level);

      // Fon bilgisini asenkron olarak al ve store'a yaz
      fetchInvestmentRates().then((rates) => {
        const fund = resolveLockedFund(level, rates);
        setRiskProfile(level, fund);
        completeOnboarding();
      });

      setPhase("result");
    } else {
      setRiskSwipeCount(newRiskCount);
      setCurrentIndex(nextIndex);
    }
  };

  const progressPct = scenarios.length
    ? Math.round((currentIndex / scenarios.length) * 100)
    : 0;

  if (phase === "loading") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 gap-4">
        <Skeleton className="h-[420px] w-full max-w-sm rounded-3xl" />
        <Skeleton className="h-3 w-full max-w-sm rounded-full" />
      </div>
    );
  }

  if (phase === "result" && resultProfile) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 22 }}
          className="w-full max-w-sm flex flex-col items-center gap-6 text-center"
        >
          <motion.div
            animate={{ rotate: [0, -10, 10, -10, 0] }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="text-7xl"
          >
            {resultProfile === "low" ? "🛡️" : resultProfile === "medium" ? "⚖️" : "🚀"}
          </motion.div>

          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-primary/80 mb-1">
              Risk Profilin
            </p>
            <h1 className="text-3xl font-bold text-gradient">
              {RISK_LABELS[resultProfile]}
            </h1>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="w-full glass-card p-5"
          >
            <p className="text-xs text-muted-foreground mb-1">Senin için kilitlenen fon</p>
            <p className="text-xl font-bold text-primary">{FUND_LABELS[resultProfile]}</p>
            <p className="text-sm text-muted-foreground mt-2">
              {resultProfile === "low" && "İstikrarlı, düşük dalgalanmalı bir birikim yolu. Güvenli adımlarla hedefe."}
              {resultProfile === "medium" && "Risk ve getiri arasında dengeleyici bir yaklaşım. Akıllı büyüme."}
              {resultProfile === "high" && "Yüksek getiri potansiyeli. Dalgalanmalara hazırsın, büyük hedeflere koş!"}
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="flex items-center gap-2 text-sm text-emerald-400 font-medium glass rounded-xl px-4 py-2.5 w-full justify-center border-emerald-500/30"
          >
            <span>🎁</span>
            <span>Yatırdığın her tutara %20 devlet katkısı!</span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="w-full"
          >
            <Button
              className="w-full h-12 text-base font-semibold rounded-2xl gradient-primary border-0 shadow-lg shadow-primary/30"
              onClick={() => router.push("/invest-track")}
            >
              Hayalimi Belirle 🎯
            </Button>
          </motion.div>
        </motion.div>
      </div>
    );
  }

  // Kart aşaması
  const visibleCard = scenarios[currentIndex];
  const nextCard = scenarios[currentIndex + 1];

  return (
    <div className="min-h-screen flex flex-col p-6 max-w-sm mx-auto">
      {/* Üst bilgi */}
      <div className="pt-4 pb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary/80 mb-1">
          Risk Profili Oluşturuluyor
        </p>
        <h1 className="text-xl font-bold">Sen nasıl bir yatırımcısın?</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Kartları sürükle ya da alttaki butonları kullan. Doğru/yanlış yok!
        </p>
      </div>

      {/* İlerleme çubuğu */}
      <div className="w-full h-1.5 bg-muted rounded-full mb-6 overflow-hidden">
        <motion.div
          className="h-full gradient-primary rounded-full"
          animate={{ width: `${progressPct}%` }}
          transition={{ type: "spring", stiffness: 200, damping: 25 }}
        />
      </div>

      {/* Kart destesi */}
      <div className="relative flex-1" style={{ minHeight: 380 }}>
        <AnimatePresence>
          {nextCard && (
            <SwipeCard
              key={`bg-${currentIndex + 1}`}
              scenario={nextCard}
              onSwipe={() => {}}
              isTop={false}
            />
          )}
          {visibleCard && (
            <SwipeCard
              key={`card-${currentIndex}`}
              ref={cardRef}
              scenario={visibleCard}
              onSwipe={handleSwipe}
              isTop={true}
            />
          )}
        </AnimatePresence>
      </div>

      {/* Aksiyon butonları — büyük, aktif, erişilebilir */}
      <div className="flex items-center justify-center gap-6 mt-8 pb-4">
        {/* SOL — Temkinli */}
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.92 }}
          onClick={() => cardRef.current?.swipe("left")}
          className="flex flex-col items-center gap-2 group"
          aria-label="Temkinliyim — sola kaydır"
        >
          <div className="w-16 h-16 rounded-full border-2 border-rose-500 bg-rose-500/10 flex items-center justify-center text-3xl shadow-lg shadow-rose-500/20 group-hover:bg-rose-500/20 transition-colors">
            ❌
          </div>
          <span className="text-xs font-semibold text-rose-400">Temkinliyim</span>
        </motion.button>

        {/* Sayaç */}
        <div className="text-sm text-muted-foreground font-medium tabular-nums">
          {currentIndex + 1} / {scenarios.length}
        </div>

        {/* SAĞ — Risk Severim */}
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.92 }}
          onClick={() => cardRef.current?.swipe("right")}
          className="flex flex-col items-center gap-2 group"
          aria-label="Risk severim — sağa kaydır"
        >
          <div className="w-16 h-16 rounded-full border-2 border-emerald-500 bg-emerald-500/10 flex items-center justify-center text-3xl shadow-lg shadow-emerald-500/20 group-hover:bg-emerald-500/20 transition-colors">
            ✅
          </div>
          <span className="text-xs font-semibold text-emerald-400">Risk Severim</span>
        </motion.button>
      </div>
    </div>
  );
}
