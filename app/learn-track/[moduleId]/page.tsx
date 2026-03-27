"use client";

import { useState, useEffect, use } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { fetchLearnTrack } from "@/lib/data";
import { useAppStore } from "@/store/useAppStore";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import type { LearningContent, LearningModule, QuizQuestion } from "@/types";

type QuizState = "reading" | "answering" | "feedback" | "done";

export default function ModulePage({
  params,
}: {
  params: Promise<{ moduleId: string }>;
}) {
  const router = useRouter();
  const { moduleId } = use(params);
  const { addXP, updateStreak, addBadge, streakDays, xp } = useAppStore();

  const [module, setModule] = useState<LearningModule | null>(null);
  const [loading, setLoading] = useState(true);
  const [contentIdx, setContentIdx] = useState(0);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizState, setQuizState] = useState<QuizState>("reading");
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [earnedXP, setEarnedXP] = useState(0);
  // AI quiz geri bildirimi — local state, store'a yazılmaz
  const [aiFeedback, setAiFeedback] = useState<string | null>(null);
  const [aiFeedbackLoading, setAiFeedbackLoading] = useState(false);

  useEffect(() => {
    fetchLearnTrack()
      .then((modules) => {
        const found = modules.find((m) => m.module_id === moduleId);
        setModule(found ?? null);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [moduleId]);

  if (loading) {
    return (
      <div className="min-h-screen p-6 flex flex-col gap-4 max-w-sm mx-auto">
        <Skeleton className="h-6 w-32 mt-4" />
        <Skeleton className="h-48 w-full rounded-2xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    );
  }

  if (!module) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-4xl mb-3">🔍</p>
          <p className="text-muted-foreground">Modül bulunamadı.</p>
          <Button variant="outline" className="mt-4" onClick={() => router.back()}>
            Geri dön
          </Button>
        </div>
      </div>
    );
  }

  const currentContent: LearningContent = module.contents[contentIdx];
  const currentQuiz: QuizQuestion | undefined = currentContent?.quiz[quizIdx];

  const handleAnswer = () => {
    if (!selectedOption || !currentQuiz) return;
    const correct = selectedOption === currentQuiz.correct_option_id;
    setIsCorrect(correct);
    setQuizState("feedback");
    // Sıfırla önceki AI feedback'i
    setAiFeedback(null);
    setAiFeedbackLoading(true);

    if (correct) {
      addXP(currentQuiz.xp);
      setEarnedXP((prev) => prev + currentQuiz.xp);
      toast.success(`✅ ${currentQuiz.feedback_correct} +${currentQuiz.xp} XP!`, {
        style: { background: "#22c55e", color: "white" },
      });
    } else {
      toast.error(`❌ ${currentQuiz.feedback_wrong}`, {
        style: { background: "#ef4444", color: "white" },
      });
    }

    // AI geri bildirimi — non-blocking, local state
    const selectedText = currentQuiz.options.find(o => o.option_id === selectedOption)?.option_text ?? selectedOption;
    const correctText = currentQuiz.options.find(o => o.option_id === currentQuiz.correct_option_id)?.option_text ?? "";
    fetch("/api/quiz-feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionText: currentQuiz.question_text,
        selectedOptionText: selectedText,
        correctOptionText: correctText,
        explanation: currentQuiz.explanation ?? "",
      }),
    })
      .then((r) => r.json())
      .then((d) => setAiFeedback(d.feedback ?? ""))
      .catch(() => setAiFeedback("Bu konuyu bir kez daha gözden geçirmeni öneririm! 📚"))
      .finally(() => setAiFeedbackLoading(false));
  };

  const handleNext = () => {
    setSelectedOption(null);
    setIsCorrect(null);
    setAiFeedback(null);
    setAiFeedbackLoading(false);

    // Sonraki quiz sorusu var mı?
    if (quizIdx + 1 < currentContent.quiz.length) {
      setQuizIdx((i) => i + 1);
      setQuizState("answering");
      return;
    }

    // Sonraki içerik var mı?
    if (contentIdx + 1 < module.contents.length) {
      setContentIdx((i) => i + 1);
      setQuizIdx(0);
      setQuizState("reading");
      return;
    }

    // Modül bitti!
    updateStreak();

    // 3 günlük streak → Alev rozeti
    if (streakDays + 1 >= 3) {
      addBadge({
        id: "streak-3",
        name: "Alev",
        emoji: "🔥",
        description: "3 gün üst üste öğrenme görevi tamamlandı!",
        earnedAt: new Date().toISOString(),
      });
    }

    // 100 XP üstü → Birikim Yıldızı rozeti
    if (xp + earnedXP >= 100) {
      addBadge({
        id: "xp-100",
        name: "Birikim Yıldızı",
        emoji: "⭐",
        description: "100 XP kazanıldı!",
        earnedAt: new Date().toISOString(),
      });
    }

    setQuizState("done");
  };

  if (quizState === "done") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 22 }}
          className="w-full max-w-sm flex flex-col items-center gap-5 text-center"
        >
          <motion.div
            animate={{ rotate: [0, -15, 15, -15, 0] }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="text-7xl"
          >
            🎉
          </motion.div>
          <h1 className="text-2xl font-bold">{module.module_title} Tamamlandı!</h1>
          <div className="rounded-2xl border bg-card p-5 w-full">
            <p className="text-4xl font-bold text-primary">+{earnedXP} XP</p>
            <p className="text-sm text-muted-foreground mt-1">Bu modülden kazanıldı</p>
          </div>
          <p className="text-sm text-muted-foreground">
            XP&apos;lerin Teknosa & CarrefourSA indirimlerine dönüşebilir! 🏆
          </p>
          <div className="flex gap-3 w-full">
            <Button variant="outline" className="flex-1" onClick={() => router.back()}>
              Modüllere Dön
            </Button>
            <Button className="flex-1" onClick={() => router.push("/learn-track")}>
              Sıradaki Modül →
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col p-6 max-w-sm mx-auto gap-5">
      {/* Üst */}
      <div className="pt-4 flex items-center justify-between">
        <button onClick={() => router.back()} className="text-muted-foreground text-sm hover:text-foreground">
          ← Geri
        </button>
        <p className="text-xs text-muted-foreground">
          {contentIdx + 1}/{module.contents.length} · {earnedXP} XP kazanıldı
        </p>
      </div>

      {/* İlerleme */}
      <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-primary rounded-full"
          animate={{
            width: `${((contentIdx * currentContent.quiz.length + quizIdx) /
              (module.contents.length * (currentContent.quiz.length || 1))) *
              100}%`,
          }}
          transition={{ type: "spring", stiffness: 150, damping: 20 }}
        />
      </div>

      <AnimatePresence mode="wait">
        {quizState === "reading" && currentContent && (
          <motion.div
            key={`reading-${contentIdx}`}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex flex-col gap-4"
          >
            {/* İçerik başlığı */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-primary/70 mb-1">
                {module.module_title}
              </p>
              <h2 className="text-xl font-bold">{currentContent.title}</h2>
              <p className="text-xs text-muted-foreground mt-1">
                ~{currentContent.estimated_time_min} dk okuma
              </p>
            </div>

            {/* İçerik metni */}
            <div className="rounded-2xl border bg-card p-5">
              <p className="text-sm leading-relaxed text-foreground/90">
                {currentContent.body_text}
              </p>
            </div>

            <Button
              className="w-full h-12 text-base font-semibold rounded-2xl"
              onClick={() => setQuizState("answering")}
            >
              Quiz&apos;e Geç 🧠
            </Button>
          </motion.div>
        )}

        {(quizState === "answering" || quizState === "feedback") && currentQuiz && (
          <motion.div
            key={`quiz-${contentIdx}-${quizIdx}`}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex flex-col gap-4"
          >
            {/* Soru */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold uppercase tracking-widest text-primary/70">
                  Soru {quizIdx + 1}/{currentContent.quiz.length}
                </p>
                <span className="text-xs font-bold text-primary bg-primary/10 rounded-full px-2 py-0.5">
                  +{currentQuiz.xp} XP
                </span>
              </div>
              <h2 className="text-lg font-bold leading-snug">{currentQuiz.question_text}</h2>
            </div>

            {/* Seçenekler */}
            <RadioGroup
              value={selectedOption ?? ""}
              onValueChange={quizState === "answering" ? setSelectedOption : undefined}
              className="flex flex-col gap-2"
            >
              {currentQuiz.options.map((opt) => {
                const isSelected = selectedOption === opt.option_id;
                const isCorrectOpt = opt.option_id === currentQuiz.correct_option_id;
                let optClass = "border bg-card";
                if (quizState === "feedback") {
                  if (isCorrectOpt) optClass = "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30";
                  else if (isSelected && !isCorrectOpt) optClass = "border-rose-500 bg-rose-50 dark:bg-rose-950/30";
                } else if (isSelected) {
                  optClass = "border-primary bg-primary/5";
                }

                return (
                  <label
                    key={opt.option_id}
                    className={`flex items-center gap-3 rounded-xl p-3.5 cursor-pointer transition-all ${optClass}`}
                  >
                    <RadioGroupItem
                      value={opt.option_id}
                      disabled={quizState === "feedback"}
                      id={opt.option_id}
                    />
                    <span className="text-sm leading-snug">{opt.option_text}</span>
                    {quizState === "feedback" && isCorrectOpt && (
                      <span className="ml-auto text-emerald-500">✓</span>
                    )}
                    {quizState === "feedback" && isSelected && !isCorrectOpt && (
                      <span className="ml-auto text-rose-500">✗</span>
                    )}
                  </label>
                );
              })}
            </RadioGroup>

            {/* Feedback açıklaması + AI bubble */}
            <AnimatePresence>
              {quizState === "feedback" && (
                <>
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className={`rounded-xl p-3 text-sm ${
                      isCorrect
                        ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-300"
                        : "bg-rose-500/10 border border-rose-500/30 text-rose-300"
                    }`}
                  >
                    <p className="font-semibold mb-1">{isCorrect ? "✅ Doğru!" : "❌ Yanlış"}</p>
                    <p className="text-foreground/80">{currentQuiz.explanation}</p>
                  </motion.div>

                  {/* AI Rehber Geri Bildirimi */}
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 }}
                    className="flex items-start gap-2.5"
                  >
                    <div className="h-8 w-8 rounded-xl gradient-primary flex items-center justify-center text-sm shrink-0 shadow-sm shadow-primary/30 mt-0.5">
                      🤖
                    </div>
                    <div className="flex-1 glass-card px-3 py-2.5 text-sm leading-relaxed min-h-[48px]">
                      {aiFeedbackLoading ? (
                        <span className="text-muted-foreground animate-pulse">
                          Finansal rehberiniz değerlendiriyor...
                        </span>
                      ) : aiFeedback ? (
                        <motion.span
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.4 }}
                          className="text-foreground/90"
                        >
                          {aiFeedback}
                        </motion.span>
                      ) : null}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>

            {quizState === "answering" ? (
              <Button
                className="w-full h-12 text-base font-semibold rounded-2xl"
                disabled={!selectedOption}
                onClick={handleAnswer}
              >
                Cevapla
              </Button>
            ) : (
              <Button
                className="w-full h-12 text-base font-semibold rounded-2xl"
                onClick={handleNext}
              >
                {contentIdx + 1 < module.contents.length || quizIdx + 1 < currentContent.quiz.length
                  ? "Devam Et →"
                  : "Modülü Bitir 🎉"}
              </Button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
