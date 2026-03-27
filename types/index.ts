// Risk profili
export type RiskLevel = "low" | "medium" | "high";

export interface LockedFund {
  level: RiskLevel;
  multiplier: number;
  annual_return_avg_pct: number;
  description: string;
  state_contribution: number; // 1.2 = %20 devlet katkısı
}

// Onboarding swipe kartı
export interface Scenario {
  id: string;
  title: string;
  description: string;
  swipe_right_label: string;
  swipe_left_label: string;
  right_adds_risk: boolean;
}

// Kullanıcı hedefi (Hayalmetre)
export interface Goal {
  name: string;
  targetAmount: number;
  imageBase64: string | null; // FileReader ile alınan PNG
}

// Harcama kaydı
export interface Spending {
  id: string;
  date: string;
  description: string;
  amount: number;
  category: string;
  type: "essential" | "discretionary";
  rounded_to: number;
  rounding_diff: number;
}

// Rozet
export interface Badge {
  id: string;
  name: string;
  emoji: string;
  description: string;
  earnedAt: string; // ISO date string
}

// Persona (demo kullanıcı)
export interface Persona {
  user_id: string;
  persona_id: string;
  age: number;
  is_student: boolean;
  income_level: "low" | "medium" | "high";
  income_stability: "stable" | "unstable";
  initial_fin_literacy: "low" | "medium" | "high";
  risk_profile: RiskLevel;
  impulse_spend_tendency: "low" | "medium" | "high";
  subscription_count: number;
  savings_goal_type: string;
  saving_potential_score: number;
  subscription_load_score: number;
  spending_volatility: number;
  essential_spend_ratio: number;
  financial_health_score: number;
}

// Quiz sorusu (learn_track.json içindeki yapıya uygun)
export interface QuizOption {
  option_id: string;
  option_text: string;
  option_order: number;
}

export interface QuizQuestion {
  question_id: string;
  question_type: string;
  difficulty: number;
  question_text: string;
  correct_option_id: string;
  xp: number;
  feedback_correct: string;
  feedback_wrong: string;
  explanation: string;
  options: QuizOption[];
}

export interface LearningContent {
  content_id: string;
  content_type: string;
  title: string;
  body_text: string;
  video_url: string | null;
  estimated_time_min: number;
  order_in_module: number;
  quiz: QuizQuestion[];
}

export interface LearningModule {
  module_id: string;
  module_title: string;
  contents: LearningContent[];
}

// Trigger mesajı
export interface TriggerData {
  coffee_spend: number;
  trigger_message: string;
  suggested_action: string;
}

// Investment rates JSON
export interface InvestmentRates {
  low_risk: { multiplier: number; annual_return_avg_pct: number; description: string };
  medium_risk: { multiplier: number; annual_return_avg_pct: number; description: string };
  high_risk: { multiplier: number; annual_return_avg_pct: number; description: string };
  state_contribution: number;
}
