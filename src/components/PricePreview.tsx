import { useMemo } from "react";
import {
  Calculator,
  TrendingUp,
  Package,
  Ticket,
  Percent,
  Banknote,
  PieChart,
} from "lucide-react";
import { useAppStore } from "@/store";
import {
  formatCurrency,
  formatPercent,
  calcAllDishCosts,
  calcComboCost,
  calcPriceAnalysis,
} from "@/utils/calculator";

export default function PricePreview() {
  const {
    combos,
    dishes,
    ingredients,
    dishIngredients,
    comboDishes,
    selectedComboId,
    pricing,
    setPricing,
  } = useAppStore();

  const selectedCombo = combos.find((c) => c.id === selectedComboId);

  const dishCostMap = useMemo(
    () => calcAllDishCosts(dishes, dishIngredients, ingredients),
    [dishes, dishIngredients, ingredients]
  );

  const comboCostDetail = useMemo(() => {
    if (!selectedCombo) return null;
    return calcComboCost(selectedCombo, comboDishes, dishCostMap);
  }, [selectedCombo, comboDishes, dishCostMap]);

  const analysis = useMemo(() => {
    if (!comboCostDetail) return null;
    return calcPriceAnalysis(comboCostDetail.totalCost, pricing);
  }, [comboCostDetail, pricing]);

  const profitScenarios = useMemo(() => {
    if (!analysis) return [];
    return [-10, -5, 0, 5, 10, 15, 20].map((delta) => {
      const adjPrice = analysis.suggestedPrice * (1 + delta / 100);
      const pf = pricing.platformFeeRate / 100;
      const takeHome = adjPrice * (1 - pf) - pricing.packagingFee;
      const profit = takeHome - analysis.comboCost - pricing.couponAmount;
      const profitRate = adjPrice > 0 ? profit / adjPrice : 0;
      return {
        delta,
        adjPrice,
        profit,
        profitRate,
      };
    });
  }, [analysis, pricing]);

  if (!selectedCombo) {
    return (
      <div className="card h-full flex flex-col items-center justify-center py-20 text-gray-400 animate-fade-in-up">
        <Calculator size={48} className="mb-3 opacity-40" />
        <p>请先在"套餐组合"中选择或创建一个套餐</p>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in-up">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center">
          <Calculator size={22} />
        </div>
        <div>
          <h2 className="font-serif text-xl font-bold text-gray-800">
            报价预览
          </h2>
          <p className="text-sm text-gray-500">
            当前套餐：{selectedCombo.name}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-5 space-y-5">
          <div className="card">
            <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Percent size={18} className="text-brand-500" /> 定价参数
            </h3>
            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="label mb-0 flex items-center gap-1.5">
                    <TrendingUp size={14} className="text-brand-500" />
                    毛利率目标
                  </label>
                  <span className="text-sm font-bold text-brand-600">
                    {pricing.grossMarginRate}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="80"
                  value={pricing.grossMarginRate}
                  onChange={(e) =>
                    setPricing({
                      grossMarginRate: parseFloat(e.target.value),
                    })
                  }
                  className="w-full h-2 bg-gray-200 rounded-full appearance-none cursor-pointer accent-brand-500"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>0%</span>
                  <span>40%</span>
                  <span>80%</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="label mb-0 flex items-center gap-1.5">
                    <Banknote size={14} className="text-brand-500" />
                    平台抽成
                  </label>
                  <span className="text-sm font-bold text-brand-600">
                    {pricing.platformFeeRate}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="40"
                  value={pricing.platformFeeRate}
                  onChange={(e) =>
                    setPricing({
                      platformFeeRate: parseFloat(e.target.value),
                    })
                  }
                  className="w-full h-2 bg-gray-200 rounded-full appearance-none cursor-pointer accent-brand-500"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>0%</span>
                  <span>20%</span>
                  <span>40%</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label flex items-center gap-1.5">
                    <Package size={14} className="text-brand-500" />
                    包装费 (元)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    className="input"
                    value={pricing.packagingFee}
                    onChange={(e) =>
                      setPricing({
                        packagingFee: parseFloat(e.target.value) || 0,
                      })
                    }
                  />
                </div>
                <div>
                  <label className="label flex items-center gap-1.5">
                    <Ticket size={14} className="text-brand-500" />
                    优惠券 (元)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    className="input"
                    value={pricing.couponAmount}
                    onChange={(e) =>
                      setPricing({
                        couponAmount: parseFloat(e.target.value) || 0,
                      })
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <PieChart size={18} className="text-brand-500" /> 成本构成
            </h3>
            {analysis && (
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">食材成本</span>
                    <span className="font-semibold text-gray-800">
                      {formatCurrency(analysis.comboCost)}
                    </span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-brand-500 rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(analysis.costRatio * 100, 100)}%`,
                      }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    占售价 {formatPercent(analysis.costRatio)}
                  </p>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">包装费</span>
                    <span className="font-semibold text-gray-800">
                      {formatCurrency(pricing.packagingFee)}
                    </span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-accent-500 rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(
                          (pricing.packagingFee / (analysis.suggestedPrice || 1)) * 100,
                          100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">平台抽成</span>
                    <span className="font-semibold text-gray-800">
                      {formatCurrency(
                        analysis.suggestedPrice * (pricing.platformFeeRate / 100)
                      )}
                    </span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gray-400 rounded-full transition-all duration-500"
                      style={{
                        width: `${pricing.platformFeeRate}%`,
                      }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">预计利润</span>
                    <span
                      className={`font-semibold ${
                        analysis.profit >= 0 ? "text-forest-500" : "text-red-500"
                      }`}
                    >
                      {formatCurrency(analysis.profit)}
                    </span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        analysis.profit >= 0 ? "bg-forest-500" : "bg-red-500"
                      }`}
                      style={{
                        width: `${Math.min(
                          Math.abs(analysis.profitRate) * 100,
                          100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="col-span-7 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="stat-card bg-gradient-to-br from-brand-500 to-brand-700">
              <p className="text-brand-100 text-sm">💰 建议售价</p>
              <p className="text-4xl font-bold font-serif mt-2">
                {formatCurrency(analysis?.suggestedPrice ?? 0)}
              </p>
              <p className="text-xs text-brand-200 mt-2">
                毛利率 {pricing.grossMarginRate}% + 平台抽成 {pricing.platformFeeRate}%
              </p>
            </div>
            <div className="stat-card bg-gradient-to-br from-forest-500 to-forest-600">
              <p className="text-green-100 text-sm">📈 预计利润</p>
              <p className="text-4xl font-bold font-serif mt-2">
                {formatCurrency(analysis?.profit ?? 0)}
              </p>
              <p className="text-xs text-green-200 mt-2">
                利润率 {formatPercent(analysis?.profitRate ?? 0)}
              </p>
            </div>
            <div className="stat-card bg-gradient-to-br from-accent-500 to-brand-600">
              <p className="text-amber-100 text-sm">🏦 平台到手价</p>
              <p className="text-4xl font-bold font-serif mt-2">
                {formatCurrency(analysis?.platformTakeHome ?? 0)}
              </p>
              <p className="text-xs text-amber-100/80 mt-2">
                扣除 {pricing.platformFeeRate}% 抽成和 {formatCurrency(pricing.packagingFee)} 包装费
              </p>
            </div>
            <div className="stat-card bg-gradient-to-br from-gray-600 to-gray-800">
              <p className="text-gray-300 text-sm">📦 套餐食材成本</p>
              <p className="text-4xl font-bold font-serif mt-2">
                {formatCurrency(comboCostDetail?.totalCost ?? 0)}
              </p>
              <p className="text-xs text-gray-400 mt-2">
                {comboCostDetail?.totalPortions ?? 0} 份 · 单份{" "}
                {formatCurrency(comboCostDetail?.avgCostPerPortion ?? 0)}
              </p>
            </div>
          </div>

          <div className="card">
            <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <TrendingUp size={18} className="text-brand-500" /> 利润区间分析
              <span className="text-xs font-normal text-gray-400 ml-2">
                (相对建议售价浮动)
              </span>
            </h3>
            <div className="grid grid-cols-7 gap-2">
              {profitScenarios.map((s) => {
                const isZero = s.delta === 0;
                const isPositive = s.profit >= 0;
                return (
                  <div
                    key={s.delta}
                    className={`text-center p-3 rounded-xl transition-all ${
                      isZero
                        ? "bg-brand-500 text-white shadow-hover scale-105"
                        : "bg-gray-50 hover:bg-cream-50"
                    }`}
                  >
                    <p
                      className={`text-xs font-medium ${
                        isZero ? "text-brand-100" : "text-gray-500"
                      }`}
                    >
                      {s.delta > 0 ? `+${s.delta}` : s.delta}%
                    </p>
                    <p
                      className={`text-lg font-bold mt-1 font-serif ${
                        isZero
                          ? "text-white"
                          : isPositive
                          ? "text-forest-500"
                          : "text-red-500"
                      }`}
                    >
                      {formatCurrency(s.profit)}
                    </p>
                    <p
                      className={`text-xs mt-0.5 ${
                        isZero ? "text-brand-100" : "text-gray-400"
                      }`}
                    >
                      {formatCurrency(s.adjPrice)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card">
            <h3 className="font-semibold text-gray-800 mb-4">套餐明细</h3>
            <div className="space-y-2">
              {comboCostDetail?.dishes.map((d) => (
                <div
                  key={d.dishId}
                  className="flex items-center justify-between py-2 px-3 bg-gray-50/70 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 bg-brand-100 text-brand-600 rounded-full flex items-center justify-center text-sm font-semibold">
                      {d.portions}
                    </span>
                    <div>
                      <p className="font-medium text-gray-800">{d.dishName}</p>
                      <p className="text-xs text-gray-400">
                        单份 {formatCurrency(d.unitCost)}
                      </p>
                    </div>
                  </div>
                  <p className="font-semibold text-brand-600">
                    {formatCurrency(d.totalCost)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
