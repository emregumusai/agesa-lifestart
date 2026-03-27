"use client";

import { useRef, useImperativeHandle, forwardRef } from "react";
import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import type { Scenario } from "@/types";

export interface SwipeCardHandle {
  swipe: (direction: "left" | "right") => void;
}

interface SwipeCardProps {
  scenario: Scenario;
  onSwipe: (direction: "right" | "left") => void;
  isTop: boolean;
}

const SWIPE_THRESHOLD = 80;

const SwipeCard = forwardRef<SwipeCardHandle, SwipeCardProps>(
  ({ scenario, onSwipe, isTop }, ref) => {
    const x = useMotionValue(0);
    const rotate = useTransform(x, [-200, 200], [-18, 18]);
    const rightOpacity = useTransform(x, [20, SWIPE_THRESHOLD], [0, 1]);
    const leftOpacity = useTransform(x, [-SWIPE_THRESHOLD, -20], [1, 0]);
    const isDragging = useRef(false);

    // Programatik swipe — butonlar bu fonksiyonu tetikler
    useImperativeHandle(ref, () => ({
      swipe(direction: "left" | "right") {
        if (direction === "right") {
          animate(x, 500, { duration: 0.3 });
          setTimeout(() => onSwipe("right"), 250);
        } else {
          animate(x, -500, { duration: 0.3 });
          setTimeout(() => onSwipe("left"), 250);
        }
      },
    }));

    const handleDragEnd = () => {
      isDragging.current = false;
      const xVal = x.get();
      if (xVal > SWIPE_THRESHOLD) {
        animate(x, 500, { duration: 0.3 });
        setTimeout(() => onSwipe("right"), 250);
      } else if (xVal < -SWIPE_THRESHOLD) {
        animate(x, -500, { duration: 0.3 });
        setTimeout(() => onSwipe("left"), 250);
      } else {
        animate(x, 0, { type: "spring", stiffness: 300, damping: 20 });
      }
    };

    if (!isTop) {
      return (
        <motion.div
          className="absolute inset-0 rounded-3xl glass-card shadow-md"
          style={{ scale: 0.94, y: 12 }}
        />
      );
    }

    return (
      <motion.div
        className="absolute inset-0 cursor-grab active:cursor-grabbing"
        style={{ x, rotate }}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        onDragStart={() => { isDragging.current = true; }}
        onDragEnd={handleDragEnd}
        whileTap={{ scale: 1.02 }}
      >
        {/* ✅ SAĞ overlay */}
        <motion.div
          className="absolute inset-0 rounded-3xl bg-emerald-500/20 border-2 border-emerald-400 flex items-start justify-start p-6 z-10 pointer-events-none"
          style={{ opacity: rightOpacity }}
        >
          <span className="text-emerald-300 font-bold text-2xl rotate-[-12deg] border-2 border-emerald-400 rounded-xl px-4 py-1.5 shadow-lg">
            ✅ {scenario.swipe_right_label}
          </span>
        </motion.div>

        {/* ❌ SOL overlay */}
        <motion.div
          className="absolute inset-0 rounded-3xl bg-rose-500/20 border-2 border-rose-400 flex items-start justify-end p-6 z-10 pointer-events-none"
          style={{ opacity: leftOpacity }}
        >
          <span className="text-rose-300 font-bold text-2xl rotate-[12deg] border-2 border-rose-400 rounded-xl px-4 py-1.5 shadow-lg">
            ❌ {scenario.swipe_left_label}
          </span>
        </motion.div>

        {/* Kart içeriği */}
        <div className="absolute inset-0 rounded-3xl glass-card flex flex-col p-7 select-none overflow-hidden">
          {/* Dekoratif gradient blob */}
          <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

          <div className="mb-6 relative">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary/80 mb-2">
              Senaryo
            </p>
            <h2 className="text-2xl font-bold leading-tight">{scenario.title}</h2>
          </div>

          <p className="text-muted-foreground leading-relaxed text-base flex-1">
            {scenario.description}
          </p>

          <div className="mt-6 flex items-center justify-between text-sm font-semibold">
            <div className="flex items-center gap-2 text-rose-400">
              <span className="text-xl">←</span>
              <span>{scenario.swipe_left_label}</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-400">
              <span>{scenario.swipe_right_label}</span>
              <span className="text-xl">→</span>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }
);

SwipeCard.displayName = "SwipeCard";
export default SwipeCard;
