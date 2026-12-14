import React, { useState } from 'react';
import {
  Plus, Truck, AlertTriangle, CheckCircle2,
  Edit2, Trash2, Search, Building2, Phone, Mail
} from 'lucide-react';
import { useStore, store } from '../services/store';
import { Ingredient } from '../types';

export const InventoryView: React.FC = () => {
  const { ingredients, suppliers, deliveries, currentUser } = useStore();
  const [activeTab, setActiveTab] = useState<'ingredients' | 'deliveries' | 'suppliers'>('ingredients');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const [showAddIngredientModal, setShowAddIngredientModal] = useState(false);
  const [editingIngredient, setEditingIngredient] = useState<Ingredient | null>(null);
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [showAddSupplierModal, setShowAddSupplierModal] = useState(false);

  const [ingForm, setIngForm] = useState({
    name: '',
    category: 'Produce' as Ingredient['category'],
    quantity: 10,
    unit: 'kg' as Ingredient['unit'],
    unitCost: 3.50,
    reorderThreshold: 5.0,
    supplierId: suppliers[0]?.id || ''
  });

  const [deliveryForm, setDeliveryForm] = useState({
    supplierId: suppliers[0]?.id || '',
    ingredientId: ingredients[0]?.id || '',
    quantity: 15,
    unitCost: 0,
    invoiceNumber: ''
  });

  const [supForm, setSupForm] = useState({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    category: 'General',
    leadTimeDays: 2
  });

  const isStaff = currentUser.role === 'staff';
  const categories = ['All', 'Meat', 'Dairy', 'Produce', 'Grains', 'Spices', 'Bakery', 'Pantry'];

  const filteredIngredients = ingredients.filter(item => {
    if (!item.active) return false;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  const handleSaveIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingIngredient) {
        await store.updateIngredient(editingIngredient.id, ingForm);
      } else {
        await store.addIngredient(ingForm);
      }
      setShowAddIngredientModal(false);
    } catch (err: any) {
      store.showToast(`Ingredient save failed: ${err.message}`, 'error');
    }
  };

  const handleRecordDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await store.recordStockDelivery({
        supplierId: deliveryForm.supplierId || suppliers[0]?.id || '',
        ingredientId: deliveryForm.ingredientId || ingredients[0]?.id || '',
        quantity: Number(deliveryForm.quantity),
        unitCost: deliveryForm.unitCost ? Number(deliveryForm.unitCost) : undefined,
        invoiceNumber: deliveryForm.invoiceNumber
      });
      setShowDeliveryModal(false);
    } catch (err: any) {
      store.showToast(`Error recording delivery: ${err.message}`, 'error');
    }
  };

  const handleSaveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await store.addSupplier(supForm);
      setShowAddSupplierModal(false);
      setSupForm({ name: '', contactPerson: '', phone: '', email: '', category: 'General', leadTimeDays: 2 });
    } catch (err: any) {
      store.showToast(`Error adding supplier: ${err.message}`, 'error');
    }
  };

  return (
    <div className="space-y-6">
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-ink/[0.06]">
        <div>
          <h1 className="text-xl font-semibold text-ink tracking-tight">
            Stock and suppliers
          </h1>
          <p className="text-xs text-ink-3 mt-1">
            Track stock against reorder levels and record supplier deliveries.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {!isStaff && (
            <button
              onClick={() => {
                setDeliveryForm({
                  supplierId: suppliers[0]?.id || '',
                  ingredientId: ingredients[0]?.id || '',
                  quantity: 15,
                  unitCost: 0,
                  invoiceNumber: ''
                });
                setShowDeliveryModal(true);
              }}
              className="px-3.5 py-2 glass-card-interactive text-xs font-mono text-ink rounded-xl flex items-center gap-2"
            >
              <Truck className="w-4 h-4 text-accent-text" strokeWidth={1.75} />
              <span>Record Delivery</span>
            </button>
          )}

          {!isStaff && (
            <button
              onClick={() => {
                setEditingIngredient(null);
                setIngForm({
                  name: '',
                  category: 'Produce',
                  quantity: 10,
                  unit: 'kg',
                  unitCost: 3.50,
                  reorderThreshold: 5.0,
                  supplierId: suppliers[0]?.id || ''
                });
                setShowAddIngredientModal(true);
              }}
              className="px-3.5 py-2 bg-accent hover:bg-accent-strong text-white rounded-xl text-xs font-mono font-semibold transition flex items-center gap-1.5 shadow-glass"
            >
              <Plus className="w-4 h-4" strokeWidth={2} />
              <span>Add Ingredient</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex border-b border-ink/[0.06] gap-2 pb-2 text-xs font-mono">
        <button
          onClick={() => setActiveTab('ingredients')}
          className={`px-3.5 py-2 rounded-xl transition ${
            activeTab === 'ingredients'
              ? 'bg-accent/15 text-ink border border-accent/35 font-bold'
              : 'text-ink-3 hover:text-ink-2 hover:bg-ink/[0.03]'
          }`}
        >
          Ingredients ({filteredIngredients.length})
        </button>
        <button
          onClick={() => setActiveTab('deliveries')}
          className={`px-3.5 py-2 rounded-xl transition ${
            activeTab === 'deliveries'
              ? 'bg-accent/15 text-ink border border-accent/35 font-bold'
              : 'text-ink-3 hover:text-ink-2 hover:bg-ink/[0.03]'
          }`}
        >
          Deliveries ({deliveries.length})
        </button>
        <button
          onClick={() => setActiveTab('suppliers')}
          className={`px-3.5 py-2 rounded-xl transition ${
            activeTab === 'suppliers'
              ? 'bg-accent/15 text-ink border border-accent/35 font-bold'
              : 'text-ink-3 hover:text-ink-2 hover:bg-ink/[0.03]'
          }`}
        >
          Suppliers ({suppliers.length})
        </button>
      </div>

      {activeTab === 'ingredients' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1">
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono whitespace-nowrap transition ${
                    selectedCategory === cat
                      ? 'bg-ink/[0.12] text-ink border border-ink/[0.2]'
                      : 'text-ink-3 hover:text-ink-2 bg-ink/[0.02] border border-ink/[0.05]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-ink-3 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Filter ingredients..."
                className="w-full glass-input rounded-xl pl-9 pr-3 py-1.5 text-xs placeholder:text-ink-4"
              />
            </div>
          </div>

          <div className="glass-card rounded-2xl overflow-hidden shadow-glass border border-ink/[0.07]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-ink/[0.02] text-ink-3 font-mono border-b border-ink/[0.06]">
                  <tr>
                    <th className="p-4">Ingredient</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Current Stock</th>
                    <th className="p-4">Reorder level</th>
                    {!isStaff && <th className="p-4">Unit Cost</th>}
                    <th className="p-4">Supplier</th>
                    <th className="p-4">Status</th>
                    {!isStaff && <th className="p-4 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/[0.04] text-ink-2">
                  {filteredIngredients.map(item => {
                    const isLowStock = item.quantity <= item.reorderThreshold;
                    return (
                      <tr
                        key={item.id}
                        className={`transition ${isLowStock ? 'bg-danger/[0.06]' : 'hover:bg-ink/[0.02]'}`}
                      >
                        <td className="p-4 font-serif font-medium text-sm text-ink">
                          {item.name}
                        </td>
                        <td className="p-4">
                          <span className="px-2 py-0.5 rounded bg-ink/[0.04] text-ink-2 font-mono text-[11px] border border-ink/[0.06]">
                            {item.category}
                          </span>
                        </td>
                        <td className="p-4 font-mono font-bold">
                          <span className={isLowStock ? 'text-danger-text' : 'text-ink'}>
                            {item.quantity.toFixed(2)} {item.unit}
                          </span>
                        </td>
                        <td className="p-4 font-mono text-ink-3">
                          {item.reorderThreshold} {item.unit}
                        </td>
                        {!isStaff && (
                          <td className="p-4 font-mono text-warn-text">
                            {item.unitCost.toFixed(2)} AZN / {item.unit}
                          </td>
                        )}
                        <td className="p-4 text-ink-3">
                          {item.supplierName || 'Direct Vendor'}
                        </td>
                        <td className="p-4">
                          {isLowStock ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-danger/20 text-danger-text border border-danger/40">
                              <AlertTriangle className="w-3.5 h-3.5" /> Low stock
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium bg-success/15 text-success-text border border-success/30">
                              <CheckCircle2 className="w-3.5 h-3.5" /> In stock
                            </span>
                          )}
                        </td>
                        {!isStaff && (
                          <td className="p-4 text-right space-x-2">
                            <button
                              onClick={() => {
                                setEditingIngredient(item);
                                setIngForm({
                                  name: item.name,
                                  category: item.category,
                                  quantity: item.quantity,
                                  unit: item.unit,
                                  unitCost: item.unitCost,
                                  reorderThreshold: item.reorderThreshold,
                                  supplierId: item.supplierId
                                });
                                setShowAddIngredientModal(true);
                              }}
                              className="p-1 rounded-lg text-ink-3 hover:text-accent-text hover:bg-ink/[0.05] transition"
                              title="Edit ingredient"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={async () => {
                                if (confirm(`Deactivate ${item.name}?`)) {
                                  try {
                                    await store.deactivateIngredient(item.id);
                                  } catch (err: any) {
                                    store.showToast(`Deactivate failed: ${err.message}`, 'error');
                                  }
                                }
                              }}
                              className="p-1 rounded-lg text-ink-3 hover:text-danger-text hover:bg-ink/[0.05] transition"
                              title="Deactivate ingredient"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'deliveries' && (
        <div className="glass-card rounded-2xl overflow-hidden shadow-glass border border-ink/[0.07]">
          <table className="w-full text-left text-xs">
            <thead className="bg-ink/[0.02] text-ink-3 font-mono border-b border-ink/[0.06]">
              <tr>
                <th className="p-4">Invoice #</th>
                <th className="p-4">Delivery Date</th>
                <th className="p-4">Vendor</th>
                <th className="p-4">Ingredient</th>
                <th className="p-4">Quantity received</th>
                {!isStaff && <th className="p-4">Unit Cost</th>}
                {!isStaff && <th className="p-4 text-right">Total Invoice</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/[0.04] text-ink-2 font-mono">
              {deliveries.map(del => (
                <tr key={del.id} className="hover:bg-ink/[0.02] transition">
                  <td className="p-4 font-bold text-ink">{del.invoiceNumber}</td>
                  <td className="p-4 text-ink-3 font-sans">{new Date(del.date).toLocaleDateString()}</td>
                  <td className="p-4 font-sans text-ink">{del.supplierName}</td>
                  <td className="p-4 font-sans font-medium text-success-text">{del.ingredientName}</td>
                  <td className="p-4 font-bold text-ink">+{del.quantity} {del.unit}</td>
                  {!isStaff && <td className="p-4 text-ink-3">{del.unitCost.toFixed(2)} AZN</td>}
                  {!isStaff && <td className="p-4 text-right font-bold text-accent-text">{del.totalCost.toFixed(2)} AZN</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'suppliers' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            {!isStaff && (
              <button
                onClick={() => setShowAddSupplierModal(true)}
                className="px-3.5 py-2 bg-accent hover:bg-accent-strong text-white rounded-xl text-xs font-mono font-semibold transition flex items-center gap-1.5 shadow-glass"
              >
                <Plus className="w-4 h-4" />
                <span>Add supplier</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {suppliers.map(sup => (
              <div key={sup.id} className="glass-card p-5 rounded-2xl space-y-3.5">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-serif text-base font-medium text-ink">{sup.name}</h3>
                    <p className="text-xs font-mono text-accent-text mt-0.5">{sup.category}</p>
                  </div>
                  <span className="text-[11px] font-mono text-ink-3 bg-ink/[0.04] px-2.5 py-1 rounded-lg border border-ink/[0.06]">
                    Lead Time: {sup.leadTimeDays} days
                  </span>
                </div>
                <div className="pt-3 border-t border-ink/[0.05] text-xs text-ink-3 space-y-1.5 font-mono">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5 text-ink-4" />
                    <span>Contact: <b className="text-ink-2 font-sans">{sup.contactPerson}</b></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-ink-4" />
                    <span className="text-ink-2">{sup.phone}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-ink-4" />
                    <span className="text-ink-2">{sup.email}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showAddIngredientModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={handleSaveIngredient} className="glass-modal rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <h3 className="text-base font-serif font-medium text-ink">
              {editingIngredient ? 'Edit Ingredient Registry' : 'Add ingredient'}
            </h3>

            <div>
              <label className="block text-xs font-mono text-ink-3 mb-1">Ingredient</label>
              <input
                type="text"
                required
                value={ingForm.name}
                onChange={e => setIngForm({ ...ingForm, name: e.target.value })}
                placeholder="e.g. Absheron Saffron, Prime Ribeye Beef"
                className="w-full glass-input rounded-xl px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono text-ink-3 mb-1">Category</label>
                <select
                  value={ingForm.category}
                  onChange={e => setIngForm({ ...ingForm, category: e.target.value as any })}
                  className="w-full glass-input rounded-xl px-3 py-2 text-xs bg-surface-2"
                >
                  {categories.filter(c => c !== 'All').map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono text-ink-3 mb-1">Unit</label>
                <select
                  value={ingForm.unit}
                  onChange={e => setIngForm({ ...ingForm, unit: e.target.value as any })}
                  className="w-full glass-input rounded-xl px-3 py-2 text-xs font-mono bg-surface-2"
                >
                  <option value="kg">kg (Kilograms)</option>
                  <option value="g">g (Grams)</option>
                  <option value="L">L (Liters)</option>
                  <option value="ml">ml (Milliliters)</option>
                  <option value="pcs">pcs (Pieces)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono text-ink-3 mb-1">Current Stock</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={ingForm.quantity}
                  onChange={e => setIngForm({ ...ingForm, quantity: Number(e.target.value) })}
                  className="w-full glass-input rounded-xl px-3 py-2 text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-ink-3 mb-1">Unit Cost (AZN)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={ingForm.unitCost}
                  onChange={e => setIngForm({ ...ingForm, unitCost: Number(e.target.value) })}
                  className="w-full glass-input rounded-xl px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono text-ink-3 mb-1">
                Reorder level
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={ingForm.reorderThreshold}
                onChange={e => setIngForm({ ...ingForm, reorderThreshold: Number(e.target.value) })}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-ink-3 mb-1">Supplier</label>
              <select
                value={ingForm.supplierId}
                onChange={e => setIngForm({ ...ingForm, supplierId: e.target.value })}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs bg-surface-2"
              >
                {suppliers.map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.category})</option>
                ))}
              </select>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddIngredientModal(false)}
                className="w-1/3 py-2.5 glass-card hover:bg-ink/[0.08] text-ink-2 rounded-xl text-xs font-mono"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="w-2/3 py-2.5 bg-accent hover:bg-accent-strong text-white rounded-xl text-xs font-mono font-bold shadow-glass"
              >
                Save ingredient
              </button>
            </div>
          </form>
        </div>
      )}

      {showDeliveryModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={handleRecordDelivery} className="glass-modal rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div>
              <h3 className="text-base font-serif font-medium text-ink flex items-center gap-2">
                <Truck className="w-5 h-5 text-accent-text" strokeWidth={1.75} />
                <span>Record delivery</span>
              </h3>
              <p className="text-xs text-ink-3 mt-1">
                Adds the delivery to stock and updates the average unit cost.
              </p>
            </div>

            <div>
              <label className="block text-xs font-mono text-ink-3 mb-1">Supplier</label>
              <select
                value={deliveryForm.supplierId}
                onChange={e => setDeliveryForm({ ...deliveryForm, supplierId: e.target.value })}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs bg-surface-2"
              >
                {suppliers.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono text-ink-3 mb-1">Ingredient</label>
              <select
                value={deliveryForm.ingredientId}
                onChange={e => setDeliveryForm({ ...deliveryForm, ingredientId: e.target.value })}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs bg-surface-2"
              >
                {ingredients.filter(i => i.active).map(i => (
                  <option key={i.id} value={i.id}>
                    {i.name} (Current Stock: {i.quantity} {i.unit})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono text-ink-3 mb-1">Quantity delivered</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={deliveryForm.quantity}
                  onChange={e => setDeliveryForm({ ...deliveryForm, quantity: Number(e.target.value) })}
                  className="w-full glass-input rounded-xl px-3 py-2 text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-ink-3 mb-1">Invoice Number</label>
                <input
                  type="text"
                  placeholder="e.g. INV-2026-99"
                  value={deliveryForm.invoiceNumber}
                  onChange={e => setDeliveryForm({ ...deliveryForm, invoiceNumber: e.target.value })}
                  className="w-full glass-input rounded-xl px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDeliveryModal(false)}
                className="w-1/3 py-2.5 glass-card hover:bg-ink/[0.08] text-ink-2 rounded-xl text-xs font-mono"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="w-2/3 py-2.5 bg-accent hover:bg-accent-strong text-white rounded-xl text-xs font-mono font-bold shadow-glass"
              >
                Save delivery
              </button>
            </div>
          </form>
        </div>
      )}

      {showAddSupplierModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={handleSaveSupplier} className="glass-modal rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <h3 className="text-base font-serif font-medium text-ink">Add supplier</h3>

            <div>
              <label className="block text-xs font-mono text-ink-3 mb-1">Company name</label>
              <input
                type="text"
                required
                value={supForm.name}
                onChange={e => setSupForm({ ...supForm, name: e.target.value })}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-ink-3 mb-1">Contact person</label>
              <input
                type="text"
                value={supForm.contactPerson}
                onChange={e => setSupForm({ ...supForm, contactPerson: e.target.value })}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono text-ink-3 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={supForm.phone}
                  onChange={e => setSupForm({ ...supForm, phone: e.target.value })}
                  className="w-full glass-input rounded-xl px-3 py-2 text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-ink-3 mb-1">Lead Time (Days)</label>
                <input
                  type="number"
                  min="0"
                  value={supForm.leadTimeDays}
                  onChange={e => setSupForm({ ...supForm, leadTimeDays: Number(e.target.value) })}
                  className="w-full glass-input rounded-xl px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddSupplierModal(false)}
                className="w-1/3 py-2.5 glass-card hover:bg-ink/[0.08] text-ink-2 rounded-xl text-xs font-mono"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="w-2/3 py-2.5 bg-accent hover:bg-accent-strong text-white rounded-xl text-xs font-mono font-bold shadow-glass"
              >
                Save supplier
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};
