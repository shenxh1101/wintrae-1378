import type {
  Plan,
  PlanFilterField,
  PricingTemplate,
  PricingGroup,
  PricingPlan,
  Ingredient,
  UnitCategory,
  PurchaseUnit,
  UseUnit,
  PriceAdjustmentScenario,
} from "@/types";
import { getUnitCategory } from "@/utils/calculator";

const PLANS_KEY = "restaurant_cost_plans_v2";
const TEMPLATES_KEY = "restaurant_cost_pricing_templates_v1";
const ADJ_SCENARIOS_KEY = "restaurant_cost_price_adj_scenarios_v1";
const CURRENT_PLAN_VERSION = 3;

const defaultPricingPlan: PricingPlan = {
  grossMarginRate: 50,
  platformFeeRate: 0,
  packagingFee: 0,
  couponAmount: 0,
  couponMerchantShare: 100,
  deliverySubsidy: 0,
  serviceFee: 0,
};

const defaultPricingGroup: PricingGroup = {
  dineIn: { ...defaultPricingPlan, grossMarginRate: 55 },
  selfDelivery: {
    ...defaultPricingPlan,
    grossMarginRate: 50,
    platformFeeRate: 5,
    packagingFee: 1.5,
    deliverySubsidy: 2,
  },
  platformDelivery: {
    ...defaultPricingPlan,
    grossMarginRate: 45,
    platformFeeRate: 22,
    packagingFee: 2,
    couponAmount: 3,
    couponMerchantShare: 50,
    serviceFee: 0.5,
  },
};

export const upgradePricingPlan = (p: Partial<PricingPlan> | undefined): PricingPlan => ({
  ...defaultPricingPlan,
  ...(p ?? {}),
  couponMerchantShare:
    typeof (p as any)?.couponMerchantShare === "number"
      ? (p as any).couponMerchantShare
      : 100,
  deliverySubsidy:
    typeof (p as any)?.deliverySubsidy === "number"
      ? (p as any).deliverySubsidy
      : 0,
  serviceFee:
    typeof (p as any)?.serviceFee === "number" ? (p as any).serviceFee : 0,
});

export const upgradePricingGroup = (g: Partial<PricingGroup> | undefined): PricingGroup => ({
  dineIn: upgradePricingPlan((g as any)?.dineIn ?? defaultPricingGroup.dineIn),
  selfDelivery: upgradePricingPlan((g as any)?.selfDelivery ?? defaultPricingGroup.selfDelivery),
  platformDelivery: upgradePricingPlan((g as any)?.platformDelivery ?? defaultPricingGroup.platformDelivery),
});

export const upgradeIngredient = (ing: any): Ingredient => {
  const unit: PurchaseUnit = ing.purchaseUnit ?? "g";
  const useUnit: UseUnit = ing.useUnit ?? "g";
  const inferredCategory: UnitCategory =
    (ing as Ingredient).unitCategory ?? getUnitCategory(unit);
  return {
    id: ing.id,
    name: ing.name ?? "",
    purchaseQty: Number(ing.purchaseQty) || 0,
    purchaseUnit: unit,
    purchasePrice: Number(ing.purchasePrice) || 0,
    lossRate: Number(ing.lossRate) || 0,
    useUnit,
    unitCategory: inferredCategory,
    conversionFactor:
      typeof (ing as Ingredient).conversionFactor === "number"
        ? (ing as Ingredient).conversionFactor
        : 1,
    createdAt: ing.createdAt ?? new Date().toISOString(),
  };
};

export const upgradePlan = (raw: any): Plan => {
  const pricing = upgradePricingGroup(raw.pricing);
  const ingredients: Ingredient[] = Array.isArray(raw.ingredients)
    ? raw.ingredients.map(upgradeIngredient)
    : [];
  return {
    id: raw.id ?? `migrated_${Date.now().toString(36)}`,
    name: raw.name ?? "未命名方案",
    keywords: raw.keywords ?? "",
    version: Number(raw.version) || 1,
    basePlanId: raw.basePlanId,
    ingredients,
    dishes: Array.isArray(raw.dishes) ? raw.dishes : [],
    dishIngredients: Array.isArray(raw.dishIngredients) ? raw.dishIngredients : [],
    combos: Array.isArray(raw.combos) ? raw.combos : [],
    comboDishes: Array.isArray(raw.comboDishes) ? raw.comboDishes : [],
    pricing,
    savedAt: raw.savedAt ?? new Date().toISOString(),
  } as Plan;
};

export const upgradePricingTemplate = (raw: any): PricingTemplate => ({
  id: raw.id ?? `tpl_${Date.now().toString(36)}`,
  name: raw.name ?? "未命名模板",
  pricing: upgradePricingGroup(raw.pricing),
  createdAt: raw.createdAt ?? new Date().toISOString(),
});

let cacheDirty = false;

export const loadPlans = (): Plan[] => {
  try {
    const raw = localStorage.getItem(PLANS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const upgraded = parsed.map((p) => upgradePlan(p));
    if (cacheDirty || upgraded.some((p, i) => JSON.stringify(p) !== JSON.stringify(parsed[i]))) {
      savePlans(upgraded);
      cacheDirty = false;
    }
    return upgraded;
  } catch {
    return [];
  }
};

export const savePlans = (plans: Plan[]): void => {
  try {
    localStorage.setItem(PLANS_KEY, JSON.stringify(plans.map(upgradePlan)));
  } catch (e) {
    console.error("保存失败", e);
  }
};

export const savePlan = (plan: Plan): Plan[] => {
  const upgraded = upgradePlan(plan);
  const plans = loadPlans();
  const idx = plans.findIndex((p) => p.id === upgraded.id);
  if (idx >= 0) {
    plans[idx] = upgraded;
  } else {
    plans.unshift(upgraded);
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
    if (!Array.isArray(parsed)) return [];
    const upgraded = parsed.map(upgradePricingTemplate);
    if (upgraded.some((p, i) => JSON.stringify(p) !== JSON.stringify(parsed[i]))) {
      savePricingTemplates(upgraded);
    }
    return upgraded;
  } catch {
    return [];
  }
};

export const savePricingTemplates = (templates: PricingTemplate[]): PricingTemplate[] => {
  try {
    localStorage.setItem(
      TEMPLATES_KEY,
      JSON.stringify(templates.map(upgradePricingTemplate))
    );
  } catch (e) {
    console.error("定价模板保存失败", e);
  }
  return loadPricingTemplates();
};

export const loadPriceAdjScenarios = (): PriceAdjustmentScenario[] => {
  try {
    const raw = localStorage.getItem(ADJ_SCENARIOS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (s: PriceAdjustmentScenario) => s && s.id && Array.isArray(s.adjustments)
    ) as PriceAdjustmentScenario[];
  } catch {
    return [];
  }
};

export const savePriceAdjScenarios = (
  scenarios: PriceAdjustmentScenario[]
): PriceAdjustmentScenario[] => {
  try {
    localStorage.setItem(ADJ_SCENARIOS_KEY, JSON.stringify(scenarios));
  } catch (e) {
    console.error("调价方案保存失败", e);
  }
  return loadPriceAdjScenarios();
};

export { CURRENT_PLAN_VERSION };
