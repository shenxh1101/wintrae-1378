import { useState } from "react";
import { Plus, Pencil, Trash2, Search, Carrot } from "lucide-react";
import { useAppStore } from "@/store";
import { formatCurrency } from "@/utils/calculator";
import type { Ingredient } from "@/types";
import { calcEffectiveUnitPrice } from "@/utils/calculator";

const emptyForm: Omit<Ingredient, "id" | "createdAt"> = {
  name: "",
  spec: "500g",
  purchasePrice: 0,
  lossRate: 0,
  unit: "g",
};

export default function IngredientList() {
  const { ingredients, addIngredient, updateIngredient, removeIngredient } =
    useAppStore();
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);

  const filtered = ingredients.filter((i) =>
    i.name.toLowerCase().includes(search.toLowerCase())
  );

  const startEdit = (ing: Ingredient) => {
    setEditingId(ing.id);
    setForm({
      name: ing.name,
      spec: ing.spec,
      purchasePrice: ing.purchasePrice,
      lossRate: ing.lossRate,
      unit: ing.unit,
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(false);
  };

  const handleSubmit = () => {
    if (!form.name.trim()) return;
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
              共 {ingredients.length} 种食材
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
          <div className="grid grid-cols-5 gap-4">
            <div>
              <label className="label">食材名称</label>
              <input
                className="input"
                placeholder="例：鸡胸肉"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="label">规格</label>
              <input
                className="input"
                placeholder="例：500g"
                value={form.spec}
                onChange={(e) => setForm({ ...form, spec: e.target.value })}
              />
            </div>
            <div>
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
            <div>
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
            <div>
              <label className="label">库存单位</label>
              <select
                className="input"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
              >
                <option value="g">克 (g)</option>
                <option value="ml">毫升 (ml)</option>
                <option value="个">个</option>
                <option value="kg">千克 (kg)</option>
                <option value="L">升 (L)</option>
                <option value="包">包</option>
                <option value="袋">袋</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <button className="btn-ghost" onClick={resetForm}>
              取消
            </button>
            <button className="btn-primary" onClick={handleSubmit}>
              {editingId ? "保存修改" : "添加食材"}
            </button>
          </div>
        </div>
      )}

      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-cream-100 text-gray-700">
              <th className="text-left px-5 py-3 font-semibold">食材名称</th>
              <th className="text-left px-5 py-3 font-semibold">规格</th>
              <th className="text-right px-5 py-3 font-semibold">采购价</th>
              <th className="text-right px-5 py-3 font-semibold">损耗率</th>
              <th className="text-right px-5 py-3 font-semibold">
                有效单价 (含损耗)
              </th>
              <th className="text-center px-5 py-3 font-semibold">单位</th>
              <th className="text-center px-5 py-3 font-semibold w-28">操作</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="text-center py-12 text-gray-400"
                >
                  暂无食材，点击右上角"新增食材"开始录入
                </td>
              </tr>
            ) : (
              filtered.map((ing, idx) => (
                <tr
                  key={ing.id}
                  className={`border-t border-gray-100 hover:bg-cream-50 transition-colors ${
                    idx % 2 === 1 ? "bg-gray-50/50" : ""
                  }`}
                >
                  <td className="px-5 py-3 font-medium text-gray-800">
                    {ing.name}
                  </td>
                  <td className="px-5 py-3 text-gray-600">{ing.spec}</td>
                  <td className="px-5 py-3 text-right text-gray-700">
                    {formatCurrency(ing.purchasePrice)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-xs">
                      {ing.lossRate}%
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right font-semibold text-brand-600">
                    {formatCurrency(calcEffectiveUnitPrice(ing))}
                  </td>
                  <td className="px-5 py-3 text-center text-gray-600">
                    {ing.unit}
                  </td>
                  <td className="px-5 py-3">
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
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
