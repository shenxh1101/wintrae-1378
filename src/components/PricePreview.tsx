import { useMemo } from "react";
import {
  Calculator,
  TrendingUp,
  Package,
  Ticket,
  Percent,
  Banknote,
  PieChart,
  Store,
  Bike,
  Smartphone,
  Crown,
  Star,
} from "lucide-react";
import { useAppStore } from "@/store";
import {
  formatCurrency,
  formatPercent,
  calcAllDishCosts,
  calcComboCost,
  calcAllPricingAnalyses,
} from "@/utils/calculator";
import type { PricingChannel, PricingAnalysisGroup } from "@/types";

interface ChannelMeta {
  key: PricingChannel;
  label: string;
  sub: string;
  Icon: typeof Store;
  accent: string;
  ring: string;
  bg: string;
  text: string;
}

const channels: ChannelMeta[] = [
  {
    key: "dineIn",
    label: "堂食",
    sub: "Dine In · 到店消费",
    Icon: Store,
    accent: "from-emerald-500 to-emerald-700",
    ring: "ring-emerald-400",
    bg: "bg-emerald-50",
    text: "text-emerald-600",
  },
  {
    key: "selfDelivery",
    label: "自营外卖",
    sub: "Self Delivery · 自配送",
    Icon: Bike,
    accent: "from-sky-500 to-blue-600",
    ring: "ring-sky-400",
    bg: "bg-sky-50",
    text: "text-sky-600",
  },
  {
    key: "platformDelivery",
    label: "平台外卖",
    sub: "Platform · 美团/饿了么",
    Icon: Smartphone,
    accent: "from-brand-500 to-brand-700",
    ring: "ring-brand-400",
    bg: "bg-brand-50",
    text: "text-brand-600",
  },
];

export default function PricePreview() {
  const state = useAppStore();
  const {
    combos,
    dishes,
    ingredients,
    dishIngredients,
    comboDishes,
    selectedComboId,
    pricing,
    setPricing,
  } = state;

  const selectedCombo = combos.find((c) => c.id === selectedComboId);

  const dishCostMap = useMemo(
    () => calcAllDishCosts(dishes, dishIngredients, ingredients),
    [dishes, dishIngredients, ingredients]
  );

  const comboCostDetail = useMemo(() => {
    if (!selectedCombo) return null;
    return calcComboCost(selectedCombo, comboDishes, dishCostMap);
  }, [selectedCombo, comboDishes, dishCostMap]);

  const analyses: PricingAnalysisGroup | null = useMemo(() => {
    if (!comboCostDetail) return null;
    return calcAllPricingAnalyses(comboCostDetail.totalCost, pricing);
  }, [comboCostDetail, pricing]);

  const bestChannel = useMemo(() => {
    if (!analyses) return null;
    let best: { ch: PricingChannel; profit: number } | null = null;
    (Object.keys(analyses) as PricingChannel[]).forEach((ch) => {
      const p = analyses[ch].profit;
      if (!best || p > best.profit) best = { ch, profit: p };
    });
    return best;
  }, [analyses]);

  if (!selectedCombo || !comboCostDetail || !analyses) {
    return (
      <div className="card h-full flex flex-col items-center justify-center py-20 text-gray-400 animate-fade-in-up">
        <Calculator size={48} className="mb-3 opacity-40" />
        <p>请先在"套餐组合"中选择或创建一个套餐</p>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center">
            <Calculator size={22} />
          </div>
          <div>
            <h2 className="font-serif text-xl font-bold text-gray-800">
              报价预览 · 三渠道对比
            </h2>
            <p className="text-sm text-gray-500">
              当前套餐：{selectedCombo.name} · 食材成本{" "}
              {formatCurrency(comboCostDetail.totalCost)} ·{" "}
              {comboCostDetail.totalPortions}份
              {bestChannel && (
                <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-xs font-medium">
                  <Crown size={12} /> 推荐：
                  {channels.find((c) => c.key === bestChannel.ch)?.label} 利润最高
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {channels.map((ch) => {
          const plan = pricing[ch.key];
          const ana = analyses[ch.key];
          const isBest = bestChannel?.ch === ch.key;
          const { Icon } = ch;
          return (
            <div
              key={ch.key}
              className={`rounded-2xl overflow-hidden border-2 transition-all ${
                isBest
                  ? `border-transparent ring-2 ${ch.ring} ring-offset-2 shadow-hover scale-[1.02]`
                  : "border-gray-100 bg-white shadow-card"
              }`}
            >
              <div className={`stat-card bg-gradient-to-br ${ch.accent} relative`}>
                {isBest && (
                  <div className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/25 text-xs font-semibold">
                    <Star size={12} fill="currentColor" /> 最优
                  </div>
                )}
                <div className="flex items-center gap-2 text-white/90 text-sm">
                  <Icon size={16} /> {ch.label}
                  <span className="opacity-75 text-xs">· {ch.sub.split("·")[1]?.trim()}</span>
                </div>
                <div className="mt-3 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-white/75 text-xs">💰 建议售价</p>
                    <p className="text-3xl font-bold font-serif leading-none mt-1">
                      {formatCurrency(ana.suggestedPrice)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-white/75 text-xs">📈 利润 / 利润率</p>
                    <p className="text-2xl font-bold font-serif leading-none mt-1">
                      {formatCurrency(ana.profit)}
                    </p>
                    <p className="text-white/75 text-xs mt-0.5">
                      {formatPercent(ana.profitRate)}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-white/80">
                  <span>
                    🏦 到手：{formatCurrency(ana.platformTakeHome)}
                  </span>
                  <span>
                    📦 成本占比：{formatPercent(ana.costRatio)}
                  </span>
                </div>
              </div>

              <div className="p-4 space-y-3 bg-white">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-gray-600 flex items-center gap-1">
                      <Percent size={12} className={ch.text} /> 毛利率目标
                    </label>
                    <span className={`text-xs font-bold ${ch.text}`}>
                      {plan.grossMarginRate}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="80"
                    value={plan.grossMarginRate}
                    onChange={(e) =>
                      setPricing(ch.key, {
                        grossMarginRate: parseFloat(e.target.value),
                      })
                    }
                    className="w-full h-1.5 bg-gray-200 rounded-full appearance-none cursor-pointer accent-current"
                    style={
                      {
                        // @ts-ignore
                        "--tw-accent": "currentColor",
                      } as React.CSSProperties
                    }
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-gray-600 flex items-center gap-1">
                      <Banknote size={12} className={ch.text} /> 平台/佣金抽成
                    </label>
                    <span className={`text-xs font-bold ${ch.text}`}>
                      {plan.platformFeeRate}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="40"
                    value={plan.platformFeeRate}
                    onChange={(e) =>
                      setPricing(ch.key, {
                        platformFeeRate: parseFloat(e.target.value),
                      })
                    }
                    className="w-full h-1.5 bg-gray-200 rounded-full appearance-none cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-medium text-gray-600 flex items-center gap-1 mb-1">
                      <Package size={12} className={ch.text} /> 包装费
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      className="input py-1.5 text-sm"
                      value={plan.packagingFee}
                      onChange={(e) =>
                        setPricing(ch.key, {
                          packagingFee: parseFloat(e.target.value) || 0,
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-600 flex items-center gap-1 mb-1">
                      <Ticket size={12} className={ch.text} /> 优惠券
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      className="input py-1.5 text-sm"
                      value={plan.couponAmount}
                      onChange={(e) =>
                        setPricing(ch.key, {
                          couponAmount: parseFloat(e.target.value) || 0,
                        })
                      }
                    />
                  </div>
                </div>

                <div className={`mt-2 p-2.5 rounded-xl ${ch.bg} text-xs space-y-1`}>
                  <div className="flex justify-between">
                    <span className="text-gray-600">套餐食材成本</span>
                    <span className="font-semibold text-gray-800">
                      {formatCurrency(ana.comboCost)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">包装费</span>
                    <span className="font-semibold text-gray-800">
                      {formatCurrency(ana.packagingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">平台抽成</span>
                    <span className="font-semibold text-gray-800">
                      {formatCurrency(ana.platformFee)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">优惠券抵扣</span>
                    <span className="font-semibold text-gray-800">
                      -{formatCurrency(ana.couponAmount)}
                    </span>
                  </div>
                  <div className="pt-1.5 mt-1.5 border-t border-white/70 flex justify-between">
                    <span className="font-semibold text-gray-700">最终利润</span>
                    <span
                      className={`font-bold ${
                        ana.profit >= 0 ? ch.text : "text-red-600"
                      }`}
                    >
                      {formatCurrency(ana.profit)} ({formatPercent(ana.profitRate)})
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-5">
          <div className="card h-full">
            <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <PieChart size={18} className="text-brand-500" /> 成本构成对比
              <span className="text-xs font-normal text-gray-400">
                （以建议售价为基数）
              </span>
            </h3>
            <div className="space-y-4">
              {channels.map((ch) => {
                const ana = analyses[ch.key];
                const { Icon } = ch;
                return (
                  <div key={ch.key}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
                        <Icon size={14} className={ch.text} /> {ch.label}
                      </div>
                      <span className="text-sm font-bold text-gray-800">
                        {formatCurrency(ana.suggestedPrice)}
                      </span>
                    </div>
                    <div className="h-6 rounded-lg overflow-hidden flex bg-gray-100">
                      <div
                        className="h-full bg-brand-500 transition-all flex items-center justify-end pr-1"
                        style={{ width: `${Math.min(ana.costRatio * 100, 100)}%` }}
                        title={`食材成本 ${formatPercent(ana.costRatio)}`}
                      >
                        {ana.costRatio > 0.12 && (
                          <span className="text-[10px] text-white font-semibold">
                            食{(ana.costRatio * 100).toFixed(0)}%
                          </span>
                        )}
                      </div>
                      {ana.packagingFee > 0 && (
                        <div
                          className="h-full bg-accent-500 transition-all flex items-center justify-center"
                          style={{
                            width: `${Math.min(
                              (ana.packagingFee / (ana.suggestedPrice || 1)) * 100,
                              100
                            )}%`,
                          }}
                          title={`包装费 ${formatCurrency(ana.packagingFee)}`}
                        >
                          {ana.packagingFee / (ana.suggestedPrice || 1) > 0.05 && (
                            <span className="text-[10px] text-white font-semibold">
                              包
                            </span>
                          )}
                        </div>
                      )}
                      {ana.platformFee > 0 && (
                        <div
                          className="h-full bg-gray-400 transition-all flex items-center justify-center"
                          style={{
                            width: `${Math.min(
                              (ana.platformFee / (ana.suggestedPrice || 1)) * 100,
                              100
                            )}%`,
                          }}
                          title={`平台抽成 ${formatCurrency(ana.platformFee)}`}
                        >
                          {ana.platformFee / (ana.suggestedPrice || 1) > 0.06 && (
                            <span className="text-[10px] text-white font-semibold">
                              抽
                            </span>
                          )}
                        </div>
                      )}
                      {ana.couponAmount > 0 && (
                        <div
                          className="h-full bg-purple-400 transition-all flex items-center justify-center"
                          style={{
                            width: `${Math.min(
                              (ana.couponAmount / (ana.suggestedPrice || 1)) * 100,
                              100
                            )}%`,
                          }}
                        >
                          {ana.couponAmount / (ana.suggestedPrice || 1) > 0.05 && (
                            <span className="text-[10px] text-white font-semibold">
                              券
                            </span>
                          )}
                        </div>
                      )}
                      <div
                        className={`h-full transition-all flex items-center justify-end pr-1 ${
                          ana.profit >= 0 ? "bg-forest-500" : "bg-red-500"
                        }`}
                        style={{
                          width: `${(() => {
                            const pct = (v: number) => (v / (ana.suggestedPrice || 1)) * 100;
                            const used = ana.costRatio * 100 + pct(ana.packagingFee) + pct(ana.platformFee) + pct(ana.couponAmount);
                            return Math.max(Math.min(ana.profitRate * 100, 100 - used), 0);
                          })()}%`,
                          flex: 1,
                        }}
                      >
                        <span className="text-[10px] text-white font-semibold ml-1">
                          利{(ana.profitRate * 100).toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
              <div className="flex flex-wrap gap-x-4 gap-y-2 pt-2 border-t border-gray-100 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-brand-500" /> 食材
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-accent-500" /> 包装
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-gray-400" /> 抽成
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-purple-400" /> 优惠券
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-forest-500" /> 利润
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-span-7">
          <div className="card h-full">
            <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <TrendingUp size={18} className="text-brand-500" /> 套餐菜品明细
            </h3>
            <div className="space-y-2">
              {comboCostDetail.dishes.map((d) => (
                <div
                  key={d.dishId}
                  className="flex items-center justify-between py-2.5 px-3 bg-gray-50/70 rounded-lg hover:bg-cream-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 bg-brand-100 text-brand-600 rounded-full flex items-center justify-center text-sm font-bold">
                      {d.portions}
                    </span>
                    <div>
                      <p className="font-medium text-gray-800">{d.dishName}</p>
                      <p className="text-xs text-gray-400">
                        单份 {formatCurrency(d.unitCost)} × {d.portions}份
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-brand-600">
                      {formatCurrency(d.totalCost)}
                    </p>
                    <p className="text-xs text-gray-400">
                      占套餐 {formatPercent(d.totalCost / (comboCostDetail.totalCost || 1))}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-cream-100 to-cream-50">
              <div className="grid grid-cols-4 gap-4 text-center">
                <div>
                  <p className="text-xs text-gray-500">套餐食材成本</p>
                  <p className="text-xl font-bold text-brand-600 font-serif mt-1">
                    {formatCurrency(comboCostDetail.totalCost)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">总份数</p>
                  <p className="text-xl font-bold text-gray-800 font-serif mt-1">
                    {comboCostDetail.totalPortions}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">单份平均成本</p>
                  <p className="text-xl font-bold text-forest-500 font-serif mt-1">
                    {formatCurrency(comboCostDetail.avgCostPerPortion)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">菜品数</p>
                  <p className="text-xl font-bold text-gray-800 font-serif mt-1">
                    {comboCostDetail.dishes.length}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
