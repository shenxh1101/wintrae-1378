import type {
  Ingredient,
  Dish,
  DishIngredient,
  Combo,
  ComboDish,
  PricingPlan,
  PricingGroup,
  PricingAnalysisGroup,
  DishCostDetail,
  ComboCostDetail,
  PriceAnalysis,
  PurchaseUnit,
  UseUnit,
} from "@/types";

export const formatCurrency = (n: number): string => {
  if (!isFinite(n) || isNaN(n)) return "¥0.00";
  return `¥${n.toFixed(2)}`;
};

export const formatPercent = (n: number): string => {
  if (!isFinite(n) || isNaN(n)) return "0.00%";
  return `${(n * 100).toFixed(2)}%`;
};

export const formatNumber = (n: number, digits = 4): string => {
  if (!isFinite(n) || isNaN(n)) return "0";
  return n.toFixed(digits).replace(/\.?0+$/, "");
};

const toBaseGram = (qty: number, unit: PurchaseUnit | UseUnit): number => {
  switch (unit) {
    case "kg": return qty * 1000;
    case "g": return qty;
    case "L": return qty * 1000;
    case "ml": return qty;
    case "个": return qty;
    default: return qty;
  }
};

export const buildPurchaseSpecText = (qty: number, unit: PurchaseUnit): string => {
  if (unit === "个") return `${qty}个/份`;
  return `${qty}${unit}`;
};

export const calcUseUnitPrice = (ingredient: Ingredient): number => {
  const { purchaseQty, purchaseUnit, useUnit, purchasePrice } = ingredient;
  if (purchaseQty <= 0 || purchasePrice <= 0) return 0;

  const useUnitBase = toBaseGram(1, useUnit);
  const purchaseTotalBase = toBaseGram(purchaseQty, purchaseUnit);

  if (purchaseTotalBase <= 0 || useUnitBase <= 0) return 0;
  return (purchasePrice / purchaseTotalBase) * useUnitBase;
};

export const calcEffectiveUnitPrice = (ingredient: Ingredient): number => {
  const useUnitPrice = calcUseUnitPrice(ingredient);
  const lossFactor = 1 - Math.min(Math.max(ingredient.lossRate, 0), 99) / 100;
  if (lossFactor <= 0) return useUnitPrice;
  return useUnitPrice / lossFactor;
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
    if (!ing) {
      return {
        ingredientId: di.ingredientId,
        ingredientName: "未知食材",
        useUnit: "g" as UseUnit,
        purchaseSpecText: "",
        quantity: di.quantity,
        purchaseUnitPrice: 0,
        useUnitPrice: 0,
        effectiveUnitPrice: 0,
        cost: 0,
      };
    }
    const useUnitPrice = calcUseUnitPrice(ing);
    const effectivePrice = calcEffectiveUnitPrice(ing);
    const purchaseUnitPrice = ing.purchaseQty > 0 ? ing.purchasePrice / ing.purchaseQty : 0;
    return {
      ingredientId: ing.id,
      ingredientName: ing.name,
      useUnit: ing.useUnit,
      purchaseSpecText: buildPurchaseSpecText(ing.purchaseQty, ing.purchaseUnit),
      quantity: di.quantity,
      purchaseUnitPrice,
      useUnitPrice,
      effectiveUnitPrice: effectivePrice,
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
  pricing: PricingPlan
): PriceAnalysis => {
  const { grossMarginRate, platformFeeRate, packagingFee, couponAmount } = pricing;
  const gm = Math.min(Math.max(grossMarginRate, 0), 99) / 100;
  const pf = Math.min(Math.max(platformFeeRate, 0), 99) / 100;

  const denominator = 1 - gm - pf;
  const safeDenominator = denominator > 0.001 ? denominator : 0.001;
  const suggestedPrice =
    denominator > 0 ? (comboCost + packagingFee) / safeDenominator : comboCost + packagingFee;
  const platformFee = suggestedPrice * pf;
  const platformTakeHome = suggestedPrice - platformFee - packagingFee;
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
    packagingFee,
    platformFee,
    couponAmount,
  };
};

export const calcAllPricingAnalyses = (
  comboCost: number,
  pricingGroup: PricingGroup
): PricingAnalysisGroup => ({
  dineIn: calcPriceAnalysis(comboCost, pricingGroup.dineIn),
  selfDelivery: calcPriceAnalysis(comboCost, pricingGroup.selfDelivery),
  platformDelivery: calcPriceAnalysis(comboCost, pricingGroup.platformDelivery),
});

export const genId = (): string => {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
};

const toCsvCell = (value: string | number): string => {
  const s = String(value ?? "");
  if (s.includes(",") || s.includes("\"") || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
};

const rowsToCsv = (rows: Array<Array<string | number>>): string => {
  return rows.map((r) => r.map(toCsvCell).join(",")).join("\n");
};

const downloadCsv = (csv: string, filename: string) => {
  const BOM = "\uFEFF";
  const blob = new Blob([BOM + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const exportIngredientsCsv = (ingredients: Ingredient[]) => {
  const header = ["序号", "食材名称", "采购规格", "采购价(元)", "采购单价(元/单位)", "使用单位", "使用单位单价(元)", "损耗率(%)", "损耗后有效单价(元)"];
  const rows: Array<Array<string | number>> = [header];
  ingredients.forEach((ing, idx) => {
    const useUnitPrice = calcUseUnitPrice(ing);
    const effPrice = calcEffectiveUnitPrice(ing);
    const purchaseUnitPrice = ing.purchaseQty > 0 ? ing.purchasePrice / ing.purchaseQty : 0;
    rows.push([
      idx + 1,
      ing.name,
      buildPurchaseSpecText(ing.purchaseQty, ing.purchaseUnit),
      ing.purchasePrice.toFixed(2),
      purchaseUnitPrice.toFixed(4),
      ing.useUnit,
      useUnitPrice.toFixed(4),
      ing.lossRate,
      effPrice.toFixed(4),
    ]);
  });
  downloadCsv(rowsToCsv(rows), `食材成本表_${new Date().toLocaleDateString("zh-CN").replace(/\//g, "-")}.csv`);
};

export const exportDishesCsv = (
  dishes: Dish[],
  dishIngredients: DishIngredient[],
  ingredients: Ingredient[]
) => {
  const header = ["菜品", "序号", "食材名称", "采购规格", "用量", "使用单位", "采购价(元)", "使用单位单价(元)", "损耗后单价(元)", "小计成本(元)"];
  const rows: Array<Array<string | number>> = [header];

  dishes.forEach((dish) => {
    const detail = calcDishCost(dish, dishIngredients, ingredients);
    if (detail.ingredients.length === 0) {
      rows.push([dish.name, "-", "（暂无食材）", "", "", "", "", "", "", ""]);
    }
    detail.ingredients.forEach((ing, idx) => {
      rows.push([
        dish.name,
        idx + 1,
        ing.ingredientName,
        ing.purchaseSpecText,
        ing.quantity,
        ing.useUnit,
        "",
        ing.useUnitPrice.toFixed(4),
        ing.effectiveUnitPrice.toFixed(4),
        ing.cost.toFixed(2),
      ]);
    });
    rows.push([dish.name, "", "", "", "", "", "", "", "【单份总成本】", detail.totalCost.toFixed(2)]);
    rows.push([]);
  });
  downloadCsv(rowsToCsv(rows), `菜品配方成本表_${new Date().toLocaleDateString("zh-CN").replace(/\//g, "-")}.csv`);
};

export const exportCombosCsv = (
  combos: Combo[],
  comboDishes: ComboDish[],
  dishes: Dish[],
  dishIngredients: DishIngredient[],
  ingredients: Ingredient[],
  pricingGroup: PricingGroup
) => {
  const dishCostMap = calcAllDishCosts(dishes, dishIngredients, ingredients);
  const pricingHeader = ["", "毛利率", "平台抽成", "包装费", "优惠券", "建议售价", "平台到手", "预计利润", "利润率"];
  const channelNames: Record<keyof PricingGroup, string> = {
    dineIn: "堂食",
    selfDelivery: "自营外卖",
    platformDelivery: "平台外卖",
  };

  const rows: Array<Array<string | number>> = [];

  combos.forEach((combo) => {
    const cost = calcComboCost(combo, comboDishes, dishCostMap);
    rows.push([`套餐：${combo.name}`]);
    if (combo.description) rows.push([`描述：${combo.description}`]);
    rows.push(["套餐食材成本(元)", cost.totalCost.toFixed(2), "总份数", cost.totalPortions, "单份平均成本", cost.avgCostPerPortion.toFixed(2)]);
    rows.push([]);
    rows.push(["套餐菜品明细"]);
    rows.push(["序号", "菜品名称", "份数", "单份成本(元)", "小计成本(元)"]);
    cost.dishes.forEach((d, idx) => {
      rows.push([idx + 1, d.dishName, d.portions, d.unitCost.toFixed(2), d.totalCost.toFixed(2)]);
    });
    rows.push([]);
    rows.push(["三渠道报价方案"]);
    rows.push(pricingHeader);
    (Object.keys(pricingGroup) as Array<keyof PricingGroup>).forEach((ch) => {
      const plan = pricingGroup[ch];
      const ana = calcPriceAnalysis(cost.totalCost, plan);
      rows.push([
        channelNames[ch],
        `${plan.grossMarginRate}%`,
        `${plan.platformFeeRate}%`,
        plan.packagingFee.toFixed(2),
        plan.couponAmount.toFixed(2),
        ana.suggestedPrice.toFixed(2),
        ana.platformTakeHome.toFixed(2),
        ana.profit.toFixed(2),
        formatPercent(ana.profitRate),
      ]);
    });
    rows.push([]);
    rows.push(["==========", "==========", "==========", "==========", "==========", "==========", "==========", "==========", "=========="]);
    rows.push([]);
  });

  downloadCsv(rowsToCsv(rows), `套餐报价汇总表_${new Date().toLocaleDateString("zh-CN").replace(/\//g, "-")}.csv`);
};
