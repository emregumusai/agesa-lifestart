"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/store/useAppStore";
import { fetchSpendings, fetchTriggers } from "@/lib/data";
import { getRoundingDiff, formatTL } from "@/lib/rounding";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import type { Spending, TriggerData } from "@/types";

interface AICards {
  profil_yorumu: string;
  limit_uyarisi: string;
  gunluk_gorev: string;
  yuvarlama_mesaji: string;
}

export default function ActTrackPage() {
  const { demoUserId, riskProfile, addRoundedAmount } = useAppStore();

  const [spendings, setSpendings] = useState<Spending[]>([]);
  const [trigger, setTrigger] = useState<TriggerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [aiCards, setAiCards] = useState<AICards | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [insurAlert, setInsurAlert] = useState(false);
  const [insurDismissed, setInsurDismissed] = useState(false);
  const [roundingTransferred, setRoundingTransferred] = useState(false);

  useEffect(() => {
    Promise.all([fetchSpendings(), fetchTriggers()])
      .then(([spendData, triggerData]) => {
        const userSpendings = spendData[demoUserId] ?? spendData["U0001"] ?? [];
        setSpendings(userSpendings);
        setTrigger(triggerData[demoUserId] ?? triggerData["U0001"] ?? null);

        // Insurtech tetikleyici: 10.000 TL+ Elektronik harcaması var mı?
        const hasExpensiveTech = userSpendings.some(
          (s) => s.category === "Elektronik" && s.amount > 10000
        );
        if (hasExpensiveTech && !insurDismissed) {
          setTimeout(() => setInsurAlert(true), 800);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [demoUserId]); // eslint-disable-line react-hooks/exhaustive-deps

  const totalRounding = spendings.reduce((sum, s) => sum + getRoundingDiff(s.amount), 0);
  const discretionary = spendings.filter((s) => s.type === "discretionary");
  const essential = spendings.filter((s) => s.type === "essential");

  const handleTransferRounding = () => {
    if (roundingTransferred) {
      toast.info("Küsüratlar zaten Hayalmetre'ye aktarıldı!");
      return;
    }
    addRoundedAmount(totalRounding);
    setRoundingTransferred(true);
    toast.success(`${formatTL(totalRounding)} küsürat Hayalmetre'ye eklendi! 🎯`);
  };

  const fetchAIAnalysis = async () => {
    if (!spendings.length) return;
    setAiLoading(true);
    try {
      const res = await fetch("/api/analyze-spending", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spendings,
          triggerMessage: trigger?.trigger_message ?? "",
          riskProfile: riskProfile ?? "medium",
          totalRounding,
        }),
      });
      const data = await res.json();
      setAiCards(data);
    } catch {
      toast.error("AI şu an meşgul, birazdan tekrar dene.");
    } finally {
      setAiLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col p-6 gap-4 max-w-sm mx-auto">
        <Skeleton className="h-8 w-48 mt-4 bg-white/5" />
        <Skeleton className="h-24 w-full rounded-2xl bg-white/5" />
        <Skeleton className="h-48 w-full rounded-2xl bg-white/5" />
      </div>
    );
  }

  const AI_CARD_CONFIGS = [
    {
      key: "profil_yorumu" as keyof AICards,
      emoji: "👤",
      label: "Harcama Profili",
      color: "border-blue-500/20",
    },
    {
      key: "limit_uyarisi" as keyof AICards,
      emoji: "⚠️",
      label: "Limit Uyarısı",
      color: "border-amber-500/20",
    },
    {
      key: "gunluk_gorev" as keyof AICards,
      emoji: "✅",
      label: "Günlük Görev",
      color: "border-emerald-500/20",
    },
    {
      key: "yuvarlama_mesaji" as keyof AICards,
      emoji: "🪙",
      label: "Küsürat Gücü",
      color: "border-primary/20",
    },
  ];

  return (
    <>
      {/* Insurtech Alert Dialog */}
      <AlertDialog open={insurAlert} onOpenChange={setInsurAlert}>
        <AlertDialogContent className="max-w-sm mx-4 rounded-2xl glass-card border-white/10">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg">
              📱 Yeni telefonun hayırlı olsun!
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm leading-relaxed">
              Bu kadar değerli bir eşyayı korumasız taşıma! Aylık sadece{" "}
              <strong>40 TL</strong>&apos;ye (küsürat yuvarlamalarından karşılanabilir) tek tuşla{" "}
              <strong>AgeSA Parça Bazlı Ekran Sigortası</strong> yaptır. 🛡️
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setInsurDismissed(true);
                setInsurAlert(false);
              }}
            >
              Şimdi değil
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setInsurAlert(false);
                setInsurDismissed(true);
                toast.success("Harika seçim! AgeSA ekranını koruyor. 🛡️");
              }}
              className="bg-primary"
            >
              Evet, küsüratlarımla öde!
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="min-h-screen flex flex-col p-6 max-w-sm mx-auto gap-5">
        {/* Başlık */}
        <div className="pt-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary/70 mb-1">
            Günlük Yüzleşme
          </p>
          <h1 className="text-xl font-bold text-gradient">Bu Haftaki Harcamalarınla Yüzleş</h1>
        </div>

        {/* Trigger banner */}
        {trigger && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card border-amber-500/30 p-4"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-1">
              🔔 AgeSA Uyarısı
            </p>
            <p className="text-sm text-amber-200/90 leading-relaxed">
              {trigger.trigger_message}
            </p>
          </motion.div>
        )}

        {/* Küsürat özeti */}
        <div className="glass-card p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground mb-0.5">Birikmiş Küsürat</p>
            <p className="text-2xl font-bold text-primary">{formatTL(totalRounding)}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {spendings.length} harcama yuvarlandı
            </p>
          </div>
          <Button
            onClick={handleTransferRounding}
            disabled={roundingTransferred || totalRounding === 0}
            className="rounded-xl shrink-0"
            size="sm"
          >
            {roundingTransferred ? "✅ Aktarıldı" : "Hayalmetre'ye Aktar →"}
          </Button>
        </div>

        {/* Harcama listesi */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold">Bu Haftaki Harcamalar</p>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-orange-400 inline-block" />
                Keyfi ({discretionary.length})
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-blue-400 inline-block" />
                Zorunlu ({essential.length})
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {spendings.map((spending, i) => {
              const diff = getRoundingDiff(spending.amount);
              return (
                <motion.div
                  key={spending.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className={`flex items-center gap-3 rounded-xl border p-3 glass ${
                    spending.type === "discretionary"
                      ? "border-orange-500/20"
                      : "border-blue-500/20"
                  }`}
                >
                  <div
                    className={`h-8 w-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                      spending.type === "discretionary"
                        ? "bg-orange-500/20 text-orange-300"
                        : "bg-blue-500/20 text-blue-300"
                    }`}
                  >
                    {spending.category.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{spending.description}</p>
                    <p className="text-xs text-muted-foreground">{spending.category}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold">{formatTL(spending.amount)}</p>
                    {diff > 0 && (
                      <p className="text-xs text-emerald-600 font-medium">+{formatTL(diff)} 🪙</p>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* AI Analiz */}
        {!aiCards && (
          <Button
            className="w-full rounded-xl gradient-primary text-white font-semibold shadow-lg shadow-primary/20"
            onClick={fetchAIAnalysis}
            disabled={aiLoading}
          >
            {aiLoading ? "Analiz ediliyor..." : "🤖 AI Harcama Analizi Al"}
          </Button>
        )}

        <AnimatePresence>
          {aiLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-2 gap-2"
            >
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-24 rounded-2xl" />
              ))}
            </motion.div>
          )}

          {aiCards && !aiLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-2 gap-2"
            >
              {AI_CARD_CONFIGS.map((config, i) => (
                <motion.div
                  key={config.key}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.12 }}
                  className={`rounded-2xl glass-card p-3 ${config.color}`}
                >
                  <p className="text-base mb-1">{config.emoji}</p>
                  <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground mb-1">
                    {config.label}
                  </p>
                  <p className="text-xs leading-relaxed">{aiCards[config.key]}</p>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
