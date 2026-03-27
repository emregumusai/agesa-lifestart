import type {
  InvestmentRates,
  LearningModule,
  Persona,
  Scenario,
  Spending,
  TriggerData,
} from "@/types";

export async function fetchInvestmentRates(): Promise<InvestmentRates> {
  const res = await fetch("/data/investment_rates.json");
  return res.json();
}

export async function fetchLearnTrack(): Promise<LearningModule[]> {
  const res = await fetch("/data/learn_track.json");
  return res.json();
}

export async function fetchPersonas(): Promise<Persona[]> {
  const res = await fetch("/data/personas.json");
  return res.json();
}

export async function fetchTriggers(): Promise<Record<string, TriggerData>> {
  const res = await fetch("/data/triggers.json");
  return res.json();
}

export async function fetchScenarios(): Promise<Scenario[]> {
  const res = await fetch("/data/scenarios.json");
  return res.json();
}

export async function fetchSpendings(): Promise<Record<string, Spending[]>> {
  const res = await fetch("/data/spendings.json");
  return res.json();
}
