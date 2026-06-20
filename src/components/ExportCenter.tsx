import { useState, useEffect } from "react";
import {
  Download,
  Copy,
  Printer,
  Save,
  Search,
  Trash2,
  FolderOpen,
  Check,
  FileText,
  History,
} from "lucide-react";
import { useAppStore } from "@/store";
import {
  formatCurrency,
  formatPercent,
  calcAllDishCosts,
  calcComboCost,
  calcPriceAnalysis,
  calcDishCost,
} from "@/utils/calculator";
import type { Plan } from "@/types";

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
    setSearchKeyword,
    saveCurrentPlan,
    loadPlan,
    deleteSavedPlan,
    refreshPlans,
    doSearchPlans,
  } = state;

  const [planName, setPlanName] = useState("");
  const [planKeywords, setPlanKeywords] = useState("");
  const [copySuccess, setCopySuccess] = useState(false);

  useEffect(() => {
    refreshPlans();
  }, [refreshPlans]);

  const selectedCombo = combos.find((c) => c.id === selectedComboId);
  const dishCostMap = calcAllDishCosts(dishes, dishIngredients, ingredients);
  const comboCostDetail = selectedCombo
    ? calcComboCost(selectedCombo, comboDishes, dishCostMap)
    : null;
  const analysis = comboCostDetail
    ? calcPriceAnalysis(comboCostDetail.totalCost, pricing)
    : null;

  const handleSavePlan = () => {
    if (!planName.trim()) {
      alert("请输入方案名称");
      return;
    }
    saveCurrentPlan(planName, planKeywords);
    setPlanName("");
    setPlanKeywords("");
  };

  const generateQuoteText = (): string => {
    const lines: string[] = [];
    lines.push("═══════════════════════════════════════════");
    lines.push("          🍽️  餐 饮 套 餐 报 价 单");
    lines.push("═══════════════════════════════════════════");
    lines.push(`生成时间：${new Date().toLocaleString("zh-CN")}`);
    lines.push("");

    if (selectedCombo && comboCostDetail && analysis) {
      lines.push(`【套餐名称】${selectedCombo.name}`);
      if (selectedCombo.description) {
        lines.push(`【套餐描述】${selectedCombo.description}`);
      }
      lines.push("");
      lines.push("─── 套餐明细 ───");
      comboCostDetail.dishes.forEach((d, idx) => {
        lines.push(
          `  ${idx + 1}. ${d.dishName} × ${d.portions}份  单份${formatCurrency(
            d.unitCost
          )}  小计${formatCurrency(d.totalCost)}`
        );
      });
      lines.push("");
      lines.push(`套餐食材成本：${formatCurrency(comboCostDetail.totalCost)}`);
      lines.push(`总份数：${comboCostDetail.totalPortions}份`);
      lines.push(`单份平均成本：${formatCurrency(comboCostDetail.avgCostPerPortion)}`);
      lines.push("");
      lines.push("─── 定价参数 ───");
      lines.push(`目标毛利率：${pricing.grossMarginRate}%`);
      lines.push(`平台抽成：${pricing.platformFeeRate}%`);
      lines.push(`包装费：${formatCurrency(pricing.packagingFee)}`);
      lines.push(`优惠券：${formatCurrency(pricing.couponAmount)}`);
      lines.push("");
      lines.push("─── 报价结果 ───");
      lines.push(`💰 建议售价：${formatCurrency(analysis.suggestedPrice)}`);
      lines.push(`🏦 平台到手：${formatCurrency(analysis.platformTakeHome)}`);
      lines.push(`📈 预计利润：${formatCurrency(analysis.profit)}`);
      lines.push(`📊 利润率：${formatPercent(analysis.profitRate)}`);
      lines.push(`📦 成本占比：${formatPercent(analysis.costRatio)}`);
    }

    lines.push("");
    lines.push("─── 菜品成本明细 ───");
    dishes.forEach((dish) => {
      const cost = calcDishCost(dish, dishIngredients, ingredients);
      lines.push(`\n  【${dish.name}】单份成本 ${formatCurrency(cost.totalCost)}`);
      cost.ingredients.forEach((ing) => {
        lines.push(
          `    · ${ing.ingredientName} ${ing.quantity}${ing.unit} × ${formatCurrency(
            ing.effectivePrice
          )} = ${formatCurrency(ing.cost)}`
        );
      });
    });

    lines.push("");
    lines.push("═══════════════════════════════════════════");
    return lines.join("\n");
  };

  const handleCopyQuote = async () => {
    const text = generateQuoteText();
    try {
      await navigator.clipboard.writeText(text);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    }
  };

  const handlePrintCost = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const dishesHtml = dishes
      .map((dish) => {
        const cost = calcDishCost(dish, dishIngredients, ingredients);
        const rows = cost.ingredients
          .map(
            (ing) => `
            <tr>
              <td style="padding:6px 12px;border-bottom:1px solid #eee;">${ing.ingredientName}</td>
              <td style="padding:6px 12px;border-bottom:1px solid #eee;text-align:right;">${ing.quantity}${ing.unit}</td>
              <td style="padding:6px 12px;border-bottom:1px solid #eee;text-align:right;">${formatCurrency(ing.effectivePrice)}</td>
              <td style="padding:6px 12px;border-bottom:1px solid #eee;text-align:right;">${formatCurrency(ing.cost)}</td>
            </tr>
          `
          )
          .join("");
        return `
          <div style="margin-bottom:24px;">
            <h3 style="margin:0 0 8px;font-size:16px;color:#333;">${dish.name} <span style="font-size:14px;color:#FF6B35;">单份成本 ${formatCurrency(cost.totalCost)}</span></h3>
            ${dish.description ? `<p style="margin:0 0 8px;color:#888;font-size:13px;">${dish.description}</p>` : ""}
            <table style="width:100%;border-collapse:collapse;font-size:13px;">
              <thead>
                <tr style="background:#f5f5f5;">
                  <th style="padding:8px 12px;text-align:left;border-bottom:2px solid #ddd;">食材</th>
                  <th style="padding:8px 12px;text-align:right;border-bottom:2px solid #ddd;">用量</th>
                  <th style="padding:8px 12px;text-align:right;border-bottom:2px solid #ddd;">损耗后单价</th>
                  <th style="padding:8px 12px;text-align:right;border-bottom:2px solid #ddd;">小计</th>
                </tr>
              </thead>
              <tbody>${rows || '<tr><td colspan="4" style="padding:16px;text-align:center;color:#999;">暂无食材</td></tr>'}</tbody>
            </table>
          </div>
        `;
      })
      .join("");

    const combosHtml = combos
      .map((combo) => {
        const cost = calcComboCost(combo, comboDishes, dishCostMap);
        const ana = calcPriceAnalysis(cost.totalCost, pricing);
        const rows = cost.dishes
          .map(
            (d) => `
            <tr>
              <td style="padding:6px 12px;border-bottom:1px solid #eee;">${d.dishName}</td>
              <td style="padding:6px 12px;border-bottom:1px solid #eee;text-align:right;">${d.portions}份</td>
              <td style="padding:6px 12px;border-bottom:1px solid #eee;text-align:right;">${formatCurrency(d.unitCost)}</td>
              <td style="padding:6px 12px;border-bottom:1px solid #eee;text-align:right;">${formatCurrency(d.totalCost)}</td>
            </tr>
          `
          )
          .join("");
        return `
          <div style="margin-bottom:24px;page-break-inside:avoid;">
            <h3 style="margin:0 0 8px;font-size:16px;color:#333;">${combo.name}</h3>
            ${combo.description ? `<p style="margin:0 0 8px;color:#888;font-size:13px;">${combo.description}</p>` : ""}
            <table style="width:100%;border-collapse:collapse;font-size:13px;">
              <thead>
                <tr style="background:#fff5ec;">
                  <th style="padding:8px 12px;text-align:left;border-bottom:2px solid #FFD0A8;">菜品</th>
                  <th style="padding:8px 12px;text-align:right;border-bottom:2px solid #FFD0A8;">份数</th>
                  <th style="padding:8px 12px;text-align:right;border-bottom:2px solid #FFD0A8;">单份成本</th>
                  <th style="padding:8px 12px;text-align:right;border-bottom:2px solid #FFD0A8;">小计</th>
                </tr>
              </thead>
              <tbody>${rows || '<tr><td colspan="4" style="padding:16px;text-align:center;color:#999;">暂无菜品</td></tr>'}</tbody>
            </table>
            <div style="margin-top:10px;padding:10px;background:#FFFBF5;border-radius:6px;font-size:13px;">
              <p style="margin:2px 0;">套餐成本：<strong>${formatCurrency(cost.totalCost)}</strong> · 总份数：${cost.totalPortions}份 · 单份平均：${formatCurrency(cost.avgCostPerPortion)}</p>
              <p style="margin:2px 0;">建议售价：<strong style="color:#FF6B35;">${formatCurrency(ana.suggestedPrice)}</strong> · 预计利润：<strong style="color:#2D5016;">${formatCurrency(ana.profit)}</strong> (${formatPercent(ana.profitRate)})</p>
            </div>
          </div>
        `;
      })
      .join("");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html><head><meta charset="utf-8"><title>菜单成本表</title>
      <style>
        body{font-family:"Noto Sans SC","Microsoft YaHei",sans-serif;padding:30px;color:#222;}
        h1{text-align:center;color:#FF6B35;margin:0 0 4px;}
        .sub{text-align:center;color:#888;font-size:13px;margin-bottom:24px;}
        h2{border-left:4px solid #FF6B35;padding-left:10px;margin-top:30px;color:#333;}
      </style></head>
      <body>
        <h1>🍽️ 菜单成本核算表</h1>
        <p class="sub">打印时间：${new Date().toLocaleString("zh-CN")}</p>
        <h2>一、菜品成本明细</h2>
        ${dishesHtml || '<p style="color:#999;text-align:center;padding:20px;">暂无菜品数据</p>'}
        <h2>二、套餐报价</h2>
        ${combosHtml || '<p style="color:#999;text-align:center;padding:20px;">暂无套餐数据</p>'}
      </body></html>
    `);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 300);
  };

  const handleExportJSON = () => {
    const plan: Plan = {
      id: "export_" + Date.now(),
      name: planName || "导出方案",
      keywords: planKeywords,
      ingredients,
      dishes,
      dishIngredients,
      combos,
      comboDishes,
      pricing,
      savedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(plan, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${plan.name || "餐饮方案"}_${new Date().toLocaleDateString("zh-CN").replace(/\//g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 animate-fade-in-up">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center">
          <Download size={22} />
        </div>
        <div>
          <h2 className="font-serif text-xl font-bold text-gray-800">
            导出中心
          </h2>
          <p className="text-sm text-gray-500">
            复制报价、打印成本表、保存与管理历史方案
          </p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <button
          className="card hover:shadow-hover hover:-translate-y-0.5 transition-all text-left group"
          onClick={handleCopyQuote}
        >
          <div className="w-12 h-12 rounded-xl bg-brand-500/10 text-brand-600 flex items-center justify-center mb-3 group-hover:bg-brand-500 group-hover:text-white transition-colors">
            {copySuccess ? <Check size={22} /> : <Copy size={22} />}
          </div>
          <h3 className="font-semibold text-gray-800">复制报价单</h3>
          <p className="text-sm text-gray-500 mt-1">
            {copySuccess ? "已复制到剪贴板" : "生成格式化报价文本"}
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
          <p className="text-sm text-gray-500 mt-1">打印所有菜品与套餐明细</p>
        </button>

        <button
          className="card hover:shadow-hover hover:-translate-y-0.5 transition-all text-left group"
          onClick={handleExportJSON}
        >
          <div className="w-12 h-12 rounded-xl bg-accent-500/10 text-accent-500 flex items-center justify-center mb-3 group-hover:bg-accent-500 group-hover:text-white transition-colors">
            <FileText size={22} />
          </div>
          <h3 className="font-semibold text-gray-800">导出 JSON</h3>
          <p className="text-sm text-gray-500 mt-1">下载当前方案数据文件</p>
        </button>

        <div
          className="card border-2 border-dashed border-brand-200 hover:border-brand-400 transition-colors"
        >
          <div className="w-12 h-12 rounded-xl bg-brand-500/10 text-brand-600 flex items-center justify-center mb-3">
            <Save size={22} />
          </div>
          <h3 className="font-semibold text-gray-800 mb-2">保存方案</h3>
          <input
            className="input mb-2 py-1.5 text-sm"
            placeholder="方案名称"
            value={planName}
            onChange={(e) => setPlanName(e.target.value)}
          />
          <input
            className="input py-1.5 text-sm"
            placeholder="关键词 (可选)"
            value={planKeywords}
            onChange={(e) => setPlanKeywords(e.target.value)}
          />
          <button
            className="btn-primary w-full mt-2 py-1.5"
            onClick={handleSavePlan}
          >
            <Save size={14} /> 保存到本地
          </button>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-800 flex items-center gap-2">
            <History size={18} className="text-brand-500" /> 历史方案
            <span className="text-xs font-normal text-gray-400 ml-1">
              ({savedPlans.length})
            </span>
          </h3>
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              className="input pl-9 w-64"
              placeholder="搜索方案名称/关键词/菜品..."
              value={searchKeyword}
              onChange={(e) => {
                setSearchKeyword(e.target.value);
                doSearchPlans();
              }}
            />
          </div>
        </div>

        {savedPlans.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <FolderOpen size={40} className="mx-auto mb-2 opacity-40" />
            <p>暂无保存的方案</p>
            <p className="text-sm mt-1">在上方输入名称并点击"保存到本地"</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pr-1">
            {savedPlans.map((plan) => (
              <div
                key={plan.id}
                className="p-4 border border-gray-100 rounded-xl hover:border-brand-200 hover:bg-cream-50/60 transition-all group"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-gray-800 truncate">
                      {plan.name}
                    </h4>
                    {plan.keywords && (
                      <p className="text-xs text-gray-400 mt-0.5 truncate">
                        🏷️ {plan.keywords}
                      </p>
                    )}
                    <p className="text-xs text-gray-400 mt-2">
                      🥬 {plan.ingredients.length} 食材 · 🍳 {plan.dishes.length} 菜品 · 📦 {plan.combos.length} 套餐
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      📅 {new Date(plan.savedAt).toLocaleString("zh-CN")}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity ml-2">
                    <button
                      className="p-1.5 rounded-lg text-brand-600 hover:bg-brand-50 transition-colors"
                      title="加载方案"
                      onClick={() => {
                        if (confirm("确定加载此方案？当前数据将被覆盖。")) {
                          loadPlan(plan);
                        }
                      }}
                    >
                      <FolderOpen size={15} />
                    </button>
                    <button
                      className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                      title="删除方案"
                      onClick={() => {
                        if (confirm("确定删除此方案？")) {
                          deleteSavedPlan(plan.id);
                        }
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
