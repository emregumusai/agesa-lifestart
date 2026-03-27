"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "@/store/useAppStore";

export default function StreakBanner() {
  const { streakDays, xp, updateStreak } = useAppStore();

  useEffect(() => {
    updateStreak();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <AnimatePresence>
      {streakDays > 0 && (
        <motion.div
          initial={{ y: -48, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -48, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 28 }}
          className="sticky top-0 z-40 w-full gradient-streak px-4 py-2 flex items-center justify-between text-white text-sm font-semibold shadow-lg"
          style={{ boxShadow: "0 2px 24px oklch(0.65 0.22 25 / 40%)" }}
        >
          <div className="flex items-center gap-2">
            <motion.span
              animate={{ scale: [1, 1.25, 1] }}
              transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }}
              className="text-lg"
            >
              🔥
            </motion.span>
            <span>{streakDays} günlük seri!</span>
          </div>
          <div className="flex items-center gap-1.5 opacity-90">
            <span className="text-xs font-normal">Toplam XP:</span>
            <span className="font-bold">{xp}</span>
            <span className="text-xs">⭐</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
