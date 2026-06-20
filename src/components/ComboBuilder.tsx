import { useState, useMemo } from "react";
import { Plus, Pencil, Trash2, UtensilsCrossed, PlusCircle } from "lucide-react";
import { useAppStore } from "@/store";
import {
  formatCurrency,
  calcAllDishCosts,
  calcComboCost,
} from "@/utils/calculator";

export default function ComboBuilder() {
  const {
    combos,
    dishes,
    ingredients,
    dishIngredients,
    comboDishes,
    selectedComboId,
    setSelectedCombo,
    addCombo,
    updateCombo,
    removeCombo,
    addComboDish,
    updateComboDish,
    removeComboDish,
  } = useAppStore();

  const [newComboName, setNewComboName] = useState("");
  const [newComboDesc, setNewComboDesc] = useState("");
  const [showNewCombo, setShowNewCombo] = useState(false);
  const [editingComboId, setEditingComboId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [selectedDishId, setSelectedDishId] = useState("");
  const [newPortions, setNewPortions] = useState<number>(1);

  const selectedCombo = combos.find((c) => c.id === selectedComboId);

  const dishCostMap = useMemo(
    () => calcAllDishCosts(dishes, dishIngredients, ingredients),
    [dishes, dishIngredients, ingredients]
  );

  const comboCost = useMemo(() => {
    if (!selectedCombo) return null;
    return calcComboCost(selectedCombo, comboDishes, dishCostMap);
  }, [selectedCombo, comboDishes, dishCostMap]);

  const handleAddCombo = () => {
    if (!newComboName.trim()) return;
    addCombo({ name: newComboName, description: newComboDesc });
    setNewComboName("");
    setNewComboDesc("");
    setShowNewCombo(false);
  };

  const startEditCombo = () => {
    if (!selectedCombo) return;
    setEditingComboId(selectedCombo.id);
    setEditName(selectedCombo.name);
    setEditDesc(selectedCombo.description);
  };

  const saveEditCombo = () => {
    if (editingComboId && editName.trim()) {
      updateCombo(editingComboId, { name: editName, description: editDesc });
    }
    setEditingComboId(null);
  };

  const handleAddDish = () => {
    if (!selectedComboId || !selectedDishId || newPortions <= 0) return;
    addComboDish(selectedComboId, selectedDishId, newPortions);
    setSelectedDishId("");
    setNewPortions(1);
  };

  const usedDishIds = useMemo(
    () =>
      new Set(
        comboDishes
          .filter((cd) => cd.comboId === selectedComboId)
          .map((cd) => cd.dishId)
      ),
    [comboDishes, selectedComboId]
  );

  return (
    <div className="animate-fade-in-up">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center">
          <UtensilsCrossed size={22} />
        </div>
        <div>
          <h2 className="font-serif text-xl font-bold text-gray-800">
            套餐组合
          </h2>
          <p className="text-sm text-gray-500">共 {combos.length} 个套餐</p>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-4">
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-800">套餐列表</h3>
              <button
                className="text-brand-600 hover:text-brand-700 text-sm font-medium"
                onClick={() => setShowNewCombo(true)}
              >
                + 新增
              </button>
            </div>

            {showNewCombo && (
              <div className="mb-4 p-3 bg-cream-50 rounded-xl space-y-2 animate-fade-in-up">
                <input
                  className="input"
                  placeholder="套餐名称"
                  value={newComboName}
                  onChange={(e) => setNewComboName(e.target.value)}
                />
                <input
                  className="input"
                  placeholder="套餐描述（可选）"
                  value={newComboDesc}
                  onChange={(e) => setNewComboDesc(e.target.value)}
                />
                <div className="flex gap-2">
                  <button
                    className="btn-ghost flex-1 py-1.5"
                    onClick={() => setShowNewCombo(false)}
                  >
                    取消
                  </button>
                  <button
                    className="btn-primary flex-1 py-1.5"
                    onClick={handleAddCombo}
                  >
                    添加
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {combos.length === 0 ? (
                <p className="text-center py-8 text-gray-400 text-sm">
                  暂无套餐
                </p>
              ) : (
                combos.map((combo) => {
                  const cost = calcComboCost(combo, comboDishes, dishCostMap);
                  const isActive = combo.id === selectedComboId;
                  return (
                    <div
                      key={combo.id}
                      className={`p-3 rounded-xl cursor-pointer transition-all ${
                        isActive
                          ? "bg-brand-500 text-white shadow-hover"
                          : "bg-gray-50 hover:bg-cream-100 text-gray-700"
                      }`}
                      onClick={() => setSelectedCombo(combo.id)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold truncate">
                            {combo.name}
                          </p>
                          {combo.description && (
                            <p
                              className={`text-xs mt-0.5 truncate ${
                                isActive ? "text-brand-100" : "text-gray-500"
                              }`}
                            >
                              {combo.description}
                            </p>
                          )}
                          <p
                            className={`text-xs mt-1 ${
                              isActive ? "text-brand-100" : "text-gray-400"
                            }`}
                          >
                            {cost.totalPortions} 份 · {cost.dishes.length} 道菜
                          </p>
                        </div>
                        <span
                          className={`text-sm font-bold ml-2 ${
                            isActive ? "text-white" : "text-brand-600"
                          }`}
                        >
                          {formatCurrency(cost.totalCost)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="col-span-8">
          <div className="card h-full">
            {!selectedCombo ? (
              <div className="h-full flex flex-col items-center justify-center py-20 text-gray-400">
                <UtensilsCrossed size={48} className="mb-3 opacity-40" />
                <p>请从左侧选择或创建一个套餐</p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex items-start justify-between">
                  <div>
                    {editingComboId === selectedCombo.id ? (
                      <div className="space-y-2 max-w-sm">
                        <input
                          className="input"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                        />
                        <input
                          className="input"
                          placeholder="描述"
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                        />
                        <div className="flex gap-2">
                          <button
                            className="btn-ghost"
                            onClick={() => setEditingComboId(null)}
                          >
                            取消
                          </button>
                          <button
                            className="btn-primary"
                            onClick={saveEditCombo}
                          >
                            保存
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <h3 className="font-serif text-2xl font-bold text-gray-800">
                          {selectedCombo.name}
                        </h3>
                        {selectedCombo.description && (
                          <p className="text-gray-500 mt-1">
                            {selectedCombo.description}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {editingComboId !== selectedCombo.id && (
                      <>
                        <button className="btn-ghost" onClick={startEditCombo}>
                          <Pencil size={14} /> 编辑
                        </button>
                        <button
                          className="btn-danger"
                          onClick={() => {
                            if (confirm("确定删除此套餐？")) {
                              removeCombo(selectedCombo.id);
                            }
                          }}
                        >
                          <Trash2 size={14} /> 删除
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 p-4 bg-gradient-to-r from-brand-50 to-accent-500/10 rounded-2xl">
                  <div>
                    <p className="text-sm text-gray-600">套餐总成本</p>
                    <p className="text-2xl font-bold text-brand-600 font-serif mt-1">
                      {formatCurrency(comboCost?.totalCost ?? 0)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">总份数</p>
                    <p className="text-2xl font-bold text-gray-800 font-serif mt-1">
                      {comboCost?.totalPortions ?? 0}
                      <span className="text-lg font-normal text-gray-500 ml-1">
                        份
                      </span>
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">单份平均成本</p>
                    <p className="text-2xl font-bold text-forest-500 font-serif mt-1">
                      {formatCurrency(comboCost?.avgCostPerPortion ?? 0)}
                    </p>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-gray-800">套餐菜品</h4>
                  </div>

                  <div className="flex gap-2 mb-4 p-3 bg-cream-50 rounded-xl flex-wrap">
                    <select
                      className="input flex-1 min-w-[220px]"
                      value={selectedDishId}
                      onChange={(e) => setSelectedDishId(e.target.value)}
                    >
                      <option value="">选择菜品添加到套餐...</option>
                      {dishes
                        .filter((d) => !usedDishIds.has(d.id))
                        .map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name} — 单份{" "}
                            {formatCurrency(
                              dishCostMap.get(d.id)?.totalCost ?? 0
                            )}
                          </option>
                        ))}
                    </select>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        className="input w-24"
                        placeholder="份数"
                        min="1"
                        value={newPortions || ""}
                        onChange={(e) =>
                          setNewPortions(parseInt(e.target.value) || 1)
                        }
                      />
                      <span className="text-sm text-gray-500">份</span>
                    </div>
                    <button
                      className="btn-primary whitespace-nowrap"
                      onClick={handleAddDish}
                    >
                      <PlusCircle size={16} /> 添加
                    </button>
                  </div>

                  <div className="border border-gray-100 rounded-xl overflow-hidden">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-cream-100 text-gray-700">
                          <th className="text-left px-4 py-2.5 font-semibold">
                            菜品名称
                          </th>
                          <th className="text-right px-4 py-2.5 font-semibold">
                            份数
                          </th>
                          <th className="text-right px-4 py-2.5 font-semibold">
                            单份成本
                          </th>
                          <th className="text-right px-4 py-2.5 font-semibold">
                            占比
                          </th>
                          <th className="text-right px-4 py-2.5 font-semibold">
                            小计
                          </th>
                          <th
                            className="text-center px-4 py-2.5 font-semibold w-12"
                          >
                            ✕
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {!comboCost || comboCost.dishes.length === 0 ? (
                          <tr>
                            <td
                              colSpan={6}
                              className="text-center py-8 text-gray-400"
                            >
                              还未添加菜品，请在上方选择菜品并设置份数
                            </td>
                          </tr>
                        ) : (
                          comboCost.dishes.map((dishDetail) => {
                            const cd = comboDishes.find(
                              (c) =>
                                c.comboId === selectedComboId &&
                                c.dishId === dishDetail.dishId
                            );
                            const totalCost = comboCost.totalCost || 1;
                            const ratio = dishDetail.totalCost / totalCost;
                            return (
                              <tr
                                key={dishDetail.dishId}
                                className="border-t border-gray-100 hover:bg-cream-50/60"
                              >
                                <td className="px-4 py-2.5 font-medium text-gray-800">
                                  {dishDetail.dishName}
                                </td>
                                <td className="px-4 py-2.5 text-right">
                                  <input
                                    type="number"
                                    min="1"
                                    className="w-20 px-2 py-1 border border-gray-200 rounded-md text-right focus:outline-none focus:ring-1 focus:ring-brand-300"
                                    value={dishDetail.portions}
                                    onChange={(e) => {
                                      if (cd) {
                                        updateComboDish(
                                          cd.id,
                                          parseInt(e.target.value) || 1
                                        );
                                      }
                                    }}
                                  />
                                  <span className="text-xs text-gray-500 ml-1">
                                    份
                                  </span>
                                </td>
                                <td className="px-4 py-2.5 text-right text-gray-600">
                                  {formatCurrency(dishDetail.unitCost)}
                                </td>
                                <td className="px-4 py-2.5 text-right">
                                  <div className="flex items-center justify-end gap-1.5">
                                    <div className="w-12 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-brand-500 rounded-full"
                                        style={{
                                          width: `${Math.min(ratio * 100, 100)}%`,
                                        }}
                                      />
                                    </div>
                                    <span className="text-xs text-gray-500 w-10 text-right">
                                      {(ratio * 100).toFixed(0)}%
                                    </span>
                                  </div>
                                </td>
                                <td className="px-4 py-2.5 text-right font-semibold text-brand-600">
                                  {formatCurrency(dishDetail.totalCost)}
                                </td>
                                <td className="px-4 py-2.5 text-center">
                                  <button
                                    className="p-1 text-gray-400 hover:text-red-500"
                                    onClick={() => {
                                      if (cd) removeComboDish(cd.id);
                                    }}
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
