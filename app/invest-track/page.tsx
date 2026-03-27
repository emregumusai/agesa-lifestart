"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/store/useAppStore";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { formatTL } from "@/lib/rounding";
import { RISK_LABELS, FUND_LABELS } from "@/lib/riskScoring";
import { fetchInvestmentRates } from "@/lib/data";

type Tab = "setup" | "progress";

export default function InvestTrackPage() {
  const router = useRouter();
  const {
    goal,
    setGoal,
    savedAmount,
    addSavedAmount,
    roundedTotal,
    lockedFund,
    riskProfile,
    onboardingCompleted,
  } = useAppStore();

  const [tab, setTab] = useState<Tab>(goal ? "progress" : "setup");

  // Setup form
  const [goalName, setGoalName] = useState(goal?.name ?? "");
  const [targetAmount, setTargetAmount] = useState(goal?.targetAmount?.toString() ?? "");
  const [imageBase64, setImageBase64] = useState<string | null>(goal?.imageBase64 ?? null);

  // AI mesajı
  const [aiMessage, setAiMessage] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [savedMonths, setSavedMonths] = useState(0);

  // Slider simülasyon state'leri
  const [monthlyContribution, setMonthlyContribution] = useState(500);
  const [simYears, setSimYears] = useState(10);
  const [simAiMsg, setSimAiMsg] = useState<string | null>(null);
  const [simAiLoading, setSimAiLoading] = useState(false);
  const [multiplier, setMultiplier] = useState(1.42); // default medium
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Onboarding kontrolü
  useEffect(() => {
    if (!onboardingCompleted) {
      router.replace("/onboarding");
    }
  }, [onboardingCompleted, router]);

  // Multiplier'ı riskProfile'dan yükle
  useEffect(() => {
    fetchInvestmentRates().then((rates) => {
      const key = riskProfile === "low" ? "low_risk" : riskProfile === "high" ? "high_risk" : "medium_risk";
      setMultiplier(rates[key]?.multiplier ?? 1.42);
    }).catch(() => {});
  }, [riskProfile]);

  // Slider değişince debounce ile AI çağır
  const fetchSimAI = useCallback(async (contrib: number, years: number, total: number) => {
    setSimAiLoading(true);
    try {
      const res = await fetch("/api/simulate-future", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          monthlyContribution: contrib,
          years,
          totalAmount: total,
          riskProfile: riskProfile ?? "medium",
        }),
      });
      const data = await res.json();
      setSimAiMsg(data.message);
    } catch {
      setSimAiMsg("Bileşik getiri büyüsü başlıyor! Her ay biraz daha yap, sonuç seni şaşırtacak. 💫");
    } finally {
      setSimAiLoading(false);
    }
  }, [riskProfile]);

  useEffect(() => {
    const totalSim = monthlyContribution * 12 * simYears * multiplier * 1.25;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchSimAI(monthlyContribution, simYears, totalSim);
    }, 1000);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [monthlyContribution, simYears, multiplier, fetchSimAI]);

  const fileRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Lütfen bir görsel dosyası seç (PNG, JPG, vb.)");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImageBase64(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSetGoal = () => {
    const amount = parseFloat(targetAmount.replace(/\./g, "").replace(",", "."));
    if (!goalName.trim()) {
      toast.error("Hayalinin bir adı olmalı!");
      return;
    }
    if (isNaN(amount) || amount <= 0) {
      toast.error("Geçerli bir hedef tutar gir.");
      return;
    }
    setGoal({ name: goalName.trim(), targetAmount: amount, imageBase64 });
    setTab("progress");
    toast.success(`"${goalName.trim()}" hedefi kaydedildi! 🎯`);
  };

  const handleQuickAdd = async (amount: number) => {
    addSavedAmount(amount);
    toast.success(`${formatTL(amount)} eklendi! Hayalmetre doldu biraz daha. 🚀`);
    await fetchAIMessage(savedAmount + amount);
  };

  const handleAddRounding = async () => {
    if (roundedTotal <= 0) {
      toast.info("Henüz yuvarlanan küsürat yok. Act Track'e git!");
      return;
    }
    addSavedAmount(0); // roundedTotal zaten addRoundedAmount ile eklendi, burada sadece AI tetikliyoruz
    toast.success(`${formatTL(roundedTotal)} küsürat Hayalmetre'ye eklendi! ✨`);
    await fetchAIMessage(savedAmount);
  };

  const fetchAIMessage = async (currentSaved: number) => {
    if (!goal || !lockedFund) return;
    setAiLoading(true);
    try {
      const res = await fetch("/api/simulate-future", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goalName: goal.name,
          targetAmount: goal.targetAmount,
          savedAmount: currentSaved,
          riskProfile,
          annualReturnPct: lockedFund.annual_return_avg_pct,
          stateContribution: lockedFund.state_contribution,
        }),
      });
      const data = await res.json();
      setAiMessage(data.message);
      setSavedMonths(data.savedMonths ?? 0);
    } catch {
      setAiMessage("Harika ilerliyorsun! BES katkılarınla hedefe çok daha hızlı ulaşacaksın! 💪");
    } finally {
      setAiLoading(false);
    }
  };

  const progressPct = goal
    ? Math.min(100, Math.round((savedAmount / goal.targetAmount) * 100))
    : 0;

  if (!onboardingCompleted) return null;

  return (
    <div className="min-h-screen flex flex-col max-w-sm mx-auto p-6">
      {/* Başlık */}
      <div className="pt-4 pb-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary/70 mb-1">
          Hayalmetre
        </p>
        <h1 className="text-xl font-bold">Hayalini Görsel Yap</h1>
        {lockedFund && riskProfile && (
          <p className="text-xs text-muted-foreground mt-1">
            🔒 {FUND_LABELS[riskProfile]} · %{lockedFund.annual_return_avg_pct} yıllık getiri
          </p>
        )}
      </div>

      {/* Tab */}
      <div className="flex rounded-xl border p-1 mb-6 bg-muted/30">
        {(["setup", "progress"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 text-sm font-medium py-1.5 rounded-lg transition-all ${
              tab === t ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"
            }`}
          >
            {t === "setup" ? "🎯 Hedef Kur" : "📊 İlerleme"}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {tab === "setup" ? (
          <motion.div
            key="setup"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="flex flex-col gap-5"
          >
            {/* Görsel yükleme */}
            <div
              onClick={() => fileRef.current?.click()}
              className="relative h-44 rounded-2xl border-2 border-dashed border-muted-foreground/30 flex items-center justify-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors overflow-hidden"
            >
              {imageBase64 ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageBase64}
                  alt="Hedef görseli"
                  className="absolute inset-0 w-full h-full object-cover rounded-2xl"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                  <span className="text-4xl">📸</span>
                  <p className="text-sm font-medium">Hayalinin görselini yükle</p>
                  <p className="text-xs">PNG, JPG, WEBP</p>
                </div>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageUpload}
              />
            </div>

            {/* Hedef adı */}
            <div>
              <label className="text-sm font-medium mb-1.5 block">Hayalinin adı</label>
              <input
                type="text"
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
                placeholder="Örn: Kırmızı Vespa, MacBook Pro, Tatil..."
                className="w-full rounded-xl border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Hedef tutar */}
            <div>
              <label className="text-sm font-medium mb-1.5 block">Hedef tutar (TL)</label>
              <input
                type="number"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder="Örn: 150000"
                min="1"
                className="w-full rounded-xl border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <Button
              className="w-full h-12 text-base font-semibold rounded-2xl"
              onClick={handleSetGoal}
            >
              Hayalimi Kilitle 🔒
            </Button>
          </motion.div>
        ) : (
          <motion.div
            key="progress"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex flex-col gap-5"
          >
            {!goal ? (
              <div className="text-center py-12 text-muted-foreground">
                <p className="text-4xl mb-3">🎯</p>
                <p className="font-medium">Henüz bir hedef belirlemedin.</p>
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => setTab("setup")}
                >
                  Hedef Kur
                </Button>
              </div>
            ) : (
              <>
                {/* Hedef görseli ve adı */}
                <div className="flex items-center gap-3 rounded-2xl border bg-card p-4">
                  <div className="h-14 w-14 rounded-xl overflow-hidden bg-muted flex items-center justify-center shrink-0">
                    {goal.imageBase64 ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={goal.imageBase64}
                        alt={goal.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-2xl">🎯</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold truncate">{goal.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatTL(savedAmount)} / {formatTL(goal.targetAmount)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-primary">{progressPct}%</p>
                  </div>
                </div>

                {/* Progress bar + görsel */}
                <div className="rounded-2xl border bg-card p-5">
                  <p className="text-xs text-muted-foreground mb-3 font-medium">Hayalmetre</p>
                  <div className="relative">
                    <Progress value={progressPct} className="h-4 rounded-full" />
                    {/* Ucundaki görsel */}
                    <motion.div
                      className="absolute top-1/2 -translate-y-1/2 pointer-events-none"
                      animate={{ left: `${Math.max(progressPct - 4, 0)}%` }}
                      transition={{ type: "spring", stiffness: 150, damping: 20 }}
                    >
                      <div className="h-10 w-10 rounded-full border-2 border-primary bg-background overflow-hidden shadow-md -ml-5">
                        {goal.imageBase64 ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={goal.imageBase64}
                            alt={goal.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="flex items-center justify-center h-full text-lg">🎯</span>
                        )}
                      </div>
                    </motion.div>
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground mt-3">
                    <span>0 TL</span>
                    <span>{formatTL(goal.targetAmount)}</span>
                  </div>
                </div>

                {/* Hızlı birikim butonları */}
                <div>
                  <p className="text-sm font-medium mb-2">Demo: Birikim Ekle</p>
                  <div className="grid grid-cols-3 gap-2">
                    {[100, 500, 1000].map((amount) => (
                      <button
                        key={amount}
                        onClick={() => handleQuickAdd(amount)}
                        className="rounded-xl border bg-muted/30 py-2.5 text-sm font-medium hover:bg-primary hover:text-primary-foreground transition-colors"
                      >
                        +{formatTL(amount)}
                      </button>
                    ))}
                  </div>
                  {roundedTotal > 0 && (
                    <button
                      onClick={handleAddRounding}
                      className="w-full mt-2 rounded-xl border border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 py-2.5 text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 transition-colors"
                    >
                      ✨ +{formatTL(roundedTotal)} Küsürat Ekle
                    </button>
                  )}
                </div>

                {/* AI mesajı */}
                <AnimatePresence>
                  {aiLoading && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                    >
                      <Skeleton className="h-20 w-full rounded-2xl" />
                    </motion.div>
                  )}
                  {aiMessage && !aiLoading && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="rounded-2xl border bg-primary/5 border-primary/20 p-4"
                    >
                      <div className="flex items-start gap-2">
                        <span className="text-lg shrink-0">🤖</span>
                        <div>
                          <p className="text-xs font-semibold text-primary mb-1">AgeSA Koçu</p>
                          <p className="text-sm leading-relaxed">{aiMessage}</p>
                          {savedMonths > 0 && (
                            <p className="text-xs text-emerald-600 font-semibold mt-2">
                              🏁 BES katkısıyla hedefe {savedMonths} ay daha erken ulaşacaksın!
                            </p>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* AI mesaj tetikle */}
                {!aiMessage && !aiLoading && (
                  <Button
                    variant="outline"
                    className="w-full border-primary/30 hover:bg-primary/10"
                    onClick={() => fetchAIMessage(savedAmount)}
                  >
                    🤖 Koçtan Motivasyon Al
                  </Button>
                )}

                {/* Slider Simülasyon Bölümü */}
                <div className="glass-card p-5 flex flex-col gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-primary/80 mb-1">
                      Gelecek Simülasyonu
                    </p>
                    <p className="text-sm text-muted-foreground">Slider'ı sürükle, tahmini birikimini gör</p>
                  </div>

                  {/* Aylık katkı slider */}
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="font-medium">Aylık Katkı Payı</span>
                      <span className="font-bold text-primary">{formatTL(monthlyContribution)}</span>
                    </div>
                    <Slider
                      min={100}
                      max={5000}
                      step={100}
                      value={[monthlyContribution]}
                      onValueChange={(v) => setMonthlyContribution(Array.isArray(v) ? v[0] : v as number)}
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground mt-1">
                      <span>100 TL</span><span>5.000 TL</span>
                    </div>
                  </div>

                  {/* Yıl slider */}
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="font-medium">Süre</span>
                      <span className="font-bold text-primary">{simYears} Yıl</span>
                    </div>
                    <Slider
                      min={1}
                      max={30}
                      step={1}
                      value={[simYears]}
                      onValueChange={(v) => setSimYears(Array.isArray(v) ? v[0] : v as number)}
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground mt-1">
                      <span>1 Yıl</span><span>30 Yıl</span>
                    </div>
                  </div>

                  {/* Hesaplama sonucu */}
                  <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-center">
                    <p className="text-xs text-muted-foreground mb-1">Tahmini Toplam Birikim (BES + Devlet Katkısı)</p>
                    <p className="text-2xl font-bold text-gradient">
                      {formatTL(Math.round(monthlyContribution * 12 * simYears * multiplier * 1.25))}
                    </p>
                  </div>

                  {/* Slider AI mesajı */}
                  <AnimatePresence mode="wait">
                    {simAiLoading && (
                      <motion.div
                        key="sim-loading"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center gap-2 text-sm text-muted-foreground"
                      >
                        <span className="animate-pulse">🤖</span>
                        <span className="animate-pulse">Hesaplanıyor...</span>
                      </motion.div>
                    )}
                    {simAiMsg && !simAiLoading && (
                      <motion.div
                        key="sim-msg"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="flex items-start gap-2 text-sm"
                      >
                        <span className="shrink-0 mt-0.5">✨</span>
                        <p className="text-muted-foreground leading-relaxed">{simAiMsg}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
