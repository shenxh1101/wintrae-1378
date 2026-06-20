import { useState, useMemo } from "react";
import { Plus, Pencil, Trash2, ChefHat, PlusCircle } from "lucide-react";
import { useAppStore } from "@/store";
import {
  formatCurrency,
  calcDishCost,
  buildPurchaseSpecText,
  formatNumber,
  calcEffectiveUnitPrice,
  getUnitCategory,
} from "@/utils/calculator";
import type { UnitCategory } from "@/types";

export default function DishRecipe() {
  const {
    dishes,
    ingredients,
    dishIngredients,
    selectedDishId,
    setSelectedDish,
    addDish,
    updateDish,
    removeDish,
    addDishIngredient,
    updateDishIngredient,
    removeDishIngredient,
  } = useAppStore();

  const [newDishName, setNewDishName] = useState("");
  const [newDishDesc, setNewDishDesc] = useState("");
  const [showNewDish, setShowNewDish] = useState(false);
  const [editingDishId, setEditingDishId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [selectedIngredientId, setSelectedIngredientId] = useState("");
  const [newQuantity, setNewQuantity] = useState<number>(0);

  const selectedDish = dishes.find((d) => d.id === selectedDishId);

  const dishCost = useMemo(() => {
    if (!selectedDish) return null;
    return calcDishCost(selectedDish, dishIngredients, ingredients);
  }, [selectedDish, dishIngredients, ingredients]);

  const handleAddDish = () => {
    if (!newDishName.trim()) return;
    addDish({ name: newDishName, description: newDishDesc });
    setNewDishName("");
    setNewDishDesc("");
    setShowNewDish(false);
  };

  const startEditDish = () => {
    if (!selectedDish) return;
    setEditingDishId(selectedDish.id);
    setEditName(selectedDish.name);
    setEditDesc(selectedDish.description);
  };

  const saveEditDish = () => {
    if (editingDishId && editName.trim()) {
      updateDish(editingDishId, { name: editName, description: editDesc });
    }
    setEditingDishId(null);
  };

  const handleAddIngredient = () => {
    if (!selectedDishId || !selectedIngredientId || newQuantity <= 0) return;
    addDishIngredient(selectedDishId, selectedIngredientId, newQuantity);
    setSelectedIngredientId("");
    setNewQuantity(0);
  };

  const selectedIngredient = ingredients.find(
    (i) => i.id === selectedIngredientId
  );

  return (
    <div className="animate-fade-in-up">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center">
          <ChefHat size={22} />
        </div>
        <div>
          <h2 className="font-serif text-xl font-bold text-gray-800">
            菜品配方
          </h2>
          <p className="text-sm text-gray-500">共 {dishes.length} 道菜</p>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-4">
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-800">菜品列表</h3>
              <button
                className="text-brand-600 hover:text-brand-700 text-sm font-medium"
                onClick={() => setShowNewDish(true)}
              >
                + 新增
              </button>
            </div>

            {showNewDish && (
              <div className="mb-4 p-3 bg-cream-50 rounded-xl space-y-2 animate-fade-in-up">
                <input
                  className="input"
                  placeholder="菜品名称"
                  value={newDishName}
                  onChange={(e) => setNewDishName(e.target.value)}
                />
                <input
                  className="input"
                  placeholder="菜品描述（可选）"
                  value={newDishDesc}
                  onChange={(e) => setNewDishDesc(e.target.value)}
                />
                <div className="flex gap-2">
                  <button
                    className="btn-ghost flex-1 py-1.5"
                    onClick={() => setShowNewDish(false)}
                  >
                    取消
                  </button>
                  <button
                    className="btn-primary flex-1 py-1.5"
                    onClick={handleAddDish}
                  >
                    添加
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {dishes.length === 0 ? (
                <p className="text-center py-8 text-gray-400 text-sm">
                  暂无菜品
                </p>
              ) : (
                dishes.map((dish) => {
                  const cost = calcDishCost(dish, dishIngredients, ingredients);
                  const isActive = dish.id === selectedDishId;
                  return (
                    <div
                      key={dish.id}
                      className={`p-3 rounded-xl cursor-pointer transition-all ${
                        isActive
                          ? "bg-brand-500 text-white shadow-hover"
                          : "bg-gray-50 hover:bg-cream-100 text-gray-700"
                      }`}
                      onClick={() => setSelectedDish(dish.id)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold truncate">{dish.name}</p>
                          {dish.description && (
                            <p
                              className={`text-xs mt-0.5 truncate ${
                                isActive ? "text-brand-100" : "text-gray-500"
                              }`}
                            >
                              {dish.description}
                            </p>
                          )}
                          <p
                            className={`text-xs mt-1 ${
                              isActive ? "text-brand-100" : "text-gray-400"
                            }`}
                          >
                            {
                              dishIngredients.filter(
                                (di) => di.dishId === dish.id
                              ).length
                            }{" "}
                            种食材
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
            {!selectedDish ? (
              <div className="h-full flex flex-col items-center justify-center py-20 text-gray-400">
                <ChefHat size={48} className="mb-3 opacity-40" />
                <p>请从左侧选择或创建一道菜品</p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex items-start justify-between">
                  <div>
                    {editingDishId === selectedDish.id ? (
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
                            onClick={() => setEditingDishId(null)}
                          >
                            取消
                          </button>
                          <button className="btn-primary" onClick={saveEditDish}>
                            保存
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <h3 className="font-serif text-2xl font-bold text-gray-800">
                          {selectedDish.name}
                        </h3>
                        {selectedDish.description && (
                          <p className="text-gray-500 mt-1">
                            {selectedDish.description}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {editingDishId !== selectedDish.id && (
                      <>
                        <button className="btn-ghost" onClick={startEditDish}>
                          <Pencil size={14} /> 编辑
                        </button>
                        <button
                          className="btn-danger"
                          onClick={() => {
                            if (confirm("确定删除此菜品？")) {
                              removeDish(selectedDish.id);
                            }
                          }}
                        >
                          <Trash2 size={14} /> 删除
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 p-4 bg-gradient-to-r from-brand-50 to-accent-500/10 rounded-2xl">
                  <div>
                    <p className="text-sm text-gray-600">单份成本</p>
                    <p className="text-3xl font-bold text-brand-600 font-serif mt-1">
                      {formatCurrency(dishCost?.totalCost ?? 0)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">食材种类</p>
                    <p className="text-3xl font-bold text-gray-800 font-serif mt-1">
                      {dishCost?.ingredients.length ?? 0}{" "}
                      <span className="text-lg font-normal text-gray-500">
                        种
                      </span>
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-gray-800 mb-3">
                    配方明细
                  </h4>

                  <div className="flex gap-2 mb-4 p-3 bg-cream-50 rounded-xl flex-wrap">
                    <select
                      className="input flex-1 min-w-[220px]"
                      value={selectedIngredientId}
                      onChange={(e) => setSelectedIngredientId(e.target.value)}
                    >
                      <option value="">选择食材...</option>
                      {ingredients.map((ing) => {
                        const effPrice = calcEffectiveUnitPrice(ing);
                        const cat: UnitCategory = ing.unitCategory ?? getUnitCategory(ing.purchaseUnit);
                        const catBadge =
                          cat === "weight" ? "重" :
                          cat === "volume" ? "体" : "个";
                        return (
                          <option key={ing.id} value={ing.id}>
                            {ing.name}
                            [{catBadge}]
                            ({buildPurchaseSpecText(ing.purchaseQty, ing.purchaseUnit)}
                            · 损后 {formatCurrency(effPrice)}/
                            {ing.useUnit})
                          </option>
                        );
                      })}
                    </select>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        step="0.1"
                        className="input w-28"
                        placeholder="用量"
                        value={newQuantity || ""}
                        onChange={(e) =>
                          setNewQuantity(parseFloat(e.target.value) || 0)
                        }
                      />
                      <span className="text-sm text-gray-500">
                        {selectedIngredient?.useUnit || ""}
                      </span>
                    </div>
                    {selectedIngredient && newQuantity > 0 && (
                      <div className="text-xs text-gray-500 flex items-center gap-3 bg-white rounded-lg px-3 py-1.5 shadow-sm">
                        <div>
                          单价：
                          <span className="text-gray-700 font-semibold">
                            {formatCurrency(calcEffectiveUnitPrice(selectedIngredient))}
                            /{selectedIngredient.useUnit}
                          </span>
                        </div>
                        <div className="w-px h-4 bg-gray-200" />
                        <div>
                          本次用量成本：
                          <span className="text-brand-600 font-bold text-sm">
                            {formatCurrency(
                              calcEffectiveUnitPrice(selectedIngredient) * newQuantity
                            )}
                          </span>
                        </div>
                      </div>
                    )}
                    <button
                      className="btn-primary whitespace-nowrap"
                      onClick={handleAddIngredient}
                      disabled={!selectedIngredientId || newQuantity <= 0}
                    >
                      <PlusCircle size={16} /> 添加
                    </button>
                  </div>

                  <div className="border border-gray-100 rounded-xl overflow-hidden">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-cream-100 text-gray-700">
                          <th className="text-left px-3 py-2.5 font-semibold">
                            食材
                          </th>
                          <th className="text-right px-3 py-2.5 font-semibold">
                            采购规格
                          </th>
                          <th className="text-right px-3 py-2.5 font-semibold">
                            用量
                          </th>
                          <th className="text-right px-3 py-2.5 font-semibold">
                            损后单价
                          </th>
                          <th className="text-right px-3 py-2.5 font-semibold">
                            占比
                          </th>
                          <th className="text-right px-3 py-2.5 font-semibold">
                            小计成本
                          </th>
                          <th
                            className="text-center px-3 py-2.5 font-semibold w-12"
                          >
                            ✕
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {!dishCost || dishCost.ingredients.length === 0 ? (
                          <tr>
                            <td
                              colSpan={7}
                              className="text-center py-8 text-gray-400"
                            >
                              还未添加食材，请在上方选择食材并输入用量
                            </td>
                          </tr>
                        ) : (
                          dishCost.ingredients.map((ingDetail) => {
                            const di = dishIngredients.find(
                              (d) =>
                                d.dishId === selectedDishId &&
                                d.ingredientId === ingDetail.ingredientId
                            );
                            const totalCost = dishCost.totalCost || 1;
                            const ratio = ingDetail.cost / totalCost;
                            return (
                              <tr
                                key={ingDetail.ingredientId}
                                className="border-t border-gray-100 hover:bg-cream-50/60"
                              >
                                <td className="px-3 py-2.5 font-medium text-gray-800">
                                  {ingDetail.ingredientName}
                                </td>
                                <td className="px-3 py-2.5 text-right text-xs text-gray-500">
                                  {ingDetail.purchaseSpecText}
                                  <div>
                                    {formatNumber(ingDetail.useUnitPrice, 4)}
                                    元/{ingDetail.useUnit}
                                  </div>
                                </td>
                                <td className="px-3 py-2.5 text-right">
                                  <input
                                    type="number"
                                    step="0.1"
                                    className="w-20 px-2 py-1 border border-gray-200 rounded-md text-right focus:outline-none focus:ring-1 focus:ring-brand-300 text-sm"
                                    value={ingDetail.quantity}
                                    onChange={(e) => {
                                      if (di) {
                                        updateDishIngredient(
                                          di.id,
                                          parseFloat(e.target.value) || 0
                                        );
                                      }
                                    }}
                                  />
                                  <span className="text-xs text-gray-500 ml-1">
                                    {ingDetail.useUnit}
                                  </span>
                                </td>
                                <td className="px-3 py-2.5 text-right text-gray-600 text-xs">
                                  {formatCurrency(ingDetail.effectiveUnitPrice)}
                                  <div className="text-gray-400">
                                    {formatNumber(ingDetail.effectiveUnitPrice, 4)}
                                  </div>
                                </td>
                                <td className="px-3 py-2.5 text-right">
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
                                <td className="px-3 py-2.5 text-right font-semibold text-brand-600">
                                  {formatCurrency(ingDetail.cost)}
                                </td>
                                <td className="px-3 py-2.5 text-center">
                                  <button
                                    className="p-1 text-gray-400 hover:text-red-500"
                                    onClick={() => {
                                      if (di) removeDishIngredient(di.id);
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
