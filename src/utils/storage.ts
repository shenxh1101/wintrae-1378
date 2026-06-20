import type { Plan, PlanFilterField, PricingTemplate } from "@/types";

const PLANS_KEY = "restaurant_cost_plans_v2";
const TEMPLATES_KEY = "restaurant_cost_pricing_templates_v1";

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

export const searchPlans = (keyword: string, field: PlanFilterField = "all"): Plan[] => {
  const plans = loadPlans();
  if (!keyword.trim()) return plans;
  const kw = keyword.toLowerCase();

  return plans.filter((p) => {
    switch (field) {
      case "name":
        return (
          p.name.toLowerCase().includes(kw) ||
          p.keywords.toLowerCase().includes(kw)
        );
      case "combo":
        return p.combos.some((c) => c.name.toLowerCase().includes(kw));
      case "dish":
        return p.dishes.some((d) => d.name.toLowerCase().includes(kw));
      case "ingredient":
        return p.ingredients.some((i) => i.name.toLowerCase().includes(kw));
      case "all":
      default:
        return (
          p.name.toLowerCase().includes(kw) ||
          p.keywords.toLowerCase().includes(kw) ||
          p.dishes.some((d) => d.name.toLowerCase().includes(kw)) ||
          p.ingredients.some((i) => i.name.toLowerCase().includes(kw)) ||
          p.combos.some((c) => c.name.toLowerCase().includes(kw))
        );
    }
  });
};

export const loadPricingTemplates = (): PricingTemplate[] => {
  try {
    const raw = localStorage.getItem(TEMPLATES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const savePricingTemplates = (templates: PricingTemplate[]): PricingTemplate[] => {
  try {
    localStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates));
  } catch (e) {
    console.error("定价模板保存失败", e);
  }
  return loadPricingTemplates();
};
