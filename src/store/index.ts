import { create } from "zustand";
import type {
  Ingredient,
  Dish,
  DishIngredient,
  Combo,
  ComboDish,
  PricingGroup,
  Plan,
  TabKey,
  PricingChannel,
  PlanFilterField,
  PricingPlan,
  PricingTemplate,
  IngredientPriceAdjustment,
  PriceAdjustmentScenario,
} from "@/types";
import { genId, applyPriceAdjustments } from "@/utils/calculator";
import {
  savePlan,
  loadPlans,
  deletePlan,
  searchPlans,
  savePricingTemplates,
  loadPricingTemplates,
  loadPriceAdjScenarios,
  savePriceAdjScenarios,
  upgradePricingGroup,
} from "@/utils/storage";
import type { PurchaseUnit, UseUnit, UnitCategory } from "@/types";
import { getUnitCategory } from "@/utils/calculator";

const defaultPricingGroup: PricingGroup = {
  dineIn: {
    grossMarginRate: 55,
    platformFeeRate: 0,
    packagingFee: 0,
    couponAmount: 0,
    couponMerchantShare: 100,
    deliverySubsidy: 0,
    serviceFee: 0,
  },
  selfDelivery: {
    grossMarginRate: 50,
    platformFeeRate: 5,
    packagingFee: 1.5,
    couponAmount: 0,
    couponMerchantShare: 100,
    deliverySubsidy: 2,
    serviceFee: 0,
  },
  platformDelivery: {
    grossMarginRate: 45,
    platformFeeRate: 22,
    packagingFee: 2,
    couponAmount: 3,
    couponMerchantShare: 50,
    deliverySubsidy: 0,
    serviceFee: 0.5,
  },
};

const defaultPricingTemplates: PricingTemplate[] = [
  {
    id: "tpl_default",
    name: "标准餐饮通用模板",
    pricing: defaultPricingGroup,
    createdAt: new Date().toISOString(),
  },
];

const categoryForUnit = (u: PurchaseUnit | UseUnit): UnitCategory => getUnitCategory(u);

const sampleIngredients: Ingredient[] = [
  {
    id: "ing_1", name: "鸡胸肉",
    purchaseQty: 500, purchaseUnit: "g", purchasePrice: 18,
    lossRate: 5, useUnit: "g",
    unitCategory: "weight", conversionFactor: 1,
    createdAt: new Date().toISOString(),
  },
  {
    id: "ing_2", name: "大米",
    purchaseQty: 5, purchaseUnit: "kg", purchasePrice: 35,
    lossRate: 0, useUnit: "g",
    unitCategory: "weight", conversionFactor: 1,
    createdAt: new Date().toISOString(),
  },
  {
    id: "ing_3", name: "鸡蛋",
    purchaseQty: 30, purchaseUnit: "个", purchasePrice: 36,
    lossRate: 2, useUnit: "个",
    unitCategory: "count", conversionFactor: 1,
    createdAt: new Date().toISOString(),
  },
  {
    id: "ing_4", name: "西兰花",
    purchaseQty: 500, purchaseUnit: "g", purchasePrice: 6,
    lossRate: 15, useUnit: "g",
    unitCategory: "weight", conversionFactor: 1,
    createdAt: new Date().toISOString(),
  },
  {
    id: "ing_5", name: "胡萝卜",
    purchaseQty: 500, purchaseUnit: "g", purchasePrice: 3,
    lossRate: 10, useUnit: "g",
    unitCategory: "weight", conversionFactor: 1,
    createdAt: new Date().toISOString(),
  },
  {
    id: "ing_6", name: "食用油",
    purchaseQty: 5, purchaseUnit: "L", purchasePrice: 70,
    lossRate: 0, useUnit: "ml",
    unitCategory: "volume", conversionFactor: 0.92,
    createdAt: new Date().toISOString(),
  },
  {
    id: "ing_7", name: "生抽",
    purchaseQty: 500, purchaseUnit: "ml", purchasePrice: 12,
    lossRate: 0, useUnit: "ml",
    unitCategory: "volume", conversionFactor: 1.15,
    createdAt: new Date().toISOString(),
  },
  {
    id: "ing_8", name: "米饭盒",
    purchaseQty: 1, purchaseUnit: "个", purchasePrice: 0.5,
    lossRate: 0, useUnit: "个",
    unitCategory: "count", conversionFactor: 1,
    createdAt: new Date().toISOString(),
  },
  {
    id: "ing_9", name: "蜂蜜",
    purchaseQty: 1, purchaseUnit: "L", purchasePrice: 80,
    lossRate: 0, useUnit: "g",
    unitCategory: "volume", conversionFactor: 1.42,
    createdAt: new Date().toISOString(),
  },
];

const sampleDishes: Dish[] = [
  { id: "dish_1", name: "香煎鸡胸肉", description: "低脂高蛋白主食", createdAt: new Date().toISOString() },
  { id: "dish_2", name: "白米饭", description: "东北大米蒸制", createdAt: new Date().toISOString() },
  { id: "dish_3", name: "时蔬拼盘", description: "西兰花胡萝卜", createdAt: new Date().toISOString() },
];

const sampleDishIngredients: DishIngredient[] = [
  { id: "di_1", dishId: "dish_1", ingredientId: "ing_1", quantity: 150 },
  { id: "di_2", dishId: "dish_1", ingredientId: "ing_6", quantity: 10 },
  { id: "di_3", dishId: "dish_1", ingredientId: "ing_7", quantity: 8 },
  { id: "di_4", dishId: "dish_2", ingredientId: "ing_2", quantity: 200 },
  { id: "di_5", dishId: "dish_3", ingredientId: "ing_4", quantity: 100 },
  { id: "di_6", dishId: "dish_3", ingredientId: "ing_5", quantity: 50 },
  { id: "di_7", dishId: "dish_3", ingredientId: "ing_6", quantity: 5 },
];

const sampleCombos: Combo[] = [
  { id: "combo_1", name: "减脂鸡胸套餐", description: "健身首选，健康低卡", createdAt: new Date().toISOString() },
];

const sampleComboDishes: ComboDish[] = [
  { id: "cd_1", comboId: "combo_1", dishId: "dish_1", portions: 1 },
  { id: "cd_2", comboId: "combo_1", dishId: "dish_2", portions: 1 },
  { id: "cd_3", comboId: "combo_1", dishId: "dish_3", portions: 1 },
];

interface AppState {
  activeTab: TabKey;
  ingredients: Ingredient[];
  dishes: Dish[];
  dishIngredients: DishIngredient[];
  combos: Combo[];
  comboDishes: ComboDish[];
  pricing: PricingGroup;
  pricingTemplates: PricingTemplate[];
  selectedDishId: string | null;
  selectedComboId: string | null;
  savedPlans: Plan[];
  searchKeyword: string;
  searchField: PlanFilterField;
  loadedPlanId: string | null;
  loadedPlanVersion: number;
  priceAdjustments: IngredientPriceAdjustment[];
  priceAdjScenarios: PriceAdjustmentScenario[];
  activeAdjScenarioId: string | null;
  setActiveTab: (tab: TabKey) => void;
  addIngredient: (data: Omit<Ingredient, "id" | "createdAt">) => void;
  updateIngredient: (id: string, data: Partial<Ingredient>) => void;
  removeIngredient: (id: string) => void;
  addDish: (data: Omit<Dish, "id" | "createdAt">) => void;
  updateDish: (id: string, data: Partial<Dish>) => void;
  removeDish: (id: string) => void;
  setSelectedDish: (id: string | null) => void;
  addDishIngredient: (
    dishId: string,
    ingredientId: string,
    quantity: number
  ) => void;
  updateDishIngredient: (id: string, quantity: number) => void;
  removeDishIngredient: (id: string) => void;
  addCombo: (data: Omit<Combo, "id" | "createdAt">) => void;
  updateCombo: (id: string, data: Partial<Combo>) => void;
  removeCombo: (id: string) => void;
  setSelectedCombo: (id: string | null) => void;
  addComboDish: (comboId: string, dishId: string, portions: number) => void;
  updateComboDish: (id: string, portions: number) => void;
  removeComboDish: (id: string) => void;
  setPricing: (channel: PricingChannel, partial: Partial<PricingPlan>) => void;
  applyPricingGroup: (group: PricingGroup) => void;
  savePricingTemplate: (name: string) => PricingTemplate;
  loadPricingTemplate: (id: string) => void;
  deletePricingTemplate: (id: string) => void;
  saveCurrentPlan: (name: string, keywords: string, asNewVersion?: boolean) => Plan;
  loadPlan: (plan: Plan) => void;
  deleteSavedPlan: (id: string) => void;
  setSearchKeyword: (kw: string) => void;
  setSearchField: (f: PlanFilterField) => void;
  refreshPlans: () => void;
  doSearchPlans: () => void;
  setIngredientPriceAdjustment: (ingredientId: string, deltaPct: number) => void;
  resetPriceAdjustments: () => void;
  applyAdjustmentsToIngredients: () => void;
  savePriceAdjScenario: (name: string) => void;
  loadPriceAdjScenario: (id: string) => void;
  deletePriceAdjScenario: (id: string) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  activeTab: "ingredients",
  ingredients: sampleIngredients,
  dishes: sampleDishes,
  dishIngredients: sampleDishIngredients,
  combos: sampleCombos,
  comboDishes: sampleComboDishes,
  pricing: defaultPricingGroup,
  pricingTemplates: loadPricingTemplates().length > 0
    ? loadPricingTemplates()
    : (() => { savePricingTemplates(defaultPricingTemplates); return defaultPricingTemplates; })(),
  selectedDishId: sampleDishes[0]?.id ?? null,
  selectedComboId: sampleCombos[0]?.id ?? null,
  savedPlans: [],
  searchKeyword: "",
  searchField: "all",
  loadedPlanId: null,
  loadedPlanVersion: 1,
  priceAdjustments: [],
  priceAdjScenarios: loadPriceAdjScenarios(),
  activeAdjScenarioId: null,

  setActiveTab: (tab) => set({ activeTab: tab }),

  addIngredient: (data) =>
    set((s) => ({
      ingredients: [
        ...s.ingredients,
        {
          ...data,
          unitCategory: data.unitCategory ?? categoryForUnit(data.purchaseUnit),
          conversionFactor: data.conversionFactor ?? 1,
          id: genId(),
          createdAt: new Date().toISOString(),
        },
      ],
    })),
  updateIngredient: (id, data) =>
    set((s) => ({
      ingredients: s.ingredients.map((i) =>
        i.id === id ? { ...i, ...data } : i
      ),
    })),
  removeIngredient: (id) =>
    set((s) => ({
      ingredients: s.ingredients.filter((i) => i.id !== id),
      dishIngredients: s.dishIngredients.filter((di) => di.ingredientId !== id),
    })),

  addDish: (data) => {
    const newDish = { ...data, id: genId(), createdAt: new Date().toISOString() };
    set((s) => ({
      dishes: [...s.dishes, newDish],
      selectedDishId: newDish.id,
    }));
  },
  updateDish: (id, data) =>
    set((s) => ({
      dishes: s.dishes.map((d) => (d.id === id ? { ...d, ...data } : d)),
    })),
  removeDish: (id) =>
    set((s) => ({
      dishes: s.dishes.filter((d) => d.id !== id),
      dishIngredients: s.dishIngredients.filter((di) => di.dishId !== id),
      comboDishes: s.comboDishes.filter((cd) => cd.dishId !== id),
      selectedDishId:
        s.selectedDishId === id
          ? s.dishes.find((d) => d.id !== id)?.id ?? null
          : s.selectedDishId,
    })),
  setSelectedDish: (id) => set({ selectedDishId: id }),

  addDishIngredient: (dishId, ingredientId, quantity) => {
    const existing = get().dishIngredients.find(
      (di) => di.dishId === dishId && di.ingredientId === ingredientId
    );
    if (existing) {
      get().updateDishIngredient(existing.id, existing.quantity + quantity);
      return;
    }
    set((s) => ({
      dishIngredients: [
        ...s.dishIngredients,
        { id: genId(), dishId, ingredientId, quantity },
      ],
    }));
  },
  updateDishIngredient: (id, quantity) =>
    set((s) => ({
      dishIngredients: s.dishIngredients.map((di) =>
        di.id === id ? { ...di, quantity } : di
      ),
    })),
  removeDishIngredient: (id) =>
    set((s) => ({
      dishIngredients: s.dishIngredients.filter((di) => di.id !== id),
    })),

  addCombo: (data) => {
    const newCombo = { ...data, id: genId(), createdAt: new Date().toISOString() };
    set((s) => ({
      combos: [...s.combos, newCombo],
      selectedComboId: newCombo.id,
    }));
  },
  updateCombo: (id, data) =>
    set((s) => ({
      combos: s.combos.map((c) => (c.id === id ? { ...c, ...data } : c)),
    })),
  removeCombo: (id) =>
    set((s) => ({
      combos: s.combos.filter((c) => c.id !== id),
      comboDishes: s.comboDishes.filter((cd) => cd.comboId !== id),
      selectedComboId:
        s.selectedComboId === id
          ? s.combos.find((c) => c.id !== id)?.id ?? null
          : s.selectedComboId,
    })),
  setSelectedCombo: (id) => set({ selectedComboId: id }),

  addComboDish: (comboId, dishId, portions) => {
    const existing = get().comboDishes.find(
      (cd) => cd.comboId === comboId && cd.dishId === dishId
    );
    if (existing) {
      get().updateComboDish(existing.id, existing.portions + portions);
      return;
    }
    set((s) => ({
      comboDishes: [
        ...s.comboDishes,
        { id: genId(), comboId, dishId, portions },
      ],
    }));
  },
  updateComboDish: (id, portions) =>
    set((s) => ({
      comboDishes: s.comboDishes.map((cd) =>
        cd.id === id ? { ...cd, portions } : cd
      ),
    })),
  removeComboDish: (id) =>
    set((s) => ({
      comboDishes: s.comboDishes.filter((cd) => cd.id !== id),
    })),

  setPricing: (channel, partial) =>
    set((s) => ({
      pricing: {
        ...s.pricing,
        [channel]: { ...s.pricing[channel], ...partial },
      },
    })),

  applyPricingGroup: (group) => set({ pricing: group }),

  savePricingTemplate: (name) => {
    const tpl: PricingTemplate = {
      id: genId(),
      name,
      pricing: JSON.parse(JSON.stringify(get().pricing)),
      createdAt: new Date().toISOString(),
    };
    const templates = savePricingTemplates([...get().pricingTemplates, tpl]);
    set({ pricingTemplates: templates });
    return tpl;
  },

  loadPricingTemplate: (id) => {
    const tpl = get().pricingTemplates.find((t) => t.id === id);
    if (tpl) set({ pricing: JSON.parse(JSON.stringify(tpl.pricing)) });
  },

  deletePricingTemplate: (id) => {
    const templates = savePricingTemplates(get().pricingTemplates.filter((t) => t.id !== id));
    set({ pricingTemplates: templates });
  },

  saveCurrentPlan: (name, keywords, asNewVersion = false) => {
    const s = get();
    const shouldNew = asNewVersion || !s.loadedPlanId;
    const basePlanId = shouldNew ? s.loadedPlanId ?? undefined : s.loadedPlanId;
    const version = shouldNew
      ? (s.loadedPlanId ? s.loadedPlanVersion + 1 : 1)
      : s.loadedPlanVersion;

    const plan: Plan = {
      id: shouldNew ? genId() : s.loadedPlanId ?? genId(),
      name,
      keywords,
      version,
      basePlanId,
      ingredients: s.ingredients,
      dishes: s.dishes,
      dishIngredients: s.dishIngredients,
      combos: s.combos,
      comboDishes: s.comboDishes,
      pricing: s.pricing,
      savedAt: new Date().toISOString(),
    };
    const plans = savePlan(plan);
    set({
      savedPlans: plans,
      loadedPlanId: plan.id,
      loadedPlanVersion: plan.version,
    });
    return plan;
  },
  loadPlan: (plan) =>
    set({
      ingredients: plan.ingredients.map((i) => ({
        ...i,
        unitCategory: i.unitCategory ?? categoryForUnit(i.purchaseUnit),
        conversionFactor: i.conversionFactor ?? 1,
      })),
      dishes: plan.dishes,
      dishIngredients: plan.dishIngredients,
      combos: plan.combos,
      comboDishes: plan.comboDishes,
      pricing: upgradePricingGroup(plan.pricing),
      selectedDishId: plan.dishes[0]?.id ?? null,
      selectedComboId: plan.combos[0]?.id ?? null,
      loadedPlanId: plan.id,
      loadedPlanVersion: plan.version,
      priceAdjustments: [],
    }),
  deleteSavedPlan: (id) => {
    const plans = deletePlan(id);
    set({ savedPlans: plans });
  },

  setSearchKeyword: (kw) => set({ searchKeyword: kw }),
  setSearchField: (f) => set({ searchField: f }),
  refreshPlans: () => set({ savedPlans: loadPlans() }),
  doSearchPlans: () => {
    const { searchKeyword: kw, searchField: field } = get();
    set({ savedPlans: searchPlans(kw, field) });
  },
  setIngredientPriceAdjustment: (ingredientId, deltaPct) =>
    set((s) => {
      const rest = s.priceAdjustments.filter((a) => a.ingredientId !== ingredientId);
      const next = Math.abs(deltaPct) < 0.001 ? rest : [...rest, { ingredientId, deltaPct }];
      return { priceAdjustments: next };
    }),
  resetPriceAdjustments: () => set({ priceAdjustments: [] }),
  applyAdjustmentsToIngredients: () => {
    const s = get();
    if (s.priceAdjustments.length === 0) return;
    const adjusted = applyPriceAdjustments(s.ingredients, s.priceAdjustments);
    set({ ingredients: adjusted, priceAdjustments: [] });
  },
  savePriceAdjScenario: (name) => {
    const s = get();
    if (s.priceAdjustments.length === 0 || !name.trim()) return;
    const scenario: PriceAdjustmentScenario = {
      id: genId(),
      name: name.trim(),
      adjustments: [...s.priceAdjustments],
      createdAt: new Date().toISOString(),
    };
    const next = savePriceAdjScenarios([...s.priceAdjScenarios, scenario]);
    set({ priceAdjScenarios: next, activeAdjScenarioId: scenario.id });
  },
  loadPriceAdjScenario: (id) => {
    const s = get();
    const scenario = s.priceAdjScenarios.find((p) => p.id === id);
    if (!scenario) return;
    set({
      priceAdjustments: [...scenario.adjustments],
      activeAdjScenarioId: id,
    });
  },
  deletePriceAdjScenario: (id) => {
    const s = get();
    const next = savePriceAdjScenarios(s.priceAdjScenarios.filter((p) => p.id !== id));
    set({
      priceAdjScenarios: next,
      activeAdjScenarioId: s.activeAdjScenarioId === id ? null : s.activeAdjScenarioId,
    });
  },
}));
