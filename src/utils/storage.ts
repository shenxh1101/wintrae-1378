import type { Plan } from "@/types";

const PLANS_KEY = "restaurant_cost_plans";

export const loadPlans = (): Plan[] => {
  try {
    const raw = localStorage.getItem(PLANS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const savePlans = (plans: Plan[]): void => {
  try {
    localStorage.setItem(PLANS_KEY, JSON.stringify(plans));
  } catch (e) {
    console.error("保存失败", e);
  }
};

export const savePlan = (plan: Plan): Plan[] => {
  const plans = loadPlans();
  const idx = plans.findIndex((p) => p.id === plan.id);
  if (idx >= 0) {
    plans[idx] = plan;
  } else {
    plans.unshift(plan);
  }
  savePlans(plans);
  return plans;
};

export const deletePlan = (id: string): Plan[] => {
  const plans = loadPlans().filter((p) => p.id !== id);
  savePlans(plans);
  return plans;
};

export const searchPlans = (keyword: string): Plan[] => {
  const plans = loadPlans();
  if (!keyword.trim()) return plans;
  const kw = keyword.toLowerCase();
  return plans.filter(
    (p) =>
      p.name.toLowerCase().includes(kw) ||
      p.keywords.toLowerCase().includes(kw) ||
      p.dishes.some((d) => d.name.toLowerCase().includes(kw)) ||
      p.ingredients.some((i) => i.name.toLowerCase().includes(kw))
  );
};
