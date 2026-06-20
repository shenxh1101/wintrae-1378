import { useMemo, useState } from "react";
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
  Layers,
  LayoutGrid,
  BookTemplate,
  Truck,
  Receipt,
  HandCoins,
  CheckCircle2,
  Save,
  Trash2,
  Download,
  Bookmark,
  ScanSearch,
  Gauge,
  RotateCcw,
  ArrowRight,
  Check,
  FolderOpen,
  Sparkles,
} from "lucide-react";
import { useAppStore } from "@/store";
import {
  formatCurrency,
  formatPercent,
  calcAllDishCosts,
  calcComboCost,
  calcAllPricingAnalyses,
  calcSensitivityMatrix,
  calcPriceAnalysis,
  verifyPricing,
  calcAdjustmentImpact,
  calcDishCost,
} from "@/utils/calculator";
import type {
  PricingChannel,
  PricingAnalysisGroup,
  PriceAnalysis,
  MatrixCell,
  PricingTemplate,
  PricingPlan,
  PriceVerification,
} from "@/types";

interface ChannelMeta {
  key: PricingChannel;
  label: string;
  sub: string;
  Icon: typeof Store;
  accent: string;
  ring: string;
  bg: string;
  text: string;
  badge: string;
}

const channels: ChannelMeta[] = [
  {
    key: "dineIn",
    label: "堂食",
    sub: "到店消费",
    Icon: Store,
    accent: "from-emerald-500 to-emerald-700",
    ring: "ring-emerald-400",
    bg: "bg-emerald-50",
    text: "text-emerald-600",
    badge: "bg-emerald-100 text-emerald-700",
  },
  {
    key: "selfDelivery",
    label: "自营外卖",
    sub: "自配送 / 小程序",
    Icon: Bike,
    accent: "from-sky-500 to-blue-600",
    ring: "ring-sky-400",
    bg: "bg-sky-50",
    text: "text-sky-600",
    badge: "bg-sky-100 text-sky-700",
  },
  {
    key: "platformDelivery",
    label: "平台外卖",
    sub: "美团 / 饿了么",
    Icon: Smartphone,
    accent: "from-brand-500 to-brand-700",
    ring: "ring-brand-400",
    bg: "bg-brand-50",
    text: "text-brand-600",
    badge: "bg-brand-100 text-brand-700",
  },
];

type ViewMode = "channels" | "matrix" | "templates" | "verify" | "fluctuation";

export default function PricePreview() {
  const state = useAppStore();
  const {
    combos,
    dishes,
    ingredients,
    dishIngredients,
    comboDishes,
    selectedComboId,
    setSelectedCombo,
    pricing,
    setPricing,
    applyPricingGroup,
    pricingTemplates,
    savePricingTemplate,
    loadPricingTemplate,
    deletePricingTemplate,
    priceAdjustments,
    setIngredientPriceAdjustment,
    resetPriceAdjustments,
    applyAdjustmentsToIngredients,
    priceAdjScenarios,
    activeAdjScenarioId,
    savePriceAdjScenario,
    loadPriceAdjScenario,
    deletePriceAdjScenario,
  } = state;

  const [view, setView] = useState<ViewMode>("channels");
  const [templateName, setTemplateName] = useState("");
  const [showSaveTpl, setShowSaveTpl] = useState(false);
  const [matrixCouponIdx, setMatrixCouponIdx] = useState(0);
  const [applyTarget, setApplyTarget] = useState<PricingChannel>("platformDelivery");
  const [scenarioName, setScenarioName] = useState("");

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

  const matrix = useMemo(() => {
    if (!comboCostDetail) return null;
    const base: PricingPlan = pricing[applyTarget];
    return calcSensitivityMatrix(comboCostDetail.totalCost, base, {
      marginRange: [30, 70, 5],
      feeRange: [0, 30, 5],
      couponRange: [0, 10, 2],
    });
  }, [comboCostDetail, pricing, applyTarget]);

  const verificationMap = useMemo(() => {
    if (!comboCostDetail || !analyses) return null;
    const result = new Map<PricingChannel, PriceVerification>();
    (Object.keys(pricing) as PricingChannel[]).forEach((ch) => {
      result.set(ch, verifyPricing(comboCostDetail.totalCost, pricing[ch], analyses[ch]));
    });
    return result;
  }, [comboCostDetail, pricing, analyses]);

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

  if (!selectedCombo || !comboCostDetail || !analyses) {
    return (
      <div className="card h-full flex flex-col items-center justify-center py-20 text-gray-400 animate-fade-in-up">
        <Calculator size={48} className="mb-3 opacity-40" />
        <p>请先在"套餐组合"中选择或创建一个套餐</p>
      </div>
    );
  }

  const handleSaveTpl = () => {
    if (!templateName.trim()) return;
    savePricingTemplate(templateName.trim());
    setTemplateName("");
    setShowSaveTpl(false);
  };

  const applyMatrixCell = (cell: MatrixCell) => {
    setPricing(applyTarget, {
      grossMarginRate: cell.grossMarginRate,
      platformFeeRate: cell.platformFeeRate,
      couponAmount: cell.couponAmount,
    });
    setView("channels");
  };

  return (
    <div className="space-y-5 animate-fade-in-up">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center">
            <Calculator size={22} />
          </div>
          <div>
            <h2 className="font-serif text-xl font-bold text-gray-800">
              报价预览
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

        <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-xl">
          {[
            { k: "channels" as ViewMode, label: "三渠道对比", Icon: Layers },
            { k: "verify" as ViewMode, label: "定价校验", Icon: ScanSearch },
            { k: "fluctuation" as ViewMode, label: "成本波动", Icon: Gauge },
            { k: "matrix" as ViewMode, label: "敏感度矩阵", Icon: LayoutGrid },
            { k: "templates" as ViewMode, label: "定价模板", Icon: BookTemplate },
          ].map(({ k, label, Icon }) => (
            <button
              key={k}
              onClick={() => setView(k)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
                view === k
                  ? "bg-white shadow-sm text-brand-600"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>
      </div>

      {view === "channels" && (
        <>
          <div className="grid grid-cols-3 gap-4">
            {channels.map((ch) => {
              const plan = pricing[ch.key];
              const ana = analyses[ch.key];
              const isBest = bestChannel?.ch === ch.key;
              const { Icon } = ch;
              return (
                <ChannelCard
                  key={ch.key}
                  ch={ch}
                  plan={plan}
                  ana={ana}
                  isBest={isBest}
                  Icon={Icon}
                  onChange={(partial) => setPricing(ch.key, partial)}
                />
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
                      <CompositionBar key={ch.key} ch={ch} ana={ana} Icon={Icon} />
                    );
                  })}
                  <div className="flex flex-wrap gap-x-4 gap-y-2 pt-2 border-t border-gray-100 text-xs">
                    <Legend color="bg-brand-500" label="食材成本" />
                    <Legend color="bg-accent-500" label="包装费" />
                    <Legend color="bg-gray-400" label="平台抽成" />
                    <Legend color="bg-purple-400" label="商家承担券" />
                    <Legend color="bg-purple-200" label="平台承担券" />
                    <Legend color="bg-amber-300" label="配送补贴" />
                    <Legend color="bg-rose-200" label="服务费(减)" />
                    <Legend color="bg-forest-500" label="利润" />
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
                    <StatCell label="套餐食材成本" value={formatCurrency(comboCostDetail.totalCost)} color="text-brand-600" />
                    <StatCell label="总份数" value={String(comboCostDetail.totalPortions)} color="text-gray-800" />
                    <StatCell label="单份平均成本" value={formatCurrency(comboCostDetail.avgCostPerPortion)} color="text-forest-500" />
                    <StatCell label="菜品数" value={String(comboCostDetail.dishes.length)} color="text-gray-800" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {view === "matrix" && matrix && (
        <div className="card">
          <div className="flex items-start justify-between mb-5 gap-4 flex-wrap">
            <div>
              <h3 className="font-semibold text-gray-800 flex items-center gap-2 text-lg">
                <LayoutGrid size={18} className="text-brand-500" /> 批量调价 · 敏感度分析
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                基于套餐成本 {formatCurrency(comboCostDetail.totalCost)} 自动生成不同毛利 / 抽成 / 优惠组合下的建议售价
              </p>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">优惠券档位：</span>
                <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-lg">
                  {matrix.couponAmounts.map((c, idx) => (
                    <button
                      key={c}
                      onClick={() => setMatrixCouponIdx(idx)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                        matrixCouponIdx === idx
                          ? "bg-white shadow-sm text-brand-600"
                          : "text-gray-500 hover:text-gray-700"
                      }`}
                    >
                      券 ¥{c}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">应用到渠道：</span>
                <select
                  className="input py-1.5 text-sm w-32"
                  value={applyTarget}
                  onChange={(e) => setApplyTarget(e.target.value as PricingChannel)}
                >
                  {channels.map((c) => (
                    <option key={c.key} value={c.key}>{c.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr>
                  <th className="px-3 py-2.5 text-left bg-gray-50 font-semibold text-gray-700 border-b border-gray-100 sticky left-0 z-10">
                    <div className="flex items-center gap-1.5">
                      <Percent size={13} className="text-brand-500" /> 毛利目标 \ 抽成 →
                    </div>
                  </th>
                  {matrix.platformFeeRates.map((f) => (
                    <th
                      key={f}
                      className="px-3 py-2.5 text-center bg-gray-50 font-semibold text-gray-700 border-b border-gray-100 min-w-[110px]"
                    >
                      抽成 {f}%
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrix.grossMarginRates.map((gm, rIdx) => (
                  <tr key={gm} className={rIdx % 2 ? "bg-cream-50/40" : ""}>
                    <td className="px-3 py-2.5 font-semibold text-brand-600 border-b border-gray-50 sticky left-0 z-10 bg-inherit">
                      {gm}% 毛利
                    </td>
                    {matrix.platformFeeRates.map((pf, cIdx) => {
                      const flatIdx = rIdx * (matrix.platformFeeRates.length * matrix.couponAmounts.length)
                        + cIdx * matrix.couponAmounts.length
                        + matrixCouponIdx;
                      const row = matrix.rows[rIdx];
                      const cell: MatrixCell | undefined = row?.[flatIdx % row.length];
                      if (!cell) return <td key={pf} />;
                      const current = pricing[applyTarget];
                      const isMatch =
                        current.grossMarginRate === cell.grossMarginRate &&
                        current.platformFeeRate === cell.platformFeeRate &&
                        current.couponAmount === cell.couponAmount;
                      return (
                        <td
                          key={pf}
                          className="p-1.5 border-b border-gray-50"
                        >
                          <button
                            onClick={() => applyMatrixCell(cell)}
                            className={`w-full p-2 rounded-lg text-left transition-all border-2 ${
                              isMatch
                                ? "border-brand-400 bg-brand-50 shadow-sm"
                                : "border-transparent bg-white hover:border-brand-200 hover:shadow-sm"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-base font-bold text-gray-800 font-serif">
                                {formatCurrency(cell.suggestedPrice)}
                              </span>
                              {isMatch && <CheckCircle2 size={13} className="text-brand-500" />}
                            </div>
                            <div className="flex items-center justify-between mt-0.5">
                              <span className="text-[10px] text-forest-600 font-medium">
                                利 {formatCurrency(cell.profit)}
                              </span>
                              <span className="text-[10px] text-gray-400">
                                {cell.profitRate.toFixed && formatPercent(cell.profitRate)}
                              </span>
                            </div>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-[11px] text-gray-400 mt-4 flex items-center gap-1.5">
            <ScanSearch size={12} />
            点击任意单元格即可将对应毛利率、抽成、优惠券参数应用到「{channels.find((c) => c.key === applyTarget)?.label}」渠道并返回对比视图
          </p>
        </div>
      )}

      {view === "templates" && (
        <div className="card">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-semibold text-gray-800 flex items-center gap-2 text-lg">
                <BookTemplate size={18} className="text-brand-500" /> 常用定价模板
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                保存当前三套参数为模板，下次直接调用（存本地浏览器）
              </p>
            </div>
            {!showSaveTpl ? (
              <button
                className="btn-primary"
                onClick={() => setShowSaveTpl(true)}
              >
                <Save size={14} /> 保存当前为模板
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  className="input w-56"
                  placeholder="模板名称，例：轻食简餐店标准"
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  autoFocus
                />
                <button className="btn-primary" onClick={handleSaveTpl}>
                  确认保存
                </button>
                <button className="btn-ghost" onClick={() => setShowSaveTpl(false)}>
                  取消
                </button>
              </div>
            )}
          </div>

          {pricingTemplates.length === 0 ? (
            <p className="text-center py-16 text-gray-400 text-sm">
              还没有模板，点击右上角保存当前配置
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {pricingTemplates.map((tpl) => (
                <TemplateCard
                  key={tpl.id}
                  tpl={tpl}
                  comboCost={comboCostDetail.totalCost}
                  onLoad={() => loadPricingTemplate(tpl.id)}
                  onDelete={() => deletePricingTemplate(tpl.id)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {view === "verify" && verificationMap && (
        <div className="space-y-5">
          <div className="card">
            <h3 className="font-semibold text-gray-800 flex items-center gap-2 text-lg mb-1">
              <ScanSearch size={18} className="text-brand-500" /> 定价闭环校验
            </h3>
            <p className="text-xs text-gray-500 mb-5">
              从建议售价出发，按平台结算规则反算最终利润，确保「显示利润率 = 目标毛利率」，平台承担券不侵蚀商家利润
            </p>
            <div className="grid grid-cols-3 gap-4">
              {channels.map((ch) => {
                const v = verificationMap.get(ch.key)!;
                const ana = analyses[ch.key];
                return (
                  <div
                    key={ch.key}
                    className={`rounded-2xl border-2 overflow-hidden ${
                      v.passed ? "border-emerald-200 bg-emerald-50/30" : "border-red-200 bg-red-50/30"
                    }`}
                  >
                    <div className={`px-4 py-3 bg-gradient-to-br ${ch.accent} text-white`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <ch.Icon size={15} /> <b>{ch.label}</b>
                          <span className="text-white/80 text-xs">· {ch.sub}</span>
                        </div>
                        {v.passed ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/25 text-xs font-semibold">
                            <Check size={12} /> 校验通过
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/25 text-xs font-semibold">
                            ⚠ 校验失败
                          </span>
                        )}
                      </div>
                      <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <div className="text-white/75">目标毛利率</div>
                          <div className="font-bold text-sm">{formatPercent(v.targetRate)}</div>
                        </div>
                        <div>
                          <div className="text-white/75">反算利润率</div>
                          <div className="font-bold text-sm">{formatPercent(v.reverseRate)}</div>
                        </div>
                        <div>
                          <div className="text-white/75">差异</div>
                          <div className={`font-bold text-sm ${v.deltaAbs < 0.0015 ? "" : "text-amber-200"}`}>
                            {v.delta >= 0 ? "+" : ""}
                            {(v.delta * 100).toFixed(3)}pp
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="p-3 bg-white space-y-3 text-xs">
                      <div className="grid grid-cols-3 gap-2">
                        <div className="bg-gray-50 rounded-lg p-2">
                          <div className="text-[10px] uppercase tracking-wide text-gray-400 mb-1.5 font-semibold">
                            🏷️ 汇总 / 基准
                          </div>
                          <div className="space-y-0.5">
                            {v.breakdown.filter((b) => b.side === "summary").map((b) => (
                              <div key={b.step} className="flex justify-between py-1 border-b border-gray-100 last:border-b-0">
                                <span className="text-gray-700">{b.label.replace(/^[①-⑪]\s/, "")}</span>
                                <span className={`font-semibold ${b.step === "S11" ? (b.value >= 0 ? "text-forest-600" : "text-red-600") : "text-gray-800"}`}>
                                  {b.step === "S11" || b.value >= 0 ? "" : "−"}
                                  {formatCurrency(Math.abs(b.value))}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="bg-sky-50 rounded-lg p-2">
                          <div className="text-[10px] uppercase tracking-wide text-sky-500 mb-1.5 font-semibold">
                            💳 平台侧资金流
                          </div>
                          <div className="space-y-0.5">
                            {v.breakdown.filter((b) => b.side === "platform").map((b) => (
                              <div key={b.step} className="flex justify-between py-1 border-b border-sky-100 last:border-b-0">
                                <span className="text-sky-800">{b.label.replace(/^[①-⑪]\s/, "")}</span>
                                <span className={`font-semibold ${b.value >= 0 ? "text-sky-700" : "text-sky-600"}`}>
                                  {b.value >= 0 ? "" : "−"}
                                  {formatCurrency(Math.abs(b.value))}
                                </span>
                              </div>
                            ))}
                          </div>
                          <div className="mt-1.5 pt-1.5 border-t border-sky-100 text-[10px] text-sky-400">
                            平台承担的券不侵蚀商家利润，仅作平台侧展示
                          </div>
                        </div>

                        <div className="bg-emerald-50 rounded-lg p-2">
                          <div className="text-[10px] uppercase tracking-wide text-emerald-500 mb-1.5 font-semibold">
                            💰 商家侧资金流
                          </div>
                          <div className="space-y-0.5">
                            {v.breakdown.filter((b) => b.side === "merchant").map((b) => (
                              <div key={b.step} className="flex justify-between py-1 border-b border-emerald-100 last:border-b-0">
                                <span className="text-emerald-800">{b.label.replace(/^[①-⑪]\s/, "")}</span>
                                <span className={`font-semibold ${b.step === "S7" ? "text-forest-600" : "text-emerald-700"}`}>
                                  {b.step === "S7" ? "" : (b.value >= 0 ? "" : "−")}
                                  {formatCurrency(Math.abs(b.value))}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 mt-1 border-t border-gray-100 text-[11px] text-gray-500 space-y-0.5">
                        <div>📝 计算说明：</div>
                        {v.breakdown.map((b) => (
                          <div key={b.step} className="flex items-start gap-1 pl-1">
                            <span className="text-gray-400 shrink-0">{b.step}</span>
                            <span className="text-gray-600">{b.formula}</span>
                          </div>
                        ))}
                      </div>

                      <div className="pt-2 mt-1 border-t border-gray-100 text-[11px] text-gray-500">
                        建议售价 {formatCurrency(ana.suggestedPrice)} · 商家实收 {formatCurrency(ana.merchantNetIncome)} · 平台抽成 {formatCurrency(ana.platformFee)} · 固定服务费 {formatCurrency(ana.serviceFee || 0)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {view === "fluctuation" && (
        <div className="space-y-5">
          <div className="card">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <h3 className="font-semibold text-gray-800 flex items-center gap-2 text-lg mb-1">
                  <Gauge size={18} className="text-brand-500" /> 食材成本波动模拟
                </h3>
                <p className="text-xs text-gray-500">
                  临时模拟食材涨/跌价，预览对当前选中套餐的菜品、成本、三渠道售价影响，确认后再覆盖原价
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500">查看套餐：</span>
                  <select
                    className="input py-1.5 text-sm min-w-[140px]"
                    value={selectedComboId ?? ""}
                    onChange={(e) => e.target.value && setSelectedCombo(e.target.value)}
                  >
                    {combos.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="h-6 w-px bg-gray-200 mx-1" />

                <div className="flex items-center gap-2">
                  <Sparkles size={13} className="text-amber-500" />
                  <span className="text-xs text-gray-500">调价方案：</span>
                  <select
                    className="input py-1.5 text-sm min-w-[160px]"
                    value={activeAdjScenarioId ?? ""}
                    onChange={(e) => {
                      if (e.target.value) {
                        loadPriceAdjScenario(e.target.value);
                      } else {
                        resetPriceAdjustments();
                      }
                    }}
                  >
                    <option value="">-- 选择已保存方案 --</option>
                    {priceAdjScenarios.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}（{p.adjustments.length}项食材）
                      </option>
                    ))}
                  </select>
                  {activeAdjScenarioId && (
                    <button
                      className="btn-ghost !px-2 !py-1.5"
                      title="删除该方案"
                      onClick={() => deletePriceAdjScenario(activeAdjScenarioId)}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    className="input py-1.5 text-sm w-40"
                    placeholder="方案名称，如：鸡胸涨10%米降5%"
                    value={scenarioName}
                    onChange={(e) => setScenarioName(e.target.value)}
                  />
                  <button
                    className="btn-primary !py-1.5"
                    disabled={!scenarioName.trim() || priceAdjustments.length === 0}
                    onClick={() => {
                      savePriceAdjScenario(scenarioName);
                      setScenarioName("");
                    }}
                  >
                    <Save size={13} /> 保存为方案
                  </button>
                </div>

                <div className="h-6 w-px bg-gray-200 mx-1" />

                <button
                  className="btn-ghost"
                  onClick={resetPriceAdjustments}
                  disabled={priceAdjustments.length === 0}
                >
                  <RotateCcw size={14} /> 全部重置
                </button>
                <button
                  className="btn-primary"
                  onClick={applyAdjustmentsToIngredients}
                  disabled={priceAdjustments.length === 0}
                >
                  <Check size={14} /> 确认应用到食材清单
                </button>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-12 gap-4">
              <div className="col-span-5">
                <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1.5">
                  <Package size={14} className="text-brand-500" /> 食材调价（%）
                </h4>
                <div className="max-h-[520px] overflow-y-auto pr-1 space-y-1">
                  {ingredients.map((ing) => {
                    const adj = priceAdjustments.find((a) => a.ingredientId === ing.id);
                    const imp = adjustmentImpact.ingredients.find(
                      (i) => i.ingredientId === ing.id
                    );
                    return (
                      <div
                        key={ing.id}
                        className="flex items-center gap-2 py-2 px-3 rounded-lg hover:bg-cream-50"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-gray-800 text-sm truncate">
                              {ing.name}
                            </span>
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded ${
                                ing.unitCategory === "weight"
                                  ? "bg-blue-50 text-blue-600"
                                  : ing.unitCategory === "volume"
                                  ? "bg-purple-50 text-purple-600"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {ing.unitCategory === "weight"
                                ? "重"
                                : ing.unitCategory === "volume"
                                ? "体"
                                : "个"}
                            </span>
                          </div>
                          <div className="text-[11px] text-gray-400">
                            {ing.purchaseQty}
                            {ing.purchaseUnit} ¥{ing.purchasePrice.toFixed(2)} · 损后 {formatCurrency(imp?.originalCost ?? 0)}/{ing.useUnit}
                          </div>
                        </div>
                        <input
                          type="number"
                          step="1"
                          className="input w-20 py-1.5 text-sm text-right"
                          placeholder="0"
                          value={adj?.deltaPct ?? ""}
                          onChange={(e) =>
                            setIngredientPriceAdjustment(
                              ing.id,
                              e.target.value ? parseFloat(e.target.value) : 0
                            )
                          }
                        />
                        <span className="w-14 text-xs text-gray-500">涨跌幅</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="col-span-7 space-y-4">
                {(() => {
                  const currentComboImpact = adjustmentImpact.combos.find(
                    (c) => c.comboId === selectedComboId
                  );
                  return (
                    <>
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-3 rounded-xl bg-cream-50">
                    <div className="text-[11px] text-gray-500">食材调价项</div>
                    <div className="text-lg font-bold text-gray-800 mt-0.5">{priceAdjustments.length}项</div>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50">
                    <div className="text-[11px] text-gray-500">套餐成本变化（{selectedCombo?.name ?? "未选套餐"}）</div>
                    <div className={`text-lg font-bold mt-0.5 ${
                      (currentComboImpact?.delta ?? 0) > 0
                        ? "text-red-600"
                        : (currentComboImpact?.delta ?? 0) < 0
                        ? "text-forest-600"
                        : "text-gray-800"
                    }`}>
                      {(currentComboImpact?.delta ?? 0) !== 0
                        ? `${(currentComboImpact?.delta ?? 0) > 0 ? "+" : ""}${formatCurrency(
                            currentComboImpact?.delta ?? 0
                          )}`
                        : "¥0.00"}
                    </div>
                    <div className="text-[11px] text-gray-400">
                      {formatCurrency(currentComboImpact?.originalCost ?? 0)}
                      <ArrowRight size={10} className="inline mx-0.5" />
                      {formatCurrency(currentComboImpact?.adjustedCost ?? 0)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-brand-50">
                    <div className="text-[11px] text-gray-500">影响菜品</div>
                    <div className="text-lg font-bold text-gray-800 mt-0.5">
                      {adjustmentImpact.dishes.filter((d) => Math.abs(d.delta) > 0.001).length} 道
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-gray-100 overflow-hidden">
                  <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-700 flex items-center gap-2">
                    <TrendingUp size={13} className="text-brand-500" /> 菜品 & 套餐成本变化（{selectedCombo?.name}）
                  </div>
                  <div className="divide-y divide-gray-50 max-h-[260px] overflow-y-auto">
                    {adjustmentImpact.dishes
                      .filter((d) => Math.abs(d.delta) > 0.0005)
                      .map((d) => (
                        <div key={d.dishId} className="flex items-center justify-between px-4 py-2 text-sm">
                          <span className="text-gray-700 font-medium">{d.dishName}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-gray-400 text-xs">{formatCurrency(d.originalCost)}</span>
                            <ArrowRight size={11} className="text-gray-400" />
                            <span className="text-gray-700">{formatCurrency(d.adjustedCost)}</span>
                            <span className={`text-xs font-bold w-14 text-right ${
                              d.delta > 0 ? "text-red-600" : "text-forest-600"
                            }`}>
                              {d.delta > 0 ? "+" : ""}
                              {formatCurrency(d.delta)}
                            </span>
                          </div>
                        </div>
                      ))}
                    {adjustmentImpact.dishes.filter((d) => Math.abs(d.delta) > 0.0005).length === 0 && (
                      <div className="px-4 py-10 text-center text-gray-400 text-xs">
                        先在左侧调整食材价格，这里会实时显示影响
                      </div>
                    )}
                    {currentComboImpact && Math.abs(currentComboImpact.delta) > 0.0005 && (
                      <div className="px-4 py-2.5 bg-cream-50 border-t border-amber-100 flex items-center justify-between">
                        <span className="text-sm font-bold text-gray-700">套餐合计 · {currentComboImpact.comboName}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-500">{formatCurrency(currentComboImpact.originalCost)}</span>
                          <ArrowRight size={11} className="text-gray-400" />
                          <span className="text-sm font-bold">{formatCurrency(currentComboImpact.adjustedCost)}</span>
                          <span className={`text-sm font-bold ${
                            currentComboImpact.delta > 0 ? "text-red-600" : "text-forest-600"
                          }`}>
                            {currentComboImpact.delta > 0 ? "+" : ""}
                            {formatCurrency(currentComboImpact.delta)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-gray-100 overflow-hidden">
                  <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-700 flex items-center gap-2">
                    <Calculator size={13} className="text-brand-500" /> 三渠道建议售价变化（{selectedCombo?.name}）
                  </div>
                  <div className="grid grid-cols-3 divide-x divide-gray-100">
                    {channels.map((ch) => {
                      const orig = currentComboImpact?.originalPriceByChannel[ch.key];
                      const adj = currentComboImpact?.adjustedPriceByChannel[ch.key];
                      const diff = (adj?.suggestedPrice ?? 0) - (orig?.suggestedPrice ?? 0);
                      return (
                        <div key={ch.key} className={`px-4 py-3 ${ch.bg}`}>
                          <div className="flex items-center gap-1.5 text-xs text-gray-500">
                            <ch.Icon size={12} className={ch.text} /> {ch.label}
                          </div>
                          <div className="mt-1.5 flex items-baseline gap-2">
                            <span className="text-gray-400 text-xs">{formatCurrency(orig?.suggestedPrice ?? 0)}</span>
                            <ArrowRight size={11} className="text-gray-400" />
                            <span className="text-xl font-bold font-serif text-gray-800">
                              {formatCurrency(adj?.suggestedPrice ?? 0)}
                            </span>
                          </div>
                          <div className="flex items-baseline gap-2 mt-0.5">
                            <span className="text-[10px] text-gray-400">校验</span>
                            <span className="text-[10px] text-gray-600">{adj?.verifiedProfitRate ? formatPercent(adj.verifiedProfitRate) : "--"}</span>
                            <span className={`text-[10px] ${adj?.verificationPassed ? "text-forest-600" : "text-amber-600"}`}>
                              {adj?.verificationPassed ? "✅" : "⚠"}
                            </span>
                          </div>
                          <div className={`text-xs font-bold mt-0.5 ${
                            Math.abs(diff) < 0.005
                              ? "text-gray-400"
                              : diff > 0
                              ? "text-red-600"
                              : "text-forest-600"
                          }`}>
                            {Math.abs(diff) < 0.005
                              ? "持平"
                              : `${diff > 0 ? "加价 " : "让利 "}${formatCurrency(Math.abs(diff))} / 份`}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ChannelCard(props: {
  ch: ChannelMeta;
  plan: PricingPlan;
  ana: PriceAnalysis;
  isBest: boolean;
  Icon: typeof Store;
  onChange: (partial: Partial<PricingPlan>) => void;
}) {
  const { ch, plan, ana, isBest, Icon, onChange } = props;
  const {
    grossMarginRate,
    platformFeeRate,
    packagingFee,
    couponAmount,
    couponMerchantShare,
    deliverySubsidy,
    serviceFee,
  } = plan;

  return (
    <div
      className={`rounded-2xl overflow-hidden border-2 transition-all ${
        isBest
          ? `border-transparent ring-2 ${ch.ring} ring-offset-2 shadow-hover scale-[1.01]`
          : "border-gray-100 bg-white shadow-card"
      }`}
    >
      <div className={`stat-card bg-gradient-to-br ${ch.accent} relative`}>
        {isBest && (
          <div className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/25 text-xs font-semibold">
            <Star size={12} fill="currentColor" /> 利润最优
          </div>
        )}
        <div className="flex items-center gap-2 text-white/90 text-sm">
          <Icon size={16} /> {ch.label}
          <span className="opacity-75 text-xs">· {ch.sub}</span>
        </div>
        <div className="mt-3 flex items-end justify-between gap-4">
          <div>
            <p className="text-white/75 text-xs">💰 建议售价</p>
            <p className="text-3xl font-bold font-serif leading-none mt-1">
              {formatCurrency(ana.suggestedPrice)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-white/75 text-xs">📈 预计利润</p>
            <p className="text-2xl font-bold font-serif leading-none mt-1">
              {formatCurrency(ana.profit)}
            </p>
            <p className="text-white/80 text-xs mt-0.5 flex items-center gap-1 justify-end">
              <CheckCircle2 size={11} />
              利润率 = 目标 {formatPercent(ana.targetGrossMarginRate)}
            </p>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between text-xs text-white/80 gap-2 flex-wrap">
          <span>🏦 商家净收入 {formatCurrency(ana.merchantNetIncome)}</span>
          <span>📦 食材占比 {formatPercent(ana.costRatio)}</span>
        </div>
      </div>

      <div className="p-4 space-y-3 bg-white">
        <RangeRow
          label="毛利率目标"
          value={grossMarginRate}
          min={0}
          max={80}
          suffix="%"
          Icon={Percent}
          colorClass={ch.text}
          onChange={(v) => onChange({ grossMarginRate: v })}
        />
        <RangeRow
          label="平台 / 佣金抽成"
          value={platformFeeRate}
          min={0}
          max={40}
          suffix="%"
          Icon={Banknote}
          colorClass={ch.text}
          onChange={(v) => onChange({ platformFeeRate: v })}
        />

        <div className="grid grid-cols-2 gap-2">
          <NumField
            label="包装费"
            value={packagingFee}
            Icon={Package}
            colorClass={ch.text}
            onChange={(v) => onChange({ packagingFee: v })}
          />
          <NumField
            label="优惠券总额"
            value={couponAmount}
            Icon={Ticket}
            colorClass={ch.text}
            onChange={(v) => onChange({ couponAmount: v })}
          />
          <NumField
            label="配送费补贴"
            value={deliverySubsidy}
            Icon={Truck}
            colorClass={ch.text}
            onChange={(v) => onChange({ deliverySubsidy: v })}
          />
          <NumField
            label="服务费"
            value={serviceFee}
            Icon={Receipt}
            colorClass={ch.text}
            onChange={(v) => onChange({ serviceFee: v })}
          />
        </div>

        <RangeRow
          label="商家承担优惠券比例"
          value={couponMerchantShare}
          min={0}
          max={100}
          suffix="%"
          Icon={HandCoins}
          colorClass="text-purple-600"
          onChange={(v) => onChange({ couponMerchantShare: v })}
          hint={
            <span className="text-[10px]">
              商家出 <b className="text-purple-600">{formatCurrency(ana.couponMerchantPortion)}</b>
              ，平台/补贴出 <b className="text-purple-400">{formatCurrency(ana.couponPlatformPortion)}</b>
            </span>
          }
        />

        <div className={`mt-1 p-3 rounded-xl ${ch.bg} text-xs space-y-1`}>
          <Breakdown label="套餐食材成本" value={ana.comboCost} />
          <Breakdown label="+ 包装费" value={ana.packagingFee} />
          <Breakdown label="+ 平台抽成" value={ana.platformFee} muted />
          <Breakdown label="+ 商家承担券" value={ana.couponMerchantPortion} color="text-purple-600" />
          {ana.couponPlatformPortion > 0 && (
            <Breakdown label="+ 平台承担券（不计入商家）" value={ana.couponPlatformPortion} muted color="text-purple-400" />
          )}
          <Breakdown label="+ 配送补贴" value={ana.deliverySubsidy} color="text-amber-600" />
          {ana.serviceFee > 0 && (
            <Breakdown label="− 服务费（收入）" value={-ana.serviceFee} color="text-rose-600" />
          )}
          <div className="pt-1.5 mt-1.5 border-t border-white/80 flex justify-between items-center">
            <span className="font-semibold text-gray-700 flex items-center gap-1">
              = 最终利润
              <CheckCircle2 size={12} className="text-forest-500" />
            </span>
            <span className={`font-bold text-sm ${ana.profit >= 0 ? "text-forest-600" : "text-red-600"}`}>
              {formatCurrency(ana.profit)} ({formatPercent(ana.profitRate)})
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function RangeRow(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  suffix: string;
  Icon: typeof Percent;
  colorClass: string;
  onChange: (v: number) => void;
  hint?: React.ReactNode;
}) {
  const { label, value, min, max, suffix, Icon, colorClass, onChange, hint } = props;
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-xs font-medium text-gray-600 flex items-center gap-1">
          <Icon size={12} className={colorClass} /> {label}
        </label>
        <span className={`text-xs font-bold ${colorClass}`}>
          {value}{suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-1.5 bg-gray-200 rounded-full appearance-none cursor-pointer"
      />
      {hint && <div className="text-gray-500 mt-0.5">{hint}</div>}
    </div>
  );
}

function NumField(props: {
  label: string;
  value: number;
  Icon: typeof Package;
  colorClass: string;
  onChange: (v: number) => void;
}) {
  const { label, value, Icon, colorClass, onChange } = props;
  return (
    <div>
      <label className="text-xs font-medium text-gray-600 flex items-center gap-1 mb-1">
        <Icon size={12} className={colorClass} /> {label}
      </label>
      <input
        type="number"
        step="0.5"
        min="0"
        className="input py-1.5 text-sm"
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
      />
    </div>
  );
}

function Breakdown(props: {
  label: string;
  value: number;
  color?: string;
  muted?: boolean;
}) {
  const { label, value, color, muted } = props;
  return (
    <div className="flex justify-between">
      <span className={muted ? "text-gray-400" : "text-gray-600"}>{label}</span>
      <span className={`font-semibold ${muted ? "text-gray-500" : color ?? "text-gray-800"}`}>
        {value >= 0 ? "" : "−"}
        {formatCurrency(Math.abs(value))}
      </span>
    </div>
  );
}

function CompositionBar(props: {
  ch: ChannelMeta;
  ana: PriceAnalysis;
  Icon: typeof Store;
}) {
  const { ch, ana, Icon } = props;
  const base = ana.suggestedPrice || 1;
  const pct = (v: number) => (v / base) * 100;
  const blocks = [
    { color: "bg-brand-500", pct: pct(ana.comboCost), label: "食" },
    { color: "bg-accent-500", pct: pct(ana.packagingFee), label: "包" },
    { color: "bg-gray-400", pct: pct(ana.platformFee), label: "抽" },
    { color: "bg-purple-400", pct: pct(ana.couponMerchantPortion), label: "券商" },
    { color: "bg-purple-200", pct: pct(ana.couponPlatformPortion), label: "券平" },
    { color: "bg-amber-300", pct: pct(ana.deliverySubsidy), label: "补" },
    { color: "bg-rose-200", pct: pct(Math.max(0, -ana.serviceFee)), label: "服" },
  ];
  let used = blocks.reduce((s, b) => s + b.pct, 0);
  const profitPct = Math.max(Math.min(pct(ana.profit), 100 - used), 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
          <Icon size={14} className={ch.text} /> {ch.label}
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="font-medium text-gray-500">
            毛利 {(ana.targetGrossMarginRate * 100).toFixed(0)}%
          </span>
          <span className="text-sm font-bold text-gray-800">
            {formatCurrency(ana.suggestedPrice)}
          </span>
        </div>
      </div>
      <div className="h-6 rounded-lg overflow-hidden flex bg-gray-100">
        {blocks.filter((b) => b.pct > 0.3).map((b, i) => (
          <div
            key={i}
            className={`h-full ${b.color} transition-all flex items-center justify-center`}
            style={{ width: `${b.pct}%` }}
          >
            {b.pct > 6 && (
              <span className="text-[9px] text-white/90 font-semibold leading-none">
                {b.label}
              </span>
            )}
          </div>
        ))}
        <div
          className={`h-full flex-1 transition-all flex items-center justify-end pr-1 ${
            ana.profit >= 0 ? "bg-forest-500" : "bg-red-500"
          }`}
          style={{ width: `${profitPct}%` }}
        >
          <span className="text-[10px] text-white font-semibold leading-none">
            利{(pct(ana.profit)).toFixed(0)}%
          </span>
        </div>
      </div>
    </div>
  );
}

function Legend(props: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={`w-3 h-3 rounded ${props.color}`} /> {props.label}
    </div>
  );
}

function StatCell(props: { label: string; value: string; color: string }) {
  return (
    <div>
      <p className="text-xs text-gray-500">{props.label}</p>
      <p className={`text-xl font-bold font-serif mt-1 ${props.color}`}>
        {props.value}
      </p>
    </div>
  );
}

function TemplateCard(props: {
  tpl: PricingTemplate;
  comboCost: number;
  onLoad: () => void;
  onDelete: () => void;
}) {
  const { tpl, comboCost, onLoad, onDelete } = props;
  const preview = calcAllPricingAnalyses(comboCost, tpl.pricing);

  return (
    <div className="border border-gray-100 rounded-2xl p-4 hover:border-brand-200 hover:shadow-sm transition-all">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white">
            <Bookmark size={15} />
          </div>
          <div>
            <p className="font-semibold text-gray-800">{tpl.name}</p>
            <p className="text-[11px] text-gray-400">
              保存于 {new Date(tpl.createdAt).toLocaleDateString("zh-CN")}
            </p>
          </div>
        </div>
        <button
          className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
          onClick={() => {
            if (confirm(`确定删除模板「${tpl.name}」？`)) onDelete();
          }}
          title="删除模板"
        >
          <Trash2 size={14} />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {channels.map((ch) => {
          const p = tpl.pricing[ch.key];
          const a = preview[ch.key];
          return (
            <div
              key={ch.key}
              className={`rounded-lg p-2 ${ch.bg} border border-white/60`}
            >
              <p className={`text-[11px] font-semibold ${ch.text} flex items-center gap-1`}>
                <ch.Icon size={11} /> {ch.label}
              </p>
              <p className="text-sm font-bold text-gray-800 mt-0.5">
                {formatCurrency(a.suggestedPrice)}
              </p>
              <p className="text-[10px] text-gray-500">
                毛利 {p.grossMarginRate}% · 抽成 {p.platformFeeRate}%
              </p>
            </div>
          );
        })}
      </div>

      <button
        className="mt-3 w-full btn-primary flex items-center justify-center gap-1.5"
        onClick={onLoad}
      >
        <Download size={14} /> 加载此模板
      </button>
    </div>
  );
}
