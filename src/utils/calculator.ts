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
  UnitCategory,
  SensitivityMatrix,
  MatrixCell,
  PriceVerification,
  VerificationBreakdown,
  IngredientPriceAdjustment,
  PriceAdjustmentImpact,
  DishAdjustmentImpact,
  ComboAdjustmentImpact,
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

export const getUnitCategory = (unit: PurchaseUnit | UseUnit): UnitCategory => {
  if (unit === "个") return "count";
  if (unit === "g" || unit === "kg") return "weight";
  return "volume";
};

export const areUnitsCompatible = (
  purchaseUnit: PurchaseUnit,
  useUnit: UseUnit
): { compatible: boolean; sameCategory: boolean; crossType: boolean } => {
  const pCat = getUnitCategory(purchaseUnit);
  const uCat = getUnitCategory(useUnit);
  const sameCategory = pCat === uCat;
  const crossType = !sameCategory && !(pCat === "count" || uCat === "count");
  const compatible = sameCategory || crossType;
  return { compatible, sameCategory, crossType };
};

const toBaseUnit = (
  qty: number,
  unit: PurchaseUnit | UseUnit,
  conversionFactor = 1
): number => {
  const cat = getUnitCategory(unit);
  switch (unit) {
    case "kg":
      return qty * 1000;
    case "g":
      return qty;
    case "L":
      return cat === "volume" && conversionFactor !== 1
        ? qty * 1000 * conversionFactor
        : qty * 1000;
    case "ml":
      return cat === "volume" && conversionFactor !== 1
        ? qty * conversionFactor
        : qty;
    case "个":
      return qty;
    default:
      return qty;
  }
};

export const buildPurchaseSpecText = (qty: number, unit: PurchaseUnit): string => {
  if (unit === "个") return `${qty}个/份`;
  return `${qty}${unit}`;
};

export type IngredientLike = Omit<Ingredient, "id" | "createdAt"> & { id?: string; createdAt?: string };

export const calcUseUnitPrice = (ingredient: IngredientLike): number => {
  const { purchaseQty, purchaseUnit, useUnit, purchasePrice, conversionFactor } = ingredient;
  if (purchaseQty <= 0 || purchasePrice <= 0) return 0;

  const useUnitBase = toBaseUnit(1, useUnit, conversionFactor);
  const purchaseTotalBase = toBaseUnit(purchaseQty, purchaseUnit, conversionFactor);

  if (purchaseTotalBase <= 0 || useUnitBase <= 0) return 0;
  return (purchasePrice / purchaseTotalBase) * useUnitBase;
};

export const calcEffectiveUnitPrice = (ingredient: IngredientLike): number => {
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
  const {
    grossMarginRate,
    platformFeeRate,
    packagingFee,
    couponAmount,
    couponMerchantShare,
    deliverySubsidy,
    serviceFee,
  } = pricing;

  const gm = Math.min(Math.max(grossMarginRate, 0), 99) / 100;
  const pf = Math.min(Math.max(platformFeeRate, 0), 99) / 100;
  const cmShare = Math.min(Math.max(couponMerchantShare, 0), 100) / 100;

  const couponMerchantPortion = couponAmount * cmShare;
  const couponPlatformPortion = couponAmount - couponMerchantPortion;

  const fixedCosts = comboCost + packagingFee + couponMerchantPortion + deliverySubsidy - serviceFee;
  const denominator = 1 - gm - pf;

  let suggestedPrice: number;
  if (denominator > 1e-9) {
    suggestedPrice = fixedCosts / denominator;
  } else {
    suggestedPrice = Math.max(fixedCosts, 0.01);
  }

  const platformFee = suggestedPrice * pf;
  const platformTakeHome = suggestedPrice - platformFee - couponPlatformPortion;
  const merchantNetIncome = platformTakeHome - packagingFee - deliverySubsidy + serviceFee;
  const profit = merchantNetIncome - comboCost - couponMerchantPortion;
  const reverseProfitRate = suggestedPrice > 0 ? profit / suggestedPrice : 0;
  const costRatio = suggestedPrice > 0 ? comboCost / suggestedPrice : 0;

  const delta = Math.abs(reverseProfitRate - gm);
  const passed = delta < 0.0015;

  return {
    suggestedPrice,
    platformTakeHome,
    merchantNetIncome,
    profit,
    profitRate: gm,
    targetGrossMarginRate: gm,
    verifiedProfitRate: reverseProfitRate,
    verificationDelta: reverseProfitRate - gm,
    verificationPassed: passed,
    costRatio,
    comboCost,
    packagingFee,
    platformFee,
    couponAmount,
    couponMerchantPortion,
    couponPlatformPortion,
    deliverySubsidy,
    serviceFee,
  };
};

export const verifyPricing = (
  comboCost: number,
  pricing: PricingPlan,
  ana: PriceAnalysis
): PriceVerification => {
  const suggestedPrice = ana.suggestedPrice;
  const pf = Math.min(Math.max(pricing.platformFeeRate, 0), 99) / 100;
  const cmShare = Math.min(Math.max(pricing.couponMerchantShare, 0), 100) / 100;
  const couponMerchantPortion = pricing.couponAmount * cmShare;
  const couponPlatformPortion = pricing.couponAmount - couponMerchantPortion;

  const step1 = { step: "S1", label: "① 建议售价", value: suggestedPrice, formula: "用户实付总金额", side: "summary" as const };
  const step2 = { step: "S2", label: "② 平台抽成", value: suggestedPrice * pf, formula: `建议售价 × ${(pf*100).toFixed(1)}%`, side: "platform" as const };
  const step3 = { step: "S3", label: "③ 平台承担券（平台补贴）", value: couponPlatformPortion, formula: `满减券 × ${(1-cmShare)*100}%（仅作为补贴展示，不侵蚀商家利润）`, side: "platform" as const };
  const step4 = { step: "S4", label: "④ 平台结算给商家", value: suggestedPrice - step2.value - step3.value, formula: "① − ② − ③ （平台侧净流出）", side: "platform" as const };
  const step5 = { step: "S5", label: "⑤ 包装费", value: pricing.packagingFee, formula: "商家承担", side: "merchant" as const };
  const step6 = { step: "S6", label: "⑥ 配送补贴", value: pricing.deliverySubsidy, formula: "商家承担", side: "merchant" as const };
  const step7 = { step: "S7", label: "⑦ 服务费（固定收入）", value: pricing.serviceFee, formula: "商家增收", side: "merchant" as const };
  const step8 = { step: "S8", label: "⑧ 商家实收现金", value: step4.value - step5.value - step6.value + step7.value, formula: "④ − ⑤ − ⑥ + ⑦", side: "merchant" as const };
  const step9 = { step: "S9", label: "⑨ 食材成本", value: comboCost, formula: "套餐食材成本", side: "merchant" as const };
  const step10 = { step: "S10", label: "⑩ 商家承担券", value: couponMerchantPortion, formula: `满减券 × ${(cmShare*100).toFixed(1)}%`, side: "merchant" as const };
  const step11 = { step: "S11", label: "⑪ 商家最终利润", value: step8.value - step9.value - step10.value, formula: "⑧ − ⑨ − ⑩", side: "summary" as const };
  const reverseRate = step1.value > 0 ? step11.value / step1.value : 0;
  const targetRate = Math.min(Math.max(pricing.grossMarginRate, 0), 99) / 100;

  const breakdown: VerificationBreakdown[] = [
    step1, step2, step3, step4, step5, step6, step7, step8, step9, step10, step11
  ];

  return {
    passed: Math.abs(reverseRate - targetRate) < 0.0015,
    targetRate,
    reverseRate,
    delta: reverseRate - targetRate,
    deltaAbs: Math.abs(reverseRate - targetRate),
    breakdown,
  };
};

export const applyPriceAdjustments = (
  ingredients: Ingredient[],
  adjustments: IngredientPriceAdjustment[]
): Ingredient[] => {
  const adjMap = new Map(adjustments.map((a) => [a.ingredientId, a.deltaPct]));
  return ingredients.map((ing) => {
    const pct = adjMap.get(ing.id);
    if (pct === undefined || pct === 0) return ing;
    const factor = 1 + Math.min(Math.max(pct, -90), 200) / 100;
    return {
      ...ing,
      purchasePrice: ing.purchasePrice * factor,
    };
  });
};

export const calcAdjustmentImpact = (
  ingredients: Ingredient[],
  dishes: Dish[],
  dishIngredients: DishIngredient[],
  combos: Combo[],
  comboDishes: ComboDish[],
  pricingGroup: PricingGroup,
  adjustments: IngredientPriceAdjustment[]
): {
  ingredients: PriceAdjustmentImpact[];
  dishes: DishAdjustmentImpact[];
  combos: ComboAdjustmentImpact[];
  totalIngredientDelta: number;
} => {
  const adjustedIngredients = applyPriceAdjustments(ingredients, adjustments);
  const adjMap = new Map(adjustments.map((a) => [a.ingredientId, a.deltaPct]));

  const ingImpacts: PriceAdjustmentImpact[] = ingredients.map((orig) => {
    const adj = adjustedIngredients.find((i) => i.id === orig.id) ?? orig;
    const deltaPct = adjMap.get(orig.id) ?? 0;
    return {
      ingredientId: orig.id,
      ingredientName: orig.name,
      originalCost: calcEffectiveUnitPrice(orig),
      adjustedCost: calcEffectiveUnitPrice(adj),
      delta: calcEffectiveUnitPrice(adj) - calcEffectiveUnitPrice(orig),
      deltaPct,
    };
  });

  const origDishCosts = calcAllDishCosts(dishes, dishIngredients, ingredients);
  const adjDishCosts = calcAllDishCosts(dishes, dishIngredients, adjustedIngredients);

  const dishImpacts: DishAdjustmentImpact[] = dishes.map((d) => {
    const orig = origDishCosts.get(d.id)?.totalCost ?? 0;
    const adj = adjDishCosts.get(d.id)?.totalCost ?? 0;
    return {
      dishId: d.id,
      dishName: d.name,
      originalCost: orig,
      adjustedCost: adj,
      delta: adj - orig,
    };
  });

  const comboImpacts: ComboAdjustmentImpact[] = combos.map((c) => {
    const orig = calcComboCost(c, comboDishes, origDishCosts);
    const adj = calcComboCost(c, comboDishes, adjDishCosts);
    return {
      comboId: c.id,
      comboName: c.name,
      originalCost: orig.totalCost,
      adjustedCost: adj.totalCost,
      delta: adj.totalCost - orig.totalCost,
      originalPriceByChannel: calcAllPricingAnalyses(orig.totalCost, pricingGroup),
      adjustedPriceByChannel: calcAllPricingAnalyses(adj.totalCost, pricingGroup),
    };
  });

  const totalIngredientDelta = ingImpacts.reduce((s, i) => s + i.delta, 0);

  return {
    ingredients: ingImpacts,
    dishes: dishImpacts,
    combos: comboImpacts,
    totalIngredientDelta,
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

export const calcSensitivityMatrix = (
  comboCost: number,
  basePlan: PricingPlan,
  options: {
    marginRange?: [number, number, number];
    feeRange?: [number, number, number];
    couponRange?: [number, number, number];
  } = {}
): SensitivityMatrix => {
  const [mStart, mEnd, mStep] = options.marginRange ?? [30, 70, 5];
  const [fStart, fEnd, fStep] = options.feeRange ?? [0, 30, 5];
  const [cStart, cEnd, cStep] = options.couponRange ?? [0, 10, 2];

  const grossMarginRates: number[] = [];
  for (let m = mStart; m <= mEnd + 1e-9; m += mStep) grossMarginRates.push(m);

  const platformFeeRates: number[] = [];
  for (let f = fStart; f <= fEnd + 1e-9; f += fStep) platformFeeRates.push(f);

  const couponAmounts: number[] = [];
  for (let c = cStart; c <= cEnd + 1e-9; c += cStep) couponAmounts.push(c);

  const rows: MatrixCell[][] = [];
  for (const gm of grossMarginRates) {
    const row: MatrixCell[] = [];
    for (const pf of platformFeeRates) {
      for (const coupon of couponAmounts) {
        const ana = calcPriceAnalysis(comboCost, {
          ...basePlan,
          grossMarginRate: gm,
          platformFeeRate: pf,
          couponAmount: coupon,
        });
        row.push({
          grossMarginRate: gm,
          platformFeeRate: pf,
          couponAmount: coupon,
          suggestedPrice: ana.suggestedPrice,
          profit: ana.profit,
          profitRate: ana.profitRate,
        });
      }
    }
    rows.push(row);
  }

  return { grossMarginRates, platformFeeRates, couponAmounts, rows };
};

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

export const exportIngredientsCsv = (
  ingredients: Ingredient[],
  adjustments: IngredientPriceAdjustment[] = []
) => {
  const header = [
    "序号", "食材名称", "单位类别", "采购规格", "采购价(元)", "涨跌幅(%)",
    "调价后采购价(元)", "采购单价(元/单位)", "使用单位", "换算系数",
    "使用单位单价(元)", "损耗率(%)", "损耗后有效单价(元)", "调价后损后单价(元)", "单价差额"
  ];
  const rows: Array<Array<string | number>> = [header];
  const catName: Record<UnitCategory, string> = {
    weight: "重量", volume: "体积", count: "按个"
  };
  const adjMap = new Map(adjustments.map((a) => [a.ingredientId, a.deltaPct]));
  ingredients.forEach((ing, idx) => {
    const deltaPct = adjMap.get(ing.id) ?? 0;
    const adjustedIng = deltaPct !== 0
      ? { ...ing, purchasePrice: ing.purchasePrice * (1 + deltaPct / 100) }
      : ing;
    const useUnitPrice = calcUseUnitPrice(ing);
    const effPrice = calcEffectiveUnitPrice(ing);
    const adjEffPrice = calcEffectiveUnitPrice(adjustedIng);
    const purchaseUnitPrice = ing.purchaseQty > 0 ? ing.purchasePrice / ing.purchaseQty : 0;
    rows.push([
      idx + 1,
      ing.name,
      catName[ing.unitCategory],
      buildPurchaseSpecText(ing.purchaseQty, ing.purchaseUnit),
      ing.purchasePrice.toFixed(2),
      deltaPct !== 0 ? `${deltaPct > 0 ? "+" : ""}${deltaPct}%` : "-",
      adjustedIng.purchasePrice.toFixed(2),
      purchaseUnitPrice.toFixed(4),
      ing.useUnit,
      ing.conversionFactor,
      useUnitPrice.toFixed(4),
      ing.lossRate,
      effPrice.toFixed(4),
      adjEffPrice.toFixed(4),
      (adjEffPrice - effPrice).toFixed(4),
    ]);
  });
  downloadCsv(rowsToCsv(rows), `食材成本表_${new Date().toLocaleDateString("zh-CN").replace(/\//g, "-")}.csv`);
};

export const exportDishesCsv = (
  dishes: Dish[],
  dishIngredients: DishIngredient[],
  ingredients: Ingredient[],
  adjustments: IngredientPriceAdjustment[] = []
) => {
  const header = [
    "菜品", "序号", "食材名称", "采购规格", "用量", "使用单位",
    "采购价(元)", "使用单位单价(元)", "损耗后单价(元)", "小计成本(元)",
    "调价后损后单价(元)", "调价后小计(元)", "差额(元)"
  ];
  const rows: Array<Array<string | number>> = [header];

  const adjusted = adjustments.length > 0 ? applyPriceAdjustments(ingredients, adjustments) : ingredients;
  const adjMap = new Map(adjusted.map((i) => [i.id, i]));

  dishes.forEach((dish) => {
    const detail = calcDishCost(dish, dishIngredients, ingredients);
    const adjDetail = calcDishCost(dish, dishIngredients, adjusted);
    if (detail.ingredients.length === 0) {
      rows.push([dish.name, "-", "（暂无食材）", "", "", "", "", "", "", "", "", "", ""]);
    }
    detail.ingredients.forEach((ing, idx) => {
      const adjIng = adjDetail.ingredients[idx];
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
        adjIng?.effectiveUnitPrice.toFixed(4) ?? ing.effectiveUnitPrice.toFixed(4),
        adjIng?.cost.toFixed(2) ?? ing.cost.toFixed(2),
        ((adjIng?.cost ?? ing.cost) - ing.cost).toFixed(2),
      ]);
    });
    rows.push([dish.name, "", "", "", "", "", "", "", "【单份总成本】", detail.totalCost.toFixed(2), "【调价后】", adjDetail.totalCost.toFixed(2), (adjDetail.totalCost - detail.totalCost).toFixed(2)]);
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
  pricingGroup: PricingGroup,
  adjustments: IngredientPriceAdjustment[] = []
) => {
  const adjusted = adjustments.length > 0 ? applyPriceAdjustments(ingredients, adjustments) : ingredients;
  const pricingHeader = [
    "", "毛利率", "平台抽成", "包装费", "优惠券", "商家承担券", "平台承担券",
    "配送补贴", "服务费", "建议售价", "调价后售价", "售价差额",
    "平台到手", "商家净收入", "预计利润", "调价后利润", "利润差额",
    "利润率", "校验利润率", "校验结果"
  ];
  const channelNames: Record<keyof PricingGroup, string> = {
    dineIn: "堂食",
    selfDelivery: "自营外卖",
    platformDelivery: "平台外卖",
  };

  const rows: Array<Array<string | number>> = [];

  if (adjustments.length > 0) {
    rows.push(["本次调价模拟："]);
    adjustments.forEach((a) => {
      const ing = ingredients.find((i) => i.id === a.ingredientId);
      if (!ing) return;
      const newPrice = ing.purchasePrice * (1 + a.deltaPct / 100);
      rows.push([
        `· ${ing.name}`,
        `原价 ${ing.purchasePrice.toFixed(2)}`,
        `调价 ${newPrice.toFixed(2)}`,
        `${a.deltaPct > 0 ? "+" : ""}${a.deltaPct}%`,
      ]);
    });
    rows.push([]);
  }

  combos.forEach((combo) => {
    const origDishCostMap = calcAllDishCosts(dishes, dishIngredients, ingredients);
    const adjDishCostMap = calcAllDishCosts(dishes, dishIngredients, adjusted);
    const cost = calcComboCost(combo, comboDishes, origDishCostMap);
    const adjCost = calcComboCost(combo, comboDishes, adjDishCostMap);
    rows.push([`套餐：${combo.name}`]);
    if (combo.description) rows.push([`描述：${combo.description}`]);
    rows.push([
      "套餐食材成本(元)", cost.totalCost.toFixed(2),
      "调价后成本", adjCost.totalCost.toFixed(2),
      "差额", (adjCost.totalCost - cost.totalCost).toFixed(2),
      "总份数", cost.totalPortions,
      "单份平均成本", cost.avgCostPerPortion.toFixed(2),
      "调价后单份", adjCost.avgCostPerPortion.toFixed(2),
    ]);
    rows.push([]);
    rows.push(["套餐菜品明细"]);
    rows.push(["序号", "菜品名称", "份数", "单份成本(元)", "调价后单份", "差额", "小计成本(元)", "调价后小计", "小计差额"]);
    cost.dishes.forEach((d, idx) => {
      const adjD = adjCost.dishes[idx];
      rows.push([
        idx + 1, d.dishName, d.portions,
        d.unitCost.toFixed(2), adjD?.unitCost.toFixed(2) ?? d.unitCost.toFixed(2),
        ((adjD?.unitCost ?? d.unitCost) - d.unitCost).toFixed(2),
        d.totalCost.toFixed(2), adjD?.totalCost.toFixed(2) ?? d.totalCost.toFixed(2),
        ((adjD?.totalCost ?? d.totalCost) - d.totalCost).toFixed(2),
      ]);
    });
    rows.push([]);
    rows.push(["三渠道报价方案（已对齐利润率=设置的毛利率目标，含校验闭环）"]);
    rows.push(pricingHeader);
    (Object.keys(pricingGroup) as Array<keyof PricingGroup>).forEach((ch) => {
      const plan = pricingGroup[ch];
      const ana = calcPriceAnalysis(cost.totalCost, plan);
      const adjAna = calcPriceAnalysis(adjCost.totalCost, plan);
      const v = verifyPricing(cost.totalCost, plan, ana);
      rows.push([
        channelNames[ch],
        `${plan.grossMarginRate}%`,
        `${plan.platformFeeRate}%`,
        plan.packagingFee.toFixed(2),
        plan.couponAmount.toFixed(2),
        ana.couponMerchantPortion.toFixed(2),
        ana.couponPlatformPortion.toFixed(2),
        ana.deliverySubsidy.toFixed(2),
        ana.serviceFee.toFixed(2),
        ana.suggestedPrice.toFixed(2),
        adjAna.suggestedPrice.toFixed(2),
        (adjAna.suggestedPrice - ana.suggestedPrice).toFixed(2),
        ana.platformTakeHome.toFixed(2),
        ana.merchantNetIncome.toFixed(2),
        ana.profit.toFixed(2),
        adjAna.profit.toFixed(2),
        (adjAna.profit - ana.profit).toFixed(2),
        formatPercent(ana.profitRate),
        formatPercent(v.reverseRate),
        v.passed ? "通过" : "失败",
      ]);
    });
    rows.push([]);
    rows.push(["==========", "==========", "==========", "==========", "==========", "==========", "==========", "==========", "==========", "==========", "==========", "==========", "==========", "==========", "==========", "==========", "==========", "==========", "==========", "=========="]);
    rows.push([]);
  });

  downloadCsv(rowsToCsv(rows), `套餐报价汇总表_${new Date().toLocaleDateString("zh-CN").replace(/\//g, "-")}.csv`);
};
