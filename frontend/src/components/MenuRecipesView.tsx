import React, { useState } from 'react';
import {
  Plus, Utensils,
  ChevronDown, ChevronUp, Trash2, AlertTriangle, Edit2
} from 'lucide-react';
import { useStore, store } from '../services/store';
import { MenuItem, RecipeIngredient } from '../types';

export const MenuRecipesView: React.FC = () => {
  const { menuItems, ingredients, currentUser } = useStore();
  const [expandedId, setExpandedId] = useState<string | null>(menuItems[0]?.id || null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<MenuItem['category']>('Main Course');
  const [sellingPrice, setSellingPrice] = useState(25.00);
  const [description, setDescription] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [recipeItems, setRecipeItems] = useState<RecipeIngredient[]>([
    { ingredientId: ingredients[0]?.id || '', quantity: 0.3, unit: ingredients[0]?.unit || 'kg' }
  ]);

  const isStaff = currentUser.role === 'staff';

  const openCreateModal = () => {
    setEditingItem(null);
    setName('');
    setCategory('Main Course');
    setSellingPrice(25.00);
    setDescription('');
    setIsAvailable(true);
    setRecipeItems([
      { ingredientId: ingredients[0]?.id || '', quantity: 0.3, unit: ingredients[0]?.unit || 'kg' }
    ]);
    setShowAddModal(true);
  };

  const openEditModal = (dish: MenuItem) => {
    setEditingItem(dish);
    setName(dish.name);
    setCategory(dish.category);
    setSellingPrice(dish.sellingPrice);
    setDescription(dish.description);
    setIsAvailable(dish.isAvailable !== false);
    setRecipeItems(
      dish.recipe && dish.recipe.length > 0
        ? dish.recipe.map(r => ({ ...r }))
        : [{ ingredientId: ingredients[0]?.id || '', quantity: 0.2, unit: ingredients[0]?.unit || 'kg' }]
    );
    setShowAddModal(true);
  };

  const addRecipeRow = () => {
    const firstIng = ingredients[0];
    setRecipeItems(prev => [
      ...prev,
      { ingredientId: firstIng?.id || '', quantity: 0.1, unit: firstIng?.unit || 'kg' }
    ]);
  };

  const removeRecipeRow = (index: number) => {
    setRecipeItems(prev => prev.filter((_, i) => i !== index));
  };

  const updateRecipeRow = (index: number, field: keyof RecipeIngredient, val: any) => {
    setRecipeItems(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: val };
      if (field === 'ingredientId') {
        const found = ingredients.find(i => i.id === val);
        if (found) copy[index].unit = found.unit;
      }
      return copy;
    });
  };

  const previewCost = recipeItems.reduce((acc, r) => {
    const ing = ingredients.find(i => i.id === r.ingredientId);
    return acc + (ing ? ing.unitCost * r.quantity : 0);
  }, 0);
  const previewMargin = sellingPrice - previewCost;
  const previewMarginPct = sellingPrice > 0 ? (previewMargin / sellingPrice) * 100 : 0;
  const previewFoodCostPct = sellingPrice > 0 ? (previewCost / sellingPrice) * 100 : 0;

  const handleSaveMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name,
        category,
        sellingPrice: Number(sellingPrice),
        description,
        isAvailable,
        recipe: recipeItems
      };

      if (editingItem) {
        await store.updateMenuItem(editingItem.id, payload);
      } else {
        await store.addMenuItem(payload);
      }
      setShowAddModal(false);
    } catch (err: any) {
      store.showToast(`Menu item error: ${err.message}`, 'error');
    }
  };

  const handleDeleteDish = async (dish: MenuItem) => {
    if (!confirm(`Delete "${dish.name}" from the menu database?`)) return;
    try {
      await store.deleteMenuItem(dish.id);
    } catch (err: any) {
      store.showToast(`Delete failed: ${err.message}`, 'error');
    }
  };

  return (
    <div className="space-y-6">
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-white/[0.06]">
        <div>
          <div className="text-xs font-mono text-[#D97043] tracking-widest uppercase mb-1">
            FR-04 &amp; FR-05 / Recipe Costing Engine
          </div>
          <h1 className="text-2xl font-serif font-normal text-[#FBF9F5] tracking-tight">
            Menu Engineering, Recipe Composition &amp; Margin Costing
          </h1>
          <p className="text-xs text-[#8C847A] mt-1">
            Full CRUD via <code className="text-[#D97043]">/api/v1/menu-items</code> backed by SQLite; dynamically computes portion food cost and flags &gt;35% ratios.
          </p>
        </div>

        {!isStaff && (
          <button
            onClick={openCreateModal}
            className="px-3.5 py-2 bg-[#D97043] hover:bg-[#C25E34] text-white rounded-xl text-xs font-mono font-semibold transition flex items-center gap-1.5 shadow-glass"
          >
            <Plus className="w-4 h-4" strokeWidth={2} />
            <span>Create New Dish</span>
          </button>
        )}
      </div>

      <div className="space-y-4">
        {menuItems.map(dish => {
          const isExpanded = expandedId === dish.id;
          const isHighFoodCost = (dish.foodCostPercent || 0) > 35;

          return (
            <div
              key={dish.id}
              className="glass-card rounded-2xl overflow-hidden shadow-glass border border-white/[0.07] transition-all"
            >
              <div
                onClick={() => setExpandedId(isExpanded ? null : dish.id)}
                className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-white/[0.02] transition"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span className="text-[10px] font-mono font-bold text-[#D97043] px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.08]">
                      {dish.category}
                    </span>
                    <h3 className="font-serif font-medium text-[#FBF9F5] text-base">{dish.name}</h3>
                    {isHighFoodCost && (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#C85444]/20 text-[#E0796B] border border-[#C85444]/40 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> &gt;35% Cost
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#8C847A] max-w-xl line-clamp-1">{dish.description}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
                  <div className="glass-card px-3.5 py-1.5 rounded-xl border border-white/[0.06]">
                    <span className="text-[#8C847A] block text-[10px] uppercase font-sans">Selling Price</span>
                    <span className="font-bold text-[#FBF9F5] text-sm">{dish.sellingPrice.toFixed(2)} AZN</span>
                  </div>

                  <div className="glass-card px-3.5 py-1.5 rounded-xl border border-white/[0.06]">
                    <span className="text-[#8C847A] block text-[10px] uppercase font-sans">Food Cost</span>
                    <span className="font-bold text-[#D49B45] text-sm">
                      {(dish.estimatedFoodCost || 0).toFixed(2)} AZN ({dish.foodCostPercent ?? 0}%)
                    </span>
                  </div>

                  <div className="glass-card px-3.5 py-1.5 rounded-xl border border-white/[0.06]">
                    <span className="text-[#8C847A] block text-[10px] uppercase font-sans">Gross Margin</span>
                    <span className="font-bold text-[#729B79] text-sm">
                      +{(dish.grossMargin || 0).toFixed(2)} AZN ({dish.grossMarginPercent ?? 0}%)
                    </span>
                  </div>

                  {!isStaff && (
                    <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                      <button
                        onClick={() => openEditModal(dish)}
                        className="p-2 rounded-lg text-[#8C847A] hover:text-[#D97043] hover:bg-white/[0.06] transition"
                        title="Edit menu item"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => void handleDeleteDish(dish)}
                        className="p-2 rounded-lg text-[#8C847A] hover:text-[#E0796B] hover:bg-white/[0.06] transition"
                        title="Delete menu item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <div className="text-[#8C847A] p-1">
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5 text-[#D97043]" strokeWidth={1.75} />
                    ) : (
                      <ChevronDown className="w-5 h-5" strokeWidth={1.75} />
                    )}
                  </div>
                </div>
              </div>

              {isExpanded && (
                <div className="px-5 pb-5 pt-3 border-t border-white/[0.05] bg-black/20 space-y-3">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-mono uppercase tracking-wider text-[#C5BCB1]">
                      Component Recipe Ingredients ({dish.recipe?.length || 0}):
                    </h4>
                    <span className="text-xs text-[#8C847A] font-mono">
                      Subtotal Raw Ingredient Cost: <b className="text-[#FBF9F5]">{(dish.estimatedFoodCost || 0).toFixed(2)} AZN</b>
                    </span>
                  </div>

                  <div className="overflow-x-auto glass-card rounded-xl border border-white/[0.06]">
                    <table className="w-full text-left text-xs font-mono">
                      <thead className="bg-white/[0.02] text-[#8C847A] text-[11px] uppercase tracking-wider border-b border-white/[0.06]">
                        <tr>
                          <th className="p-3 font-sans">Raw Ingredient</th>
                          <th className="p-3">Portion Quantity</th>
                          <th className="p-3">Unit Cost</th>
                          <th className="p-3 text-right font-sans">Cost Contribution</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.04] text-[#C5BCB1]">
                        {dish.recipe?.map((r, i) => {
                          const ing = ingredients.find(ing => ing.id === r.ingredientId);
                          const lineCost = ing ? ing.unitCost * r.quantity : 0;
                          return (
                            <tr key={i} className="hover:bg-white/[0.02]">
                              <td className="p-3 font-sans font-medium text-[#FBF9F5]">
                                {ing?.name || r.ingredientId}
                              </td>
                              <td className="p-3 font-mono">
                                {r.quantity} {r.unit}
                              </td>
                              <td className="p-3 text-[#8C847A] font-mono">
                                {(ing?.unitCost || 0).toFixed(2)} AZN / {ing?.unit || r.unit}
                              </td>
                              <td className="p-3 text-right font-bold text-[#D49B45] font-mono">
                                {lineCost.toFixed(3)} AZN
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
          <form onSubmit={handleSaveMenuItem} className="glass-modal rounded-2xl p-6 max-w-xl w-full space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl border border-white/[0.1]">
            <div>
              <h3 className="text-base font-serif font-medium text-[#FBF9F5] flex items-center gap-2">
                <Utensils className="w-5 h-5 text-[#D97043]" strokeWidth={1.75} />
                <span>{editingItem ? 'Edit Menu Item & Recipe' : 'Define Menu Item & Recipe Formulation'}</span>
              </h3>
              <p className="text-xs text-[#8C847A] mt-1">
                Validated server-side and persisted to SQLite (<code className="text-[#D97043]">menu_items</code> + <code className="text-[#D97043]">recipe_ingredients</code>).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono uppercase text-[#8C847A] mb-1">Dish Name</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  placeholder="e.g. Shah Pilaf with Chestnuts"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full glass-input rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#8C847A] mb-1">Category</label>
                <select
                  value={category}
                  onChange={e => setCategory(e.target.value as any)}
                  className="w-full glass-input rounded-xl px-3 py-2 text-xs bg-[#1C1A18]"
                >
                  <option value="Main Course">Main Course</option>
                  <option value="Appetizer">Appetizer</option>
                  <option value="Dessert">Dessert</option>
                  <option value="Beverage">Beverage</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-[#8C847A] mb-1">Selling Price (AZN)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                required
                value={sellingPrice}
                onChange={e => setSellingPrice(Number(e.target.value))}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs font-mono"
              />
            </div>

            <div>
              <label className="flex items-center gap-2 text-xs text-[#C5BCB1] mb-3">
                <input type="checkbox" checked={isAvailable} onChange={e => setIsAvailable(e.target.checked)} />
                Available for sale
              </label>
              <label className="block text-xs font-mono uppercase text-[#8C847A] mb-1">Culinary Description</label>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Dish culinary background, flavor notes, and preparation specifics..."
                className="w-full glass-input rounded-xl p-2.5 text-xs h-16 resize-none"
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-white/[0.06]">
              <div className="flex justify-between items-center">
                <label className="text-xs font-mono uppercase text-[#C5BCB1] font-semibold">
                  Recipe Ingredients per Portion:
                </label>
                <button
                  type="button"
                  onClick={addRecipeRow}
                  className="px-2.5 py-1 glass-card hover:bg-white/[0.08] text-[#FBF9F5] rounded-lg text-xs font-mono flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Ingredient
                </button>
              </div>

              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {recipeItems.map((row, idx) => (
                  <div key={idx} className="flex items-center gap-2 glass-card p-2 rounded-xl">
                    <select
                      value={row.ingredientId}
                      onChange={e => updateRecipeRow(idx, 'ingredientId', e.target.value)}
                      className="w-1/2 glass-input rounded-lg px-2 py-1.5 text-xs bg-[#1C1A18]"
                    >
                      {ingredients.map(ing => (
                        <option key={ing.id} value={ing.id}>
                          {ing.name} ({ing.unitCost} AZN/{ing.unit})
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      placeholder="Qty"
                      value={row.quantity}
                      onChange={e => updateRecipeRow(idx, 'quantity', Number(e.target.value))}
                      className="w-1/4 glass-input rounded-lg px-2 py-1.5 text-xs font-mono"
                    />

                    <span className="text-xs text-[#8C847A] font-mono w-12">{row.unit}</span>

                    <button
                      type="button"
                      onClick={() => removeRecipeRow(idx)}
                      className="text-[#8C847A] hover:text-[#C85444] p-1 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-card p-3.5 rounded-xl border border-white/[0.07] text-xs font-mono flex justify-between items-center">
              <div>
                <span className="text-[#8C847A] block text-[10px] font-sans">Est. Food Cost:</span>
                <span className="font-bold text-[#D49B45]">{previewCost.toFixed(2)} AZN ({previewFoodCostPct.toFixed(1)}%)</span>
              </div>
              <div className="text-right">
                <span className="text-[#8C847A] block text-[10px] font-sans">Gross Margin:</span>
                <span className="font-bold text-[#729B79]">+{previewMargin.toFixed(2)} AZN ({previewMarginPct.toFixed(1)}%)</span>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-1/3 py-2.5 glass-card hover:bg-white/[0.08] text-[#C5BCB1] rounded-xl text-xs font-mono"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="w-2/3 py-2.5 bg-[#D97043] hover:bg-[#C25E34] text-white rounded-xl text-xs font-mono font-bold uppercase tracking-wider shadow-glass"
              >
                {editingItem ? 'Save Changes' : 'Save Menu Dish & Recipe'}
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};
