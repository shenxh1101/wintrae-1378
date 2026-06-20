import {
  Carrot,
  ChefHat,
  UtensilsCrossed,
  Calculator,
  Download,
} from "lucide-react";
import { useAppStore } from "@/store";
import type { TabKey } from "@/types";
import IngredientList from "@/components/IngredientList";
import DishRecipe from "@/components/DishRecipe";
import ComboBuilder from "@/components/ComboBuilder";
import PricePreview from "@/components/PricePreview";
import ExportCenter from "@/components/ExportCenter";

const tabs: Array<{ key: TabKey; label: string; icon: typeof Carrot; desc: string }> = [
  { key: "ingredients", label: "食材清单", icon: Carrot, desc: "录入采购食材" },
  { key: "dishes", label: "菜品配方", icon: ChefHat, desc: "设置单菜用量" },
  { key: "combos", label: "套餐组合", icon: UtensilsCrossed, desc: "搭配套餐菜品" },
  { key: "pricing", label: "报价预览", icon: Calculator, desc: "核算售价利润" },
  { key: "export", label: "导出中心", icon: Download, desc: "保存打印导出" },
];

export default function Home() {
  const { activeTab, setActiveTab } = useAppStore();

  return (
    <div className="min-h-screen bg-cream-50">
      <header className="no-print border-b border-gray-100 bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-[1400px] mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center text-white shadow-lg shadow-brand-500/25">
              <span className="text-xl">🍽️</span>
            </div>
            <div>
              <h1 className="font-serif text-xl font-bold text-gray-800 leading-tight">
                餐饮套餐成本核算
              </h1>
              <p className="text-xs text-gray-500">
                Restaurant Cost Calculator · 本地数据安全存储
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-sm text-gray-500">
            <span className="hidden sm:inline">
              💡 提示：数据保存在浏览器本地，清除浏览器数据会丢失
            </span>
          </div>
        </div>
      </header>

      <div className="max-w-[1400px] mx-auto px-6 py-6">
        <div className="flex gap-6">
          <aside className="no-print w-56 shrink-0">
            <nav className="sticky top-[96px] space-y-1.5">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    className={`tab-btn ${
                      isActive ? "tab-btn-active" : "tab-btn-inactive"
                    }`}
                    onClick={() => setActiveTab(tab.key)}
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-brand-50 text-brand-600"
                      }`}
                    >
                      <Icon size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className={`font-semibold ${
                          isActive ? "text-white" : "text-gray-700"
                        }`}
                      >
                        {tab.label}
                      </p>
                      <p
                        className={`text-xs ${
                          isActive ? "text-brand-100" : "text-gray-400"
                        }`}
                      >
                        {tab.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </nav>

            <div className="mt-6 p-4 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white">
              <p className="text-sm font-semibold">📊 工作流程</p>
              <ol className="mt-2 space-y-1 text-xs text-brand-100">
                <li>1. 录入食材与采购价</li>
                <li>2. 配置菜品配方用量</li>
                <li>3. 组合套餐设置份数</li>
                <li>4. 调整毛利查看报价</li>
                <li>5. 保存/复制/打印方案</li>
              </ol>
            </div>
          </aside>

          <main className="flex-1 min-w-0">
            {activeTab === "ingredients" && <IngredientList />}
            {activeTab === "dishes" && <DishRecipe />}
            {activeTab === "combos" && <ComboBuilder />}
            {activeTab === "pricing" && <PricePreview />}
            {activeTab === "export" && <ExportCenter />}
          </main>
        </div>
      </div>

      <footer className="no-print mt-12 py-6 border-t border-gray-100 bg-white/50">
        <p className="text-center text-xs text-gray-400">
          🍜 餐饮套餐成本核算工具 · 让定价有据可依
        </p>
      </footer>
    </div>
  );
}
