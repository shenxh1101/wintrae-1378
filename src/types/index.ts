export type UseUnit = "g" | "ml" | "个";
export type PurchaseUnit = "g" | "kg" | "ml" | "L" | "个";
export type UnitCategory = "weight" | "volume" | "count";

export interface Ingredient {
  id: string;
  name: string;
  purchaseQty: number;
  purchaseUnit: PurchaseUnit;
  purchasePrice: number;
  lossRate: number;
  useUnit: UseUnit;
  unitCategory: UnitCategory;
  conversionFactor: number;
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
  couponMerchantShare: number;
  deliverySubsidy: number;
  serviceFee: number;
}

export interface PricingGroup {
  dineIn: PricingPlan;
  selfDelivery: PricingPlan;
  platformDelivery: PricingPlan;
}

export type PricingChannel = keyof PricingGroup;

export interface PricingTemplate {
  id: string;
  name: string;
  pricing: PricingGroup;
  createdAt: string;
}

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
  merchantNetIncome: number;
  profit: number;
  profitRate: number;
  targetGrossMarginRate: number;
  costRatio: number;
  comboCost: number;
  packagingFee: number;
  platformFee: number;
  couponAmount: number;
  couponMerchantPortion: number;
  couponPlatformPortion: number;
  deliverySubsidy: number;
  serviceFee: number;
  verifiedProfitRate?: number;
  verificationDelta?: number;
  verificationPassed?: boolean;
}

export interface VerificationBreakdown {
  step: string;
  label: string;
  value: number;
  formula: string;
  side: "platform" | "merchant" | "summary";
}

export interface PriceVerification {
  passed: boolean;
  targetRate: number;
  reverseRate: number;
  delta: number;
  deltaAbs: number;
  breakdown: VerificationBreakdown[];
}

export interface IngredientPriceAdjustment {
  ingredientId: string;
  deltaPct: number;
}

export interface PriceAdjustmentScenario {
  id: string;
  name: string;
  adjustments: IngredientPriceAdjustment[];
  createdAt: string;
}

export interface PriceAdjustmentImpact {
  ingredientId: string;
  ingredientName: string;
  originalCost: number;
  adjustedCost: number;
  delta: number;
  deltaPct: number;
}

export interface DishAdjustmentImpact {
  dishId: string;
  dishName: string;
  originalCost: number;
  adjustedCost: number;
  delta: number;
}

export interface ComboAdjustmentImpact {
  comboId: string;
  comboName: string;
  originalCost: number;
  adjustedCost: number;
  delta: number;
  originalPriceByChannel: PricingAnalysisGroup;
  adjustedPriceByChannel: PricingAnalysisGroup;
}


export interface PricingAnalysisGroup {
  dineIn: PriceAnalysis;
  selfDelivery: PriceAnalysis;
  platformDelivery: PriceAnalysis;
}

export interface MatrixCell {
  grossMarginRate: number;
  platformFeeRate: number;
  couponAmount: number;
  suggestedPrice: number;
  profit: number;
  profitRate: number;
}

export interface SensitivityMatrix {
  grossMarginRates: number[];
  platformFeeRates: number[];
  couponAmounts: number[];
  rows: MatrixCell[][];
}

export type TabKey =
  | "ingredients"
  | "dishes"
  | "combos"
  | "pricing"
  | "export";

export type PlanFilterField = "all" | "combo" | "dish" | "ingredient" | "name";
