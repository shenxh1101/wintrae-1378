import type {
  Ingredient,
  Dish,
  DishIngredient,
  Combo,
  ComboDish,
  Pricing,
  DishCostDetail,
  ComboCostDetail,
  PriceAnalysis,
} from "@/types";

export const formatCurrency = (n: number): string => {
  if (!isFinite(n) || isNaN(n)) return "¥0.00";
  return `¥${n.toFixed(2)}`;
};

export const formatPercent = (n: number): string => {
  if (!isFinite(n) || isNaN(n)) return "0.00%";
  return `${(n * 100).toFixed(2)}%`;
};

export const calcEffectiveUnitPrice = (ingredient: Ingredient): number => {
  const lossFactor = 1 - Math.min(Math.max(ingredient.lossRate, 0), 0.99) / 100;
  if (lossFactor <= 0) return ingredient.purchasePrice;
  return ingredient.purchasePrice / lossFactor;
};

export const calcDishCost = (
  dish: Dish,
  dishIngredients: DishIngredient[],
  ingredients: Ingredient[]
): DishCostDetail => {
  const ingMap = new Map(ingredients.map((i) => [i.id, i]));
  const dishIngs = dishIngredients.filter((di) => di.dishId === dish.id);

  const details = dishIngs.map((di) => {
    const ing = ingMap.get(di.ingredientId);
    const unitPrice = ing?.purchasePrice ?? 0;
    const effectivePrice = ing ? calcEffectiveUnitPrice(ing) : 0;
    return {
      ingredientId: di.ingredientId,
      ingredientName: ing?.name ?? "未知食材",
      unit: ing?.unit ?? "",
      spec: ing?.spec ?? "",
      quantity: di.quantity,
      unitPrice,
      effectivePrice,
      cost: effectivePrice * di.quantity,
    };
  });

  const totalCost = details.reduce((sum, d) => sum + d.cost, 0);

  return {
    dishId: dish.id,
    dishName: dish.name,
    ingredients: details,
    totalCost,
  };
};

export const calcAllDishCosts = (
  dishes: Dish[],
  dishIngredients: DishIngredient[],
  ingredients: Ingredient[]
): Map<string, DishCostDetail> => {
  const map = new Map<string, DishCostDetail>();
  dishes.forEach((d) => {
    map.set(d.id, calcDishCost(d, dishIngredients, ingredients));
  });
  return map;
};

export const calcComboCost = (
  combo: Combo,
  comboDishes: ComboDish[],
  dishCostMap: Map<string, DishCostDetail>
): ComboCostDetail => {
  const cDishes = comboDishes.filter((cd) => cd.comboId === combo.id);
  const dishDetails = cDishes.map((cd) => {
    const dc = dishCostMap.get(cd.dishId);
    const unitCost = dc?.totalCost ?? 0;
    return {
      dishId: cd.dishId,
      dishName: dc?.dishName ?? "未知菜品",
      portions: cd.portions,
      unitCost,
      totalCost: unitCost * cd.portions,
    };
  });

  const totalCost = dishDetails.reduce((sum, d) => sum + d.totalCost, 0);
  const totalPortions = dishDetails.reduce((sum, d) => sum + d.portions, 0);
  const avgCostPerPortion = totalPortions > 0 ? totalCost / totalPortions : 0;

  return {
    comboId: combo.id,
    comboName: combo.name,
    dishes: dishDetails,
    totalCost,
    totalPortions,
    avgCostPerPortion,
  };
};

export const calcPriceAnalysis = (
  comboCost: number,
  pricing: Pricing
): PriceAnalysis => {
  const { grossMarginRate, platformFeeRate, packagingFee, couponAmount } =
    pricing;
  const gm = Math.min(Math.max(grossMarginRate, 0), 99) / 100;
  const pf = Math.min(Math.max(platformFeeRate, 0), 99) / 100;

  const denominator = 1 - gm - pf;
  const suggestedPrice =
    denominator > 0 ? (comboCost + packagingFee) / denominator : comboCost + packagingFee;
  const platformTakeHome = suggestedPrice * (1 - pf) - packagingFee;
  const profit = platformTakeHome - comboCost - couponAmount;
  const profitRate = suggestedPrice > 0 ? profit / suggestedPrice : 0;
  const costRatio = suggestedPrice > 0 ? comboCost / suggestedPrice : 0;

  return {
    suggestedPrice,
    platformTakeHome,
    profit,
    profitRate,
    costRatio,
    comboCost,
  };
};

export const genId = (): string => {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
};
