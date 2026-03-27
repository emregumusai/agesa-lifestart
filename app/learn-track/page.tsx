"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useAppStore } from "@/store/useAppStore";
import { fetchLearnTrack, fetchPersonas } from "@/lib/data";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { LearningModule, Persona } from "@/types";

export default function LearnTrackPage() {
  const { xp, badges, streakDays, demoUserId } = useAppStore();
  const [modules, setModules] = useState<LearningModule[]>([]);
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"modules" | "leaderboard">("modules");
  const [aiGamif, setAiGamif] = useState<{
    streak_yorumu: string;
    rozet_onerisi: string;
    motivasyon: string;
  } | null>(null);

  useEffect(() => {
    Promise.all([fetchLearnTrack(), fetchPersonas()])
      .then(([mods, pers]) => {
        setModules(mods);
        setPersonas([...pers].sort((a, b) => b.financial_health_score - a.financial_health_score));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // XP seviyesi
  const xpLevel = xp < 50 ? "Çaylak" : xp < 150 ? "Tasarruf Çırağı" : xp < 300 ? "Birikim Ustası" : "Finans Gurusu";

  const handleGamification = async () => {
    try {
      const res = await fetch("/api/gamification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          xp,
          streakDays,
          completedModules: 0,
          totalModules: modules.length,
        }),
      });
      const data = await res.json();
      setAiGamif(data);
    } catch {
      /* sessiz hata */
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen p-6 flex flex-col gap-4 max-w-sm mx-auto">
        <Skeleton className="h-8 w-48 mt-4" />
        <Skeleton className="h-20 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col p-6 max-w-sm mx-auto gap-5">
      {/* Başlık + XP */}
      <div className="pt-4 flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary/70 mb-1">
            Öğren & Kazan
          </p>
          <h1 className="text-xl font-bold text-gradient">Finans Akademisi</h1>
        </div>
        <div className="glass-card px-4 py-2 text-right">
          <p className="text-2xl font-bold text-gradient">{xp} XP</p>
          <p className="text-xs text-muted-foreground">{xpLevel}</p>
          {streakDays > 0 && (
            <p className="text-xs font-semibold text-orange-400">🔥 {streakDays} gün seri</p>
          )}
        </div>
      </div>

      {/* Rozetler */}
      {badges.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          {badges.map((badge) => (
            <div
              key={badge.id}
              title={badge.description}
              className="flex items-center gap-1.5 rounded-full glass border-white/10 px-3 py-1.5 text-xs font-medium"
            >
              <span>{badge.emoji}</span>
              <span>{badge.name}</span>
            </div>
          ))}
        </div>
      )}

      {/* Tab */}
      <div className="flex rounded-xl glass border-white/10 p-1">
        {(["modules", "leaderboard"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 text-sm font-medium py-1.5 rounded-lg transition-all ${
              tab === t ? "gradient-primary text-white shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t === "modules" ? "📚 Modüller" : "🏆 Liderlik"}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {tab === "modules" ? (
          <motion.div
            key="modules"
            initial={{ opacity: 0, x: -15 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 15 }}
            className="flex flex-col gap-3"
          >
            {/* AI Gamification */}
            {!aiGamif ? (
              <button
                onClick={handleGamification}
                className="glass-card rounded-2xl p-4 text-sm text-muted-foreground hover:border-primary/40 hover:text-primary transition-colors text-left w-full border-dashed"
              >
                🤖 Koçtan ilerleme yorumu al →
              </button>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card rounded-2xl border-primary/20 p-4 flex flex-col gap-2"
              >
                <p className="text-xs font-bold text-primary uppercase tracking-wide">
                  🤖 Koçun Yorumu
                </p>
                <p className="text-sm">{aiGamif.streak_yorumu}</p>
                <p className="text-sm text-muted-foreground">{aiGamif.rozet_onerisi}</p>
                <p className="text-sm font-medium">{aiGamif.motivasyon}</p>
              </motion.div>
            )}

            {/* Modül kartları */}
            {modules.map((mod, i) => (
              <motion.div
                key={mod.module_id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
              >
                <Link
                  href={`/learn-track/${mod.module_id}`}
                  className="block glass-card rounded-2xl p-4 hover:border-primary/30 hover:shadow-primary/10 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-muted-foreground mb-0.5">{mod.module_id}</p>
                      <p className="font-semibold">{mod.module_title}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {mod.contents.length} içerik ·{" "}
                        {mod.contents.reduce(
                          (sum, c) =>
                            sum +
                            c.quiz.reduce((s, q) => s + q.xp, 0),
                          0
                        )}{" "}
                        XP
                      </p>
                    </div>
                    <span className="text-2xl ml-3">
                      {i === 0 ? "💰" : i === 1 ? "📈" : i === 2 ? "🛡️" : "🎯"}
                    </span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <motion.div
            key="leaderboard"
            initial={{ opacity: 0, x: 15 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -15 }}
          >
            <div className="glass-card rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-white/10 bg-white/3">
                <p className="text-sm font-semibold">Finansal Sağlık Sıralaması</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  XP&apos;ler Teknosa & CarrefourSA indirimlerine dönüşebilir!
                </p>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10 text-center">#</TableHead>
                    <TableHead>Kullanıcı</TableHead>
                    <TableHead className="text-right">Skor</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {personas.slice(0, 10).map((p, i) => {
                    const isMe = p.user_id === demoUserId;
                    return (
                      <TableRow
                        key={p.user_id}
                      className={isMe ? "bg-primary/10 font-semibold border-primary/20" : ""}
                      >
                        <TableCell className="text-center text-sm">
                          {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">
                            {p.user_id} {isMe && <span className="text-primary">(Sen)</span>}
                          </span>
                          <br />
                          <span className="text-xs text-muted-foreground">
                            {p.age}y · {p.risk_profile}
                          </span>
                        </TableCell>
                        <TableCell className="text-right font-bold text-sm">
                          {p.financial_health_score.toFixed(1)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
