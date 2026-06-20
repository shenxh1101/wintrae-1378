import { create } from "zustand";
import type {
  Ingredient,
  Dish,
  DishIngredient,
  Combo,
  ComboDish,
  Pricing,
  Plan,
  TabKey,
} from "@/types";
import { genId } from "@/utils/calculator";
import { savePlan, loadPlans, deletePlan, searchPlans } from "@/utils/storage";

const defaultPricing: Pricing = {
  grossMarginRate: 50,
  platformFeeRate: 20,
  packagingFee: 2,
  couponAmount: 0,
};

interface AppState {
  activeTab: TabKey;
  ingredients: Ingredient[];
  dishes: Dish[];
  dishIngredients: DishIngredient[];
  combos: Combo[];
  comboDishes: ComboDish[];
  pricing: Pricing;
  selectedDishId: string | null;
  selectedComboId: string | null;
  savedPlans: Plan[];
  searchKeyword: string;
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
  setPricing: (pricing: Partial<Pricing>) => void;
  saveCurrentPlan: (name: string, keywords: string) => Plan;
  loadPlan: (plan: Plan) => void;
  deleteSavedPlan: (id: string) => void;
  setSearchKeyword: (kw: string) => void;
  refreshPlans: () => void;
  doSearchPlans: () => void;
}

const sampleIngredients: Ingredient[] = [
  { id: "ing_1", name: "鸡胸肉", spec: "500g", purchasePrice: 18, lossRate: 5, unit: "g", createdAt: new Date().toISOString() },
  { id: "ing_2", name: "大米", spec: "5kg", purchasePrice: 35, lossRate: 0, unit: "g", createdAt: new Date().toISOString() },
  { id: "ing_3", name: "鸡蛋", spec: "个", purchasePrice: 1.2, lossRate: 2, unit: "个", createdAt: new Date().toISOString() },
  { id: "ing_4", name: "西兰花", spec: "500g", purchasePrice: 6, lossRate: 15, unit: "g", createdAt: new Date().toISOString() },
  { id: "ing_5", name: "胡萝卜", spec: "500g", purchasePrice: 3, lossRate: 10, unit: "g", createdAt: new Date().toISOString() },
  { id: "ing_6", name: "食用油", spec: "5L", purchasePrice: 70, lossRate: 0, unit: "ml", createdAt: new Date().toISOString() },
  { id: "ing_7", name: "生抽", spec: "500ml", purchasePrice: 12, lossRate: 0, unit: "ml", createdAt: new Date().toISOString() },
  { id: "ing_8", name: "米饭盒", spec: "个", purchasePrice: 0.5, lossRate: 0, unit: "个", createdAt: new Date().toISOString() },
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

export const useAppStore = create<AppState>((set, get) => ({
  activeTab: "ingredients",
  ingredients: sampleIngredients,
  dishes: sampleDishes,
  dishIngredients: sampleDishIngredients,
  combos: sampleCombos,
  comboDishes: sampleComboDishes,
  pricing: defaultPricing,
  selectedDishId: sampleDishes[0]?.id ?? null,
  selectedComboId: sampleCombos[0]?.id ?? null,
  savedPlans: [],
  searchKeyword: "",

  setActiveTab: (tab) => set({ activeTab: tab }),

  addIngredient: (data) =>
    set((s) => ({
      ingredients: [
        ...s.ingredients,
        { ...data, id: genId(), createdAt: new Date().toISOString() },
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

  setPricing: (pricing) =>
    set((s) => ({ pricing: { ...s.pricing, ...pricing } })),

  saveCurrentPlan: (name, keywords) => {
    const s = get();
    const plan: Plan = {
      id: genId(),
      name,
      keywords,
      ingredients: s.ingredients,
      dishes: s.dishes,
      dishIngredients: s.dishIngredients,
      combos: s.combos,
      comboDishes: s.comboDishes,
      pricing: s.pricing,
      savedAt: new Date().toISOString(),
    };
    const plans = savePlan(plan);
    set({ savedPlans: plans });
    return plan;
  },
  loadPlan: (plan) =>
    set({
      ingredients: plan.ingredients,
      dishes: plan.dishes,
      dishIngredients: plan.dishIngredients,
      combos: plan.combos,
      comboDishes: plan.comboDishes,
      pricing: plan.pricing,
      selectedDishId: plan.dishes[0]?.id ?? null,
      selectedComboId: plan.combos[0]?.id ?? null,
    }),
  deleteSavedPlan: (id) => {
    const plans = deletePlan(id);
    set({ savedPlans: plans });
  },

  setSearchKeyword: (kw) => set({ searchKeyword: kw }),
  refreshPlans: () => set({ savedPlans: loadPlans() }),
  doSearchPlans: () => {
    const kw = get().searchKeyword;
    set({ savedPlans: searchPlans(kw) });
  },
}));
