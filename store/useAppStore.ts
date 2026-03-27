"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Badge, Goal, LockedFund, RiskLevel } from "@/types";

interface AppState {
  // Onboarding & Risk
  riskProfile: RiskLevel | null;
  lockedFund: LockedFund | null;
  onboardingCompleted: boolean;

  // Hayalmetre
  goal: Goal | null;
  savedAmount: number;
  roundedTotal: number; // toplam birikmiş küsürat

  // Gamification
  xp: number;
  badges: Badge[];
  streakDays: number;
  lastActivityDate: string | null; // ISO date string

  // Demo kullanıcı seçimi
  demoUserId: string;

  // Actions — Risk & Onboarding
  setRiskProfile: (level: RiskLevel, fund: LockedFund) => void;
  completeOnboarding: () => void;

  // Actions — Hayalmetre
  setGoal: (goal: Goal) => void;
  addSavedAmount: (amount: number) => void;
  addRoundedAmount: (amount: number) => void;

  // Actions — Gamification
  addXP: (xp: number) => void;
  addBadge: (badge: Badge) => void;
  updateStreak: () => void;

  // Actions — Demo
  setDemoUserId: (id: string) => void;

  // Reset (demo için)
  resetAll: () => void;
}

const initialState = {
  riskProfile: null,
  lockedFund: null,
  onboardingCompleted: false,
  goal: null,
  savedAmount: 0,
  roundedTotal: 0,
  xp: 0,
  badges: [],
  streakDays: 0,
  lastActivityDate: null,
  demoUserId: "U0001",
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...initialState,

      setRiskProfile: (level, fund) =>
        set({ riskProfile: level, lockedFund: fund }),

      completeOnboarding: () => set({ onboardingCompleted: true }),

      setGoal: (goal) => set({ goal }),

      addSavedAmount: (amount) =>
        set((state) => ({ savedAmount: state.savedAmount + amount })),

      addRoundedAmount: (amount) =>
        set((state) => ({
          roundedTotal: state.roundedTotal + amount,
          savedAmount: state.savedAmount + amount,
        })),

      addXP: (xp) => set((state) => ({ xp: state.xp + xp })),

      addBadge: (badge) =>
        set((state) => {
          // Aynı rozeti iki kez ekleme
          if (state.badges.find((b) => b.id === badge.id)) return state;
          return { badges: [...state.badges, badge] };
        }),

      updateStreak: () => {
        const today = new Date().toISOString().split("T")[0];
        const last = get().lastActivityDate;

        if (!last) {
          set({ streakDays: 1, lastActivityDate: today });
          return;
        }

        const lastDate = new Date(last);
        const todayDate = new Date(today);
        const diffDays = Math.floor(
          (todayDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24)
        );

        if (diffDays === 0) return; // Aynı gün
        if (diffDays === 1) {
          // Ardışık gün — streak devam ediyor
          set((state) => ({
            streakDays: state.streakDays + 1,
            lastActivityDate: today,
          }));
        } else {
          // Streak kırıldı
          set({ streakDays: 1, lastActivityDate: today });
        }
      },

      setDemoUserId: (id) => set({ demoUserId: id }),

      resetAll: () => set(initialState),
    }),
    {
      name: "agesa-lifestart-store",
    }
  )
);
