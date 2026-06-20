export type UseUnit = "g" | "ml" | "个";
export type PurchaseUnit = "g" | "kg" | "ml" | "L" | "个";

export interface Ingredient {
  id: string;
  name: string;
  purchaseQty: number;
  purchaseUnit: PurchaseUnit;
  purchasePrice: number;
  lossRate: number;
  useUnit: UseUnit;
  createdAt: string;
}

export interface Dish {
  id: string;
  name: string;
  description: string;
  createdAt: string;
}

export interface DishIngredient {
  id: string;
  dishId: string;
  ingredientId: string;
  quantity: number;
}

export interface Combo {
  id: string;
  name: string;
  description: string;
  createdAt: string;
}

export interface ComboDish {
  id: string;
  comboId: string;
  dishId: string;
  portions: number;
}

export interface PricingPlan {
  grossMarginRate: number;
  platformFeeRate: number;
  packagingFee: number;
  couponAmount: number;
}

export interface PricingGroup {
  dineIn: PricingPlan;
  selfDelivery: PricingPlan;
  platformDelivery: PricingPlan;
}

export type PricingChannel = keyof PricingGroup;

export interface Plan {
  id: string;
  name: string;
  keywords: string;
  version: number;
  basePlanId?: string;
  ingredients: Ingredient[];
  dishes: Dish[];
  dishIngredients: DishIngredient[];
  combos: Combo[];
  comboDishes: ComboDish[];
  pricing: PricingGroup;
  savedAt: string;
}

export interface DishCostDetail {
  dishId: string;
  dishName: string;
  ingredients: Array<{
    ingredientId: string;
    ingredientName: string;
    useUnit: UseUnit;
    purchaseSpecText: string;
    quantity: number;
    purchaseUnitPrice: number;
    useUnitPrice: number;
    effectiveUnitPrice: number;
    cost: number;
  }>;
  totalCost: number;
}

export interface ComboCostDetail {
  comboId: string;
  comboName: string;
  dishes: Array<{
    dishId: string;
    dishName: string;
    portions: number;
    unitCost: number;
    totalCost: number;
  }>;
  totalCost: number;
  totalPortions: number;
  avgCostPerPortion: number;
}

export interface PriceAnalysis {
  suggestedPrice: number;
  platformTakeHome: number;
  profit: number;
  profitRate: number;
  costRatio: number;
  comboCost: number;
  packagingFee: number;
  platformFee: number;
  couponAmount: number;
}

export interface PricingAnalysisGroup {
  dineIn: PriceAnalysis;
  selfDelivery: PriceAnalysis;
  platformDelivery: PriceAnalysis;
}

export type TabKey =
  | "ingredients"
  | "dishes"
  | "combos"
  | "pricing"
  | "export";

export type PlanFilterField = "all" | "combo" | "dish" | "ingredient" | "name";
