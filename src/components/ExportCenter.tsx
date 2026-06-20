import { useState, useEffect, useMemo } from "react";
import {
  Download,
  Copy,
  Printer,
  Save,
  Search,
  Trash2,
  FolderOpen,
  Check,
  FileSpreadsheet,
  History,
  GitBranchPlus,
  Filter,
  UtensilsCrossed,
  ChefHat,
  Carrot,
  Tag,
  ScanSearch,
  Gauge,
  TrendingUp,
  ArrowRight,
} from "lucide-react";
import { useAppStore } from "@/store";
import {
  formatCurrency,
  formatPercent,
  calcAllDishCosts,
  calcComboCost,
  calcAllPricingAnalyses,
  calcDishCost,
  exportIngredientsCsv,
  exportDishesCsv,
  exportCombosCsv,
  verifyPricing,
  calcAdjustmentImpact,
} from "@/utils/calculator";
import type { PlanFilterField, PricingGroup, PricingChannel } from "@/types";

const filterOptions: Array<{ value: PlanFilterField; label: string; Icon: typeof Tag }> = [
  { value: "all", label: "全部", Icon: Filter },
  { value: "name", label: "方案名/关键词", Icon: Tag },
  { value: "combo", label: "套餐名", Icon: UtensilsCrossed },
  { value: "dish", label: "菜品名", Icon: ChefHat },
  { value: "ingredient", label: "食材名", Icon: Carrot },
];

const channelNames: Record<PricingChannel, string> = {
  dineIn: "堂食",
  selfDelivery: "自营外卖",
  platformDelivery: "平台外卖",
};

const channelSub: Record<PricingChannel, string> = {
  dineIn: "到店消费",
  selfDelivery: "自配送/小程序",
  platformDelivery: "美团/饿了么",
};

export default function ExportCenter() {
  const state = useAppStore();
  const {
    ingredients,
    dishes,
    dishIngredients,
    combos,
    comboDishes,
    pricing,
    selectedComboId,
    savedPlans,
    searchKeyword,
    searchField,
    loadedPlanId,
    loadedPlanVersion,
    setSearchKeyword,
    setSearchField,
    saveCurrentPlan,
    loadPlan,
    deleteSavedPlan,
    refreshPlans,
    doSearchPlans,
    priceAdjustments,
  } = state;

  const [planName, setPlanName] = useState("");
  const [planKeywords, setPlanKeywords] = useState("");
  const [copySuccess, setCopySuccess] = useState<string | null>(null);

  useEffect(() => {
    refreshPlans();
  }, [refreshPlans]);

  const selectedCombo = combos.find((c) => c.id === selectedComboId);
  const dishCostMap = calcAllDishCosts(dishes, dishIngredients, ingredients);
  const comboCostDetail = selectedCombo
    ? calcComboCost(selectedCombo, comboDishes, dishCostMap)
    : null;
  const analyses = comboCostDetail
    ? calcAllPricingAnalyses(comboCostDetail.totalCost, pricing)
    : null;

  const loadedPlan = useMemo(
    () => savedPlans.find((p) => p.id === loadedPlanId),
    [savedPlans, loadedPlanId]
  );

  const adjustmentImpact = useMemo(
    () =>
      calcAdjustmentImpact(
        ingredients,
        dishes,
        dishIngredients,
        combos,
        comboDishes,
        pricing,
        priceAdjustments
      ),
    [ingredients, dishes, dishIngredients, combos, comboDishes, pricing, priceAdjustments]
  );

  const verificationMap = useMemo(() => {
    if (!comboCostDetail || !analyses) return null;
    const result = new Map<PricingChannel, ReturnType<typeof verifyPricing>>();
    (Object.keys(pricing) as PricingChannel[]).forEach((ch) => {
      result.set(ch, verifyPricing(comboCostDetail.totalCost, pricing[ch], analyses[ch]));
    });
    return result;
  }, [comboCostDetail, pricing, analyses]);

  const handleSave = (asNew: boolean) => {
    if (!planName.trim()) {
      alert("请输入方案名称");
      return;
    }
    saveCurrentPlan(planName, planKeywords, asNew);
    setPlanName("");
    setPlanKeywords("");
  };

  const generateQuoteText = (): string => {
    const lines: string[] = [];
    lines.push("═══════════════════════════════════════════════");
    lines.push("             🍽️  餐 饮 套 餐 报 价 单");
    lines.push("═══════════════════════════════════════════════");
    lines.push(`生成时间：${new Date().toLocaleString("zh-CN")}`);
    if (loadedPlan) {
      lines.push(`方案：${loadedPlan.name}${loadedPlan.keywords ? `（关键词：${loadedPlan.keywords}）` : ""} · v${loadedPlan.version}`);
    } else {
      lines.push("方案：当前临时方案（未保存）");
    }
    lines.push("");

    lines.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    lines.push("📊 定价关键参数");
    lines.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    (Object.keys(pricing) as PricingChannel[]).forEach((ch) => {
      const plan = pricing[ch];
      lines.push(
        `【${channelNames[ch]} - ${channelSub[ch]}】`
      );
      lines.push(
        `  毛利率 ${plan.grossMarginRate}% ｜ 抽成 ${plan.platformFeeRate}% ｜ 包装 ${formatCurrency(plan.packagingFee)} ｜ 券 ${formatCurrency(plan.couponAmount)}`
      );
      lines.push(
        `  券商家承担 ${plan.couponMerchantShare}% ｜ 配送补贴 ${formatCurrency(plan.deliverySubsidy)} ｜ 服务费 ${formatCurrency(plan.serviceFee)}`
      );
    });
    lines.push("");

    if (priceAdjustments.length > 0) {
      lines.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      lines.push("📈 本次食材调价模拟（未应用原价）");
      lines.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      priceAdjustments.forEach((a) => {
        const ing = ingredients.find((i) => i.id === a.ingredientId);
        if (!ing) return;
        const newPrice = ing.purchasePrice * (1 + a.deltaPct / 100);
        lines.push(
          `  · ${ing.name}：${formatCurrency(ing.purchasePrice)} → ${formatCurrency(newPrice)}（${a.deltaPct > 0 ? "+" : ""}${a.deltaPct}%）`
        );
      });
      const currentComboImpact = adjustmentImpact.combos.find((c) => c.comboId === selectedComboId);
      if (currentComboImpact) {
        lines.push("");
        lines.push(
          `  ▶ 当前套餐【${currentComboImpact.comboName}】成本变化：${formatCurrency(currentComboImpact.originalCost)} → ${formatCurrency(currentComboImpact.adjustedCost)}（${currentComboImpact.delta > 0 ? "+" : ""}${formatCurrency(currentComboImpact.delta)}）`
        );
      }
      lines.push("");
    }

    combos.forEach((combo) => {
      const cost = calcComboCost(combo, comboDishes, dishCostMap);
      const anas = calcAllPricingAnalyses(cost.totalCost, pricing as PricingGroup);
      const cb = adjustmentImpact.combos.find((c) => c.comboId === combo.id);
      lines.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      lines.push(`🍱 套餐：${combo.name}${combo.description ? `  —  ${combo.description}` : ""}`);
      lines.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      lines.push(`  · 套餐食材成本：${formatCurrency(cost.totalCost)}`);
      lines.push(`  · 总份数：${cost.totalPortions}份（单份平均 ${formatCurrency(cost.avgCostPerPortion)}）`);
      if (cb && Math.abs(cb.delta) > 0.001) {
        lines.push(
          `  · 调价后成本：${formatCurrency(cb.adjustedCost)}（差额 ${cb.delta > 0 ? "+" : ""}${formatCurrency(cb.delta)}）`
        );
      }
      lines.push("");
      lines.push("  ── 套餐菜品 ──");
      cost.dishes.forEach((d, i) => {
        lines.push(
          `  ${i + 1}. ${d.dishName} × ${d.portions}份  单份${formatCurrency(d.unitCost)}  小计${formatCurrency(d.totalCost)}`
        );
      });
      lines.push("");
      lines.push("  ── 三渠道报价（利润率已与目标毛利率对齐） ──");
      (Object.keys(anas) as PricingChannel[]).forEach((ch) => {
        const plan = (pricing as PricingGroup)[ch];
        const a = anas[ch];
        const v = verificationMap?.get(ch);
        const cbAdj = cb?.adjustedPriceByChannel[ch];
        const priceDiff = cbAdj ? cbAdj.suggestedPrice - a.suggestedPrice : 0;
        lines.push(
          `  【${channelNames[ch]}】`
        );
        lines.push(
          `     建议售价 ${formatCurrency(a.suggestedPrice)}${cbAdj && Math.abs(priceDiff) > 0.005 ? `（调价后 ${formatCurrency(cbAdj.suggestedPrice)}，${priceDiff > 0 ? "加价 " : "让利 "}${formatCurrency(Math.abs(priceDiff))}）` : ""}`
        );
        lines.push(
          `     平台到手 ${formatCurrency(a.platformTakeHome)} ｜ 商家实收 ${formatCurrency(a.merchantNetIncome)} ｜ 利润 ${formatCurrency(a.profit)}`
        );
        lines.push(
          `     目标毛利率 ${formatPercent(a.targetGrossMarginRate)}｜ 校验利润率 ${v ? formatPercent(v.reverseRate) : formatPercent(a.verifiedProfitRate ?? a.profitRate)}｜ ${v ? (v.passed ? "✅ 校验通过" : "⚠ 校验失败") : ""}`
        );
      });
      lines.push("");
      lines.push("───────────────────────────────────────────────");
      lines.push("");
    });

    if (verificationMap) {
      lines.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      lines.push("🔍 定价闭环校验（建议售价反算最终利润）");
      lines.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      (Object.keys(pricing) as PricingChannel[]).forEach((ch) => {
        const v = verificationMap.get(ch)!;
        lines.push(
          `【${channelNames[ch]}】${v.passed ? " ✅ 通过" : " ⚠ 失败"}`
        );
        lines.push(`  目标毛利率 ${formatPercent(v.targetRate)}｜ 反算利润率 ${formatPercent(v.reverseRate)}｜ 差异 ${(v.delta * 100).toFixed(3)}pp`);
        v.breakdown.forEach((b) => {
          lines.push(`  ${b.label} = ${formatCurrency(b.value)}  [${b.formula}]`);
        });
        lines.push("");
      });
    }

    lines.push("【菜品成本明细汇总】");
    dishes.forEach((dish) => {
      const cost = calcDishCost(dish, dishIngredients, ingredients);
      lines.push(`\n  ▶ ${dish.name}  单份成本 ${formatCurrency(cost.totalCost)}`);
      cost.ingredients.forEach((ing) => {
        lines.push(
          `      · ${ing.ingredientName} ${ing.quantity}${ing.useUnit} × 损后${formatCurrency(ing.effectiveUnitPrice)} = ${formatCurrency(ing.cost)}`
        );
      });
    });

    lines.push("");
    lines.push("═══════════════════════════════════════════════");
    lines.push("注：报价已按「利润率 = 设置的毛利率目标」严格对齐；平台承担的优惠券不会侵蚀商家利润。");
    lines.push("═══════════════════════════════════════════════");
    return lines.join("\n");
  };

  const handleCopyQuote = async () => {
    const text = generateQuoteText();
    try {
      await navigator.clipboard.writeText(text);
      setCopySuccess("quote");
      setTimeout(() => setCopySuccess(null), 2000);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopySuccess("quote");
      setTimeout(() => setCopySuccess(null), 2000);
    }
  };

  const handlePrintCost = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const currentComboImpact = adjustmentImpact.combos.find((c) => c.comboId === selectedComboId);

    const currentPlanName = loadedPlan
      ? `${loadedPlan.name}${loadedPlan.keywords ? `（关键词：${loadedPlan.keywords}）` : ""} · v${loadedPlan.version}`
      : "当前临时方案（未保存）";

    const priceAdjHtml =
      priceAdjustments.length > 0
        ? `
          <h2 style="border-left:4px solid #e67e22;padding-left:10px;margin-top:24px;color:#333;font-size:18px;">食材调价模拟（未应用）</h2>
          <div style="padding:12px;border-radius:8px;background:#FFFBF0;border:1px solid #FFE4B5;">
            ${priceAdjustments
              .map((a) => {
                const ing = ingredients.find((i) => i.id === a.ingredientId);
                if (!ing) return "";
                const newPrice = ing.purchasePrice * (1 + a.deltaPct / 100);
                return `<div style="padding:4px 0;border-bottom:1px dotted #eee;font-size:13px;">
                  <b>${ing.name}</b>：${formatCurrency(ing.purchasePrice)} → <span style="color:${a.deltaPct > 0 ? "#d63031" : "#00b894"}">${formatCurrency(newPrice)}（${a.deltaPct > 0 ? "+" : ""}${a.deltaPct}%）</span>
                </div>`;
              })
              .join("")}
            ${
              currentComboImpact
                ? `<div style="margin-top:8px;padding-top:8px;border-top:1px solid #eee;font-weight:bold;">
                    套餐【${currentComboImpact.comboName}】成本：${formatCurrency(currentComboImpact.originalCost)} →
                    ${formatCurrency(currentComboImpact.adjustedCost)}
                    （差额 <span style="color:${currentComboImpact.delta > 0 ? "#d63031" : "#00b894"}">${currentComboImpact.delta > 0 ? "+" : ""}${formatCurrency(currentComboImpact.delta)}</span>）
                  </div>`
                : ""
            }
          </div>`
        : "";

    const allCombosHtml = combos
      .map((combo) => {
        const cost = calcComboCost(combo, comboDishes, dishCostMap);
        const anas = calcAllPricingAnalyses(cost.totalCost, pricing as PricingGroup);
        const cb = adjustmentImpact.combos.find((c) => c.comboId === combo.id);
        const dishRows = cost.dishes
          .map(
            (d) => `
            <tr>
              <td style="padding:6px 12px;border-bottom:1px solid #eee;">${d.dishName}</td>
              <td style="padding:6px 12px;border-bottom:1px solid #eee;text-align:right;">${d.portions}份</td>
              <td style="padding:6px 12px;border-bottom:1px solid #eee;text-align:right;">${formatCurrency(d.unitCost)}</td>
              <td style="padding:6px 12px;border-bottom:1px solid #eee;text-align:right;">${formatCurrency(d.totalCost)}</td>
            </tr>`
          )
          .join("");
        const channelsHtml = (Object.keys(anas) as PricingChannel[])
          .map((ch) => {
            const plan = (pricing as PricingGroup)[ch];
            const a = anas[ch];
            const v = verificationMap?.get(ch);
            const cbAdj = cb?.adjustedPriceByChannel[ch];
            const diff = cbAdj ? cbAdj.suggestedPrice - a.suggestedPrice : 0;
            return `
              <div style="flex:1;min-width:220px;padding:12px;border-radius:8px;background:#FFF8F0;border:1px solid #FFE8D4;">
                <p style="margin:0 0 6px;font-weight:bold;color:#FF6B35;">${channelNames[ch]} <span style="font-weight:normal;font-size:12px;color:#888;">（${channelSub[ch]}）</span></p>
                <p style="margin:2px 0;font-size:13px;">售价 <b style="color:#FF6B35;font-size:16px;">${formatCurrency(a.suggestedPrice)}</b>${
                  cbAdj && Math.abs(diff) > 0.005
                    ? ` → <b style="color:${diff > 0 ? "#d63031" : "#00b894"}">${formatCurrency(cbAdj.suggestedPrice)}</b>（${diff > 0 ? "加价" : "让利"} ${formatCurrency(Math.abs(diff))}）`
                    : ""
                }</p>
                <p style="margin:2px 0;font-size:12px;color:#666;">毛利${plan.grossMarginRate}% · 抽成${plan.platformFeeRate}% · 包装${formatCurrency(plan.packagingFee)} · 券${formatCurrency(plan.couponAmount)}</p>
                <p style="margin:2px 0;font-size:12px;color:#666;">券商家承担${plan.couponMerchantShare}% · 补贴${formatCurrency(plan.deliverySubsidy)} · 服务费${formatCurrency(plan.serviceFee)}</p>
                <p style="margin:4px 0 0;font-size:13px;">到手 ${formatCurrency(a.platformTakeHome)} · 实收 ${formatCurrency(a.merchantNetIncome)} · 利润 <b style="color:#2D5016">${formatCurrency(a.profit)}</b> (${formatPercent(a.profitRate)})</p>
                ${v ? `<p style="margin:4px 0 0;font-size:11px;color:${v.passed ? "#00b894" : "#d63031"};">${v.passed ? "✅" : "⚠"} 校验：目标${formatPercent(v.targetRate)} 反算${formatPercent(v.reverseRate)} 差异${(v.delta * 100).toFixed(3)}pp ${v.passed ? "通过" : "失败"}</p>` : ""}
              </div>`;
          })
          .join("");
        return `
          <div style="margin-bottom:28px;page-break-inside:avoid;">
            <h3 style="margin:0 0 4px;font-size:17px;color:#333;">🍱 ${combo.name}</h3>
            ${combo.description ? `<p style="margin:0 0 8px;color:#888;font-size:13px;">${combo.description}</p>` : ""}
            <p style="margin:0 0 8px;font-size:13px;">套餐成本 <b>${formatCurrency(cost.totalCost)}</b> · 共<b>${cost.totalPortions}</b>份 · 单份平均 <b>${formatCurrency(cost.avgCostPerPortion)}</b>${
              cb && Math.abs(cb.delta) > 0.001
                ? ` · 调价后 <b style="color:${cb.delta > 0 ? "#d63031" : "#00b894"}">${formatCurrency(cb.adjustedCost)}</b>（${cb.delta > 0 ? "+" : ""}${formatCurrency(cb.delta)}）`
                : ""
            }</p>
            <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:10px;">
              <thead><tr style="background:#FFF5EC;">
                <th style="padding:8px 12px;text-align:left;border-bottom:2px solid #FFD0A8;">菜品</th>
                <th style="padding:8px 12px;text-align:right;border-bottom:2px solid #FFD0A8;">份数</th>
                <th style="padding:8px 12px;text-align:right;border-bottom:2px solid #FFD0A8;">单份成本</th>
                <th style="padding:8px 12px;text-align:right;border-bottom:2px solid #FFD0A8;">小计</th>
              </tr></thead>
              <tbody>${dishRows || '<tr><td colspan="4" style="padding:16px;text-align:center;color:#999;">暂无菜品</td></tr>'}</tbody>
            </table>
            <p style="margin:0 0 6px;font-weight:bold;font-size:13px;color:#FF6B35;">📊 三渠道报价（利润率已对齐目标）</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">${channelsHtml}</div>
          </div>`;
      })
      .join("");

    const dishesHtml = dishes
      .map((dish) => {
        const cost = calcDishCost(dish, dishIngredients, ingredients);
        const rows = cost.ingredients
          .map(
            (ing) => `
            <tr>
              <td style="padding:6px 12px;border-bottom:1px solid #eee;">${ing.ingredientName}</td>
              <td style="padding:6px 12px;border-bottom:1px solid #eee;text-align:right;">${ing.quantity}${ing.useUnit}</td>
              <td style="padding:6px 12px;border-bottom:1px solid #eee;font-size:12px;color:#666;text-align:right;">${ing.purchaseSpecText}</td>
              <td style="padding:6px 12px;border-bottom:1px solid #eee;text-align:right;">${formatCurrency(ing.effectiveUnitPrice)}</td>
              <td style="padding:6px 12px;border-bottom:1px solid #eee;text-align:right;">${formatCurrency(ing.cost)}</td>
            </tr>`
          )
          .join("");
        return `
          <div style="margin-bottom:24px;">
            <h3 style="margin:0 0 4px;font-size:15px;color:#333;">🥘 ${dish.name} <span style="font-size:13px;color:#FF6B35;">单份 ${formatCurrency(cost.totalCost)}</span></h3>
            ${dish.description ? `<p style="margin:0 0 6px;color:#888;font-size:12px;">${dish.description}</p>` : ""}
            <table style="width:100%;border-collapse:collapse;font-size:13px;">
              <thead><tr style="background:#f5f5f5;">
                <th style="padding:8px 12px;text-align:left;border-bottom:2px solid #ddd;">食材</th>
                <th style="padding:8px 12px;text-align:right;border-bottom:2px solid #ddd;">用量</th>
                <th style="padding:8px 12px;text-align:right;border-bottom:2px solid #ddd;">采购规格</th>
                <th style="padding:8px 12px;text-align:right;border-bottom:2px solid #ddd;">损后单价</th>
                <th style="padding:8px 12px;text-align:right;border-bottom:2px solid #ddd;">小计</th>
              </tr></thead>
              <tbody>${rows || '<tr><td colspan="5" style="padding:16px;text-align:center;color:#999;">暂无食材</td></tr>'}</tbody>
            </table>
          </div>`;
      })
      .join("");

    printWindow.document.write(`
      <!DOCTYPE html><html><head><meta charset="utf-8"><title>餐饮套餐成本核算打印</title>
      <style>
        body{font-family:"Noto Sans SC","Microsoft YaHei",sans-serif;padding:28px;color:#222;}
        h1{text-align:center;color:#FF6B35;margin:0 0 4px;font-size:24px;}
        .sub{text-align:center;color:#888;font-size:13px;margin-bottom:20px;}
        h2{border-left:4px solid #FF6B35;padding-left:10px;margin-top:24px;color:#333;font-size:18px;}
      </style></head><body>
        <h1>🍽️ 餐饮套餐成本与报价核算表</h1>
        <p class="sub">打印时间：${new Date().toLocaleString("zh-CN")} · 方案：${currentPlanName}</p>
        <h2>零、定价关键参数</h2>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
        ${(Object.keys(pricing) as PricingChannel[])
          .map(
            (ch) => `
          <div style="flex:1;min-width:220px;padding:12px;border-radius:8px;background:#F5FAFF;border:1px solid #D4E6FF;">
            <p style="margin:0 0 4px;font-weight:bold;color:#2E5AA8;">${channelNames[ch]} <span style="font-weight:normal;font-size:12px;color:#888;">（${channelSub[ch]}）</span></p>
            <p style="margin:2px 0;font-size:12px;color:#555;">毛利${pricing[ch].grossMarginRate}% · 抽成${pricing[ch].platformFeeRate}% · 包装${formatCurrency(pricing[ch].packagingFee)} · 券${formatCurrency(pricing[ch].couponAmount)}</p>
            <p style="margin:2px 0;font-size:12px;color:#555;">券商家承担${pricing[ch].couponMerchantShare}% · 配送补贴${formatCurrency(pricing[ch].deliverySubsidy)} · 服务费${formatCurrency(pricing[ch].serviceFee)}</p>
          </div>`
          )
          .join("")}
        </div>
        ${priceAdjHtml}
        <h2>一、套餐报价（三渠道）</h2>
        ${allCombosHtml || '<p style="color:#999;text-align:center;padding:20px;">暂无套餐</p>'}
        <h2>二、菜品成本明细</h2>
        ${dishesHtml || '<p style="color:#999;text-align:center;padding:20px;">暂无菜品</p>'}
      </body></html>
    `);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 400);
  };

  return (
    <div className="space-y-5 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center">
            <Download size={22} />
          </div>
          <div>
            <h2 className="font-serif text-xl font-bold text-gray-800">
              导出中心
            </h2>
            <p className="text-sm text-gray-500">
              复制、打印、CSV 导出、方案版本管理
              {loadedPlanId && (
                <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 text-xs font-medium">
                  <History size={11} /> 当前加载自方案 · v{loadedPlanVersion}
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <button
          className="card hover:shadow-hover hover:-translate-y-0.5 transition-all text-left group"
          onClick={handleCopyQuote}
        >
          <div className="w-12 h-12 rounded-xl bg-brand-500/10 text-brand-600 flex items-center justify-center mb-3 group-hover:bg-brand-500 group-hover:text-white transition-colors">
            {copySuccess === "quote" ? <Check size={22} /> : <Copy size={22} />}
          </div>
          <h3 className="font-semibold text-gray-800">复制报价单</h3>
          <p className="text-sm text-gray-500 mt-1">
            {copySuccess === "quote" ? "✅ 已复制到剪贴板" : "含三渠道报价与菜品成本"}
          </p>
        </button>

        <button
          className="card hover:shadow-hover hover:-translate-y-0.5 transition-all text-left group"
          onClick={handlePrintCost}
        >
          <div className="w-12 h-12 rounded-xl bg-forest-500/10 text-forest-500 flex items-center justify-center mb-3 group-hover:bg-forest-500 group-hover:text-white transition-colors">
            <Printer size={22} />
          </div>
          <h3 className="font-semibold text-gray-800">打印成本表</h3>
          <p className="text-sm text-gray-500 mt-1">含三渠道报价（店长/财务用）</p>
        </button>

        <div className="card hover:shadow-hover transition-colors">
          <div className="w-12 h-12 rounded-xl bg-accent-500/10 text-accent-500 flex items-center justify-center mb-3">
            <FileSpreadsheet size={22} />
          </div>
          <h3 className="font-semibold text-gray-800 mb-2">CSV 批量导出</h3>
          <div className="space-y-1.5">
            <button
              className="w-full text-left text-xs hover:text-brand-600 py-1 px-2 rounded hover:bg-cream-50 transition-colors flex items-center gap-1.5"
              onClick={() => exportIngredientsCsv(ingredients, priceAdjustments)}
            >
              <Carrot size={12} /> 食材成本表.csv
            </button>
            <button
              className="w-full text-left text-xs hover:text-brand-600 py-1 px-2 rounded hover:bg-cream-50 transition-colors flex items-center gap-1.5"
              onClick={() => exportDishesCsv(dishes, dishIngredients, ingredients, priceAdjustments)}
            >
              <ChefHat size={12} /> 菜品配方表.csv
            </button>
            <button
              className="w-full text-left text-xs hover:text-brand-600 py-1 px-2 rounded hover:bg-cream-50 transition-colors flex items-center gap-1.5"
              onClick={() => exportCombosCsv(combos, comboDishes, dishes, dishIngredients, ingredients, pricing as PricingGroup, priceAdjustments)}
            >
              <UtensilsCrossed size={12} /> 套餐报价汇总.csv
            </button>
          </div>
        </div>

        <div className="card border-2 border-dashed border-brand-200 hover:border-brand-400 transition-colors">
          <div className="w-12 h-12 rounded-xl bg-brand-500/10 text-brand-600 flex items-center justify-center mb-3">
            <Save size={22} />
          </div>
          <h3 className="font-semibold text-gray-800 mb-2">
            {loadedPlanId ? "保存 / 另存新版本" : "保存方案"}
          </h3>
          <input
            className="input py-1.5 text-sm mb-1.5"
            placeholder="方案名称 *"
            value={planName}
            onChange={(e) => setPlanName(e.target.value)}
          />
          <input
            className="input py-1.5 text-sm mb-2"
            placeholder="关键词（逗号分隔）"
            value={planKeywords}
            onChange={(e) => setPlanKeywords(e.target.value)}
          />
          <div className="flex gap-2">
            {loadedPlanId ? (
              <>
                <button
                  className="btn-secondary flex-1 py-1.5 text-xs"
                  onClick={() => handleSave(false)}
                  title="覆盖当前版本保存"
                >
                  <Save size={12} /> 覆盖保存
                </button>
                <button
                  className="btn-primary flex-1 py-1.5 text-xs"
                  onClick={() => handleSave(true)}
                  title="保存为新版本"
                >
                  <GitBranchPlus size={12} /> 另存 v{loadedPlanVersion + 1}
                </button>
              </>
            ) : (
              <button
                className="btn-primary w-full py-1.5"
                onClick={() => handleSave(false)}
              >
                <Save size={14} /> 保存到本地
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <h3 className="font-semibold text-gray-800 flex items-center gap-2">
            <History size={18} className="text-brand-500" /> 历史方案
            <span className="text-xs font-normal text-gray-400 ml-1">
              (共 {savedPlans.length} 个)
            </span>
          </h3>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center rounded-lg border border-gray-200 overflow-hidden bg-white">
              {filterOptions.map((f) => {
                const active = searchField === f.value;
                const { Icon } = f;
                return (
                  <button
                    key={f.value}
                    className={`px-3 py-1.5 text-xs flex items-center gap-1 transition-colors ${
                      active
                        ? "bg-brand-500 text-white"
                        : "text-gray-600 hover:bg-gray-50"
                    }`}
                    onClick={() => {
                      setSearchField(f.value);
                      setTimeout(() => doSearchPlans(), 0);
                    }}
                  >
                    <Icon size={11} />
                    {f.label}
                  </button>
                );
              })}
            </div>
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                className="input pl-9 w-56 py-1.5 text-sm"
                placeholder="输入关键词搜索..."
                value={searchKeyword}
                onChange={(e) => {
                  setSearchKeyword(e.target.value);
                  setTimeout(() => doSearchPlans(), 50);
                }}
              />
            </div>
          </div>
        </div>

        {savedPlans.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <FolderOpen size={40} className="mx-auto mb-2 opacity-40" />
            <p>暂无保存的方案</p>
            <p className="text-sm mt-1">
              在上方输入名称并点击"保存到本地"
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 max-h-[440px] overflow-y-auto pr-1">
            {savedPlans.map((plan) => {
              const isCurrent = loadedPlanId === plan.id;
              return (
                <div
                  key={plan.id}
                  className={`p-4 rounded-xl border transition-all group ${
                    isCurrent
                      ? "border-brand-400 bg-cream-50 shadow-sm"
                      : "border-gray-100 hover:border-brand-200 hover:bg-cream-50/60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-semibold text-gray-800 truncate">
                          {plan.name}
                        </h4>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-100 text-brand-700 font-semibold">
                          v{plan.version}
                        </span>
                        {isCurrent && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 font-semibold">
                            当前
                          </span>
                        )}
                        {plan.basePlanId && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-50 text-sky-700">
                            <GitBranchPlus size={9} className="inline" /> 衍生
                          </span>
                        )}
                      </div>
                      {plan.keywords && (
                        <p className="text-xs text-gray-400 mt-1 truncate">
                          🏷️ {plan.keywords}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px] text-gray-500 mb-2">
                    <div className="flex items-center gap-1">
                      <Carrot size={10} /> {plan.ingredients.length}
                    </div>
                    <div className="flex items-center gap-1">
                      <ChefHat size={10} /> {plan.dishes.length}
                    </div>
                    <div className="flex items-center gap-1">
                      <UtensilsCrossed size={10} /> {plan.combos.length}
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-gray-400">
                      {new Date(plan.savedAt).toLocaleString("zh-CN")}
                    </span>
                    <div className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100 transition-opacity">
                      <button
                        className="p-1.5 rounded-lg text-brand-600 hover:bg-brand-50 transition-colors"
                        title="加载方案"
                        onClick={() => {
                          if (confirm("确定加载此方案？当前未保存数据将丢失。")) {
                            loadPlan(plan);
                          }
                        }}
                      >
                        <FolderOpen size={14} />
                      </button>
                      <button
                        className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-50 transition-colors"
                        title="以此为基础另存"
                        onClick={() => {
                          if (confirm("加载此方案并进入另存模式？")) {
                            loadPlan(plan);
                            setPlanName(plan.name.replace(/\s*v\d+$/, "") + ` v${plan.version + 1}`);
                            setPlanKeywords(plan.keywords);
                          }
                        }}
                      >
                        <GitBranchPlus size={14} />
                      </button>
                      <button
                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                        title="删除方案"
                        onClick={() => {
                          if (confirm(`确定删除方案"${plan.name}"？`)) {
                            deleteSavedPlan(plan.id);
                          }
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
