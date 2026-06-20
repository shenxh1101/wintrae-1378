import { useState } from "react";
import { Plus, Pencil, Trash2, Search, Carrot, ArrowRightLeft } from "lucide-react";
import { useAppStore } from "@/store";
import {
  formatCurrency,
  calcUseUnitPrice,
  calcEffectiveUnitPrice,
  buildPurchaseSpecText,
  formatNumber,
} from "@/utils/calculator";
import type { Ingredient, PurchaseUnit, UseUnit } from "@/types";

interface IngredientForm {
  name: string;
  purchaseQty: number;
  purchaseUnit: PurchaseUnit;
  purchasePrice: number;
  lossRate: number;
  useUnit: UseUnit;
}

const emptyForm: IngredientForm = {
  name: "",
  purchaseQty: 500,
  purchaseUnit: "g",
  purchasePrice: 0,
  lossRate: 0,
  useUnit: "g",
};

const purchaseUnitOptions: Array<{ value: PurchaseUnit; label: string }> = [
  { value: "g", label: "克 (g)" },
  { value: "kg", label: "千克 (kg)" },
  { value: "ml", label: "毫升 (ml)" },
  { value: "L", label: "升 (L)" },
  { value: "个", label: "个 / 份" },
];

const useUnitOptions: Array<{ value: UseUnit; label: string }> = [
  { value: "g", label: "克 (g)" },
  { value: "ml", label: "毫升 (ml)" },
  { value: "个", label: "个" },
];

export default function IngredientList() {
  const { ingredients, addIngredient, updateIngredient, removeIngredient } =
    useAppStore();
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<IngredientForm>(emptyForm);
  const [showForm, setShowForm] = useState(false);

  const filtered = ingredients.filter((i) =>
    i.name.toLowerCase().includes(search.toLowerCase())
  );

  const startEdit = (ing: Ingredient) => {
    setEditingId(ing.id);
    setForm({
      name: ing.name,
      purchaseQty: ing.purchaseQty,
      purchaseUnit: ing.purchaseUnit,
      purchasePrice: ing.purchasePrice,
      lossRate: ing.lossRate,
      useUnit: ing.useUnit,
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(false);
  };

  const handleSubmit = () => {
    if (!form.name.trim() || form.purchaseQty <= 0) return;
    if (editingId) {
      updateIngredient(editingId, form);
    } else {
      addIngredient(form);
    }
    resetForm();
  };

  return (
    <div className="space-y-5 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center">
            <Carrot size={22} />
          </div>
          <div>
            <h2 className="font-serif text-xl font-bold text-gray-800">
              食材清单
            </h2>
            <p className="text-sm text-gray-500">
              共 {ingredients.length} 种食材 · 自动换算 g↔kg、ml↔L、按个计价
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              className="input pl-9 w-56"
              placeholder="搜索食材..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            className="btn-primary"
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
          >
            <Plus size={16} /> 新增食材
          </button>
        </div>
      </div>

      {showForm && (
        <div className="card animate-fade-in-up border-brand-200">
          <h3 className="font-semibold text-gray-800 mb-4">
            {editingId ? "编辑食材" : "新增食材"}
          </h3>
          <div className="grid grid-cols-12 gap-4 items-end">
            <div className="col-span-3">
              <label className="label">食材名称</label>
              <input
                className="input"
                placeholder="例：鸡胸肉"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="col-span-2">
              <label className="label">采购数量</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="input"
                value={form.purchaseQty}
                onChange={(e) =>
                  setForm({
                    ...form,
                    purchaseQty: parseFloat(e.target.value) || 0,
                  })
                }
              />
            </div>
            <div className="col-span-2">
              <label className="label">采购单位</label>
              <select
                className="input"
                value={form.purchaseUnit}
                onChange={(e) =>
                  setForm({ ...form, purchaseUnit: e.target.value as PurchaseUnit })
                }
              >
                {purchaseUnitOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-1 flex justify-center">
              <ArrowRightLeft
                size={18}
                className="text-gray-300"
              />
            </div>
            <div className="col-span-2">
              <label className="label">使用单位</label>
              <select
                className="input"
                value={form.useUnit}
                onChange={(e) =>
                  setForm({ ...form, useUnit: e.target.value as UseUnit })
                }
              >
                {useUnitOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className="label">采购价 (元)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="input"
                value={form.purchasePrice}
                onChange={(e) =>
                  setForm({
                    ...form,
                    purchasePrice: parseFloat(e.target.value) || 0,
                  })
                }
              />
            </div>
          </div>
          <div className="grid grid-cols-12 gap-4 mt-4">
            <div className="col-span-3">
              <label className="label">损耗率 (%)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="99"
                className="input"
                value={form.lossRate}
                onChange={(e) =>
                  setForm({
                    ...form,
                    lossRate: parseFloat(e.target.value) || 0,
                  })
                }
              />
            </div>
            <div className="col-span-9 flex items-end">
              <div className="flex gap-4 text-sm bg-cream-50 rounded-lg px-4 py-2 flex-1">
                <span className="text-gray-600">
                  采购规格：
                  <span className="font-semibold text-gray-800">
                    {form.purchaseQty}
                    {form.purchaseUnit} × {formatCurrency(form.purchasePrice)}
                  </span>
                </span>
                <span className="text-gray-600">
                  换算后每{form.useUnit}：
                  <span className="font-semibold text-brand-600">
                    {formatCurrency(
                      calcUseUnitPrice({
                        ...form,
                        id: "",
                        createdAt: "",
                      })
                    )}
                  </span>
                </span>
                {form.lossRate > 0 && (
                  <span className="text-gray-600">
                    含损耗({form.lossRate}%)：
                    <span className="font-semibold text-red-500">
                      {formatCurrency(
                        calcEffectiveUnitPrice({
                          ...form,
                          id: "",
                          createdAt: "",
                        })
                      )}
                    </span>
                  </span>
                )}
              </div>
              <div className="flex justify-end gap-2 ml-4">
                <button className="btn-ghost" onClick={resetForm}>
                  取消
                </button>
                <button className="btn-primary" onClick={handleSubmit}>
                  {editingId ? "保存修改" : "添加食材"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-cream-100 text-gray-700">
              <th className="text-left px-4 py-3 font-semibold">食材名称</th>
              <th className="text-left px-4 py-3 font-semibold">采购规格</th>
              <th className="text-right px-4 py-3 font-semibold">采购总价</th>
              <th className="text-center px-4 py-3 font-semibold">换算</th>
              <th className="text-right px-4 py-3 font-semibold">
                每使用单位价
              </th>
              <th className="text-right px-4 py-3 font-semibold">损耗率</th>
              <th className="text-right px-4 py-3 font-semibold">
                损耗后有效单价
              </th>
              <th className="text-center px-4 py-3 font-semibold w-24">操作</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-12 text-gray-400">
                  暂无食材，点击右上角"新增食材"开始录入
                </td>
              </tr>
            ) : (
              filtered.map((ing, idx) => {
                const useUnitPrice = calcUseUnitPrice(ing);
                const effPrice = calcEffectiveUnitPrice(ing);
                return (
                  <tr
                    key={ing.id}
                    className={`border-t border-gray-100 hover:bg-cream-50 transition-colors ${
                      idx % 2 === 1 ? "bg-gray-50/50" : ""
                    }`}
                  >
                    <td className="px-4 py-3 font-medium text-gray-800">
                      {ing.name}
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {buildPurchaseSpecText(ing.purchaseQty, ing.purchaseUnit)}
                      <span className="text-brand-600">
                        {" × "}
                        {formatCurrency(ing.purchasePrice)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-gray-700">
                      {formatCurrency(ing.purchasePrice)}
                    </td>
                    <td className="px-4 py-3 text-center text-xs text-gray-400">
                      {ing.purchaseUnit}→{ing.useUnit}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-gray-700">
                      {formatCurrency(useUnitPrice)}
                      <span className="text-xs text-gray-400 ml-0.5">
                        /{ing.useUnit}
                      </span>
                      {useUnitPrice > 0 && (
                        <div className="text-[10px] text-gray-400">
                          ≈{formatNumber(useUnitPrice, 5)}元
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs ${
                          ing.lossRate > 10
                            ? "bg-red-50 text-red-600"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {ing.lossRate}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-brand-600">
                      {formatCurrency(effPrice)}
                      <span className="text-xs text-gray-400 ml-0.5">
                        /{ing.useUnit}
                      </span>
                      {ing.lossRate > 0 && (
                        <div className="text-[10px] text-red-400">
                          +{(ing.lossRate).toFixed(1)}% 成本
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          className="p-1.5 rounded-lg text-gray-500 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                          onClick={() => startEdit(ing)}
                          title="编辑"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          className="p-1.5 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                          onClick={() => removeIngredient(ing.id)}
                          title="删除"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
