export interface Ingredient {
  id: string;
  name: string;
  spec: string;
  purchasePrice: number;
  lossRate: number;
  unit: string;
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

export interface Pricing {
  grossMarginRate: number;
  platformFeeRate: number;
  packagingFee: number;
  couponAmount: number;
}

export interface Plan {
  id: string;
  name: string;
  keywords: string;
  ingredients: Ingredient[];
  dishes: Dish[];
  dishIngredients: DishIngredient[];
  combos: Combo[];
  comboDishes: ComboDish[];
  pricing: Pricing;
  savedAt: string;
}

export interface DishCostDetail {
  dishId: string;
  dishName: string;
  ingredients: Array<{
    ingredientId: string;
    ingredientName: string;
    unit: string;
    spec: string;
    quantity: number;
    unitPrice: number;
    effectivePrice: number;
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
}

export type TabKey =
  | "ingredients"
  | "dishes"
  | "combos"
  | "pricing"
  | "export";
