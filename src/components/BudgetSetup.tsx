import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Settings, Calendar } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type BudgetCategory = Database['public']['Tables']['budget_categories']['Row'];
type BudgetPeriod = Database['public']['Tables']['budget_periods']['Row'];

interface BudgetSetupProps {
  onPeriodChange: (period: BudgetPeriod | null) => void;
}

export function BudgetSetup({ onPeriodChange }: BudgetSetupProps) {
  const [activeTab, setActiveTab] = useState<'categories' | 'periods'>('categories');
  const [categories, setCategories] = useState<BudgetCategory[]>([]);
  const [periods, setPeriods] = useState<BudgetPeriod[]>([]);
  const [activePeriod, setActivePeriod] = useState<BudgetPeriod | null>(null);
  const [editingCategory, setEditingCategory] = useState<BudgetCategory | null>(null);
  const [editingPeriod, setEditingPeriod] = useState<BudgetPeriod | null>(null);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [showPeriodForm, setShowPeriodForm] = useState(false);

  const [categoryForm, setCategoryForm] = useState({
    name: '',
    description: '',
    allocated_budget: '',
    color: '#3B82F6',
  });

  const [periodForm, setPeriodForm] = useState({
    name: '',
    start_date: '',
    end_date: '',
    total_budget: '',
    status: 'active' as 'active' | 'closed',
  });

  useEffect(() => {
    loadCategories();
    loadPeriods();
  }, []);

  const loadCategories = async () => {
    const { data } = await supabase
      .from('budget_categories')
      .select('*')
      .order('name');

    if (data) {
      setCategories(data);
    }
  };

  const loadPeriods = async () => {
    const { data } = await supabase
      .from('budget_periods')
      .select('*')
      .order('start_date', { ascending: false });

    if (data) {
      setPeriods(data);
      const active = data.find((p) => p.status === 'active');
      setActivePeriod(active || null);
      onPeriodChange(active || null);
    }
  };

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const categoryData = {
      ...categoryForm,
      allocated_budget: parseFloat(categoryForm.allocated_budget),
    };

    if (editingCategory) {
      await supabase
        .from('budget_categories')
        .update({ ...categoryData, updated_at: new Date().toISOString() })
        .eq('id', editingCategory.id);
    } else {
      await supabase.from('budget_categories').insert(categoryData);
    }

    resetCategoryForm();
    loadCategories();
  };

  const handlePeriodSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const periodData = {
      ...periodForm,
      total_budget: parseFloat(periodForm.total_budget),
    };

    if (editingPeriod) {
      await supabase.from('budget_periods').update(periodData).eq('id', editingPeriod.id);
    } else {
      await supabase.from('budget_periods').insert(periodData);
    }

    resetPeriodForm();
    loadPeriods();
  };

  const deleteCategory = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette catégorie?')) return;
    await supabase.from('budget_categories').delete().eq('id', id);
    loadCategories();
  };

  const deletePeriod = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette période?')) return;
    await supabase.from('budget_periods').delete().eq('id', id);
    loadPeriods();
  };

  const editCategory = (category: BudgetCategory) => {
    setEditingCategory(category);
    setCategoryForm({
      name: category.name,
      description: category.description,
      allocated_budget: category.allocated_budget.toString(),
      color: category.color,
    });
    setShowCategoryForm(true);
  };

  const editPeriod = (period: BudgetPeriod) => {
    setEditingPeriod(period);
    setPeriodForm({
      name: period.name,
      start_date: period.start_date,
      end_date: period.end_date,
      total_budget: period.total_budget.toString(),
      status: period.status,
    });
    setShowPeriodForm(true);
  };

  const resetCategoryForm = () => {
    setCategoryForm({
      name: '',
      description: '',
      allocated_budget: '',
      color: '#3B82F6',
    });
    setEditingCategory(null);
    setShowCategoryForm(false);
  };

  const resetPeriodForm = () => {
    setPeriodForm({
      name: '',
      start_date: '',
      end_date: '',
      total_budget: '',
      status: 'active',
    });
    setEditingPeriod(null);
    setShowPeriodForm(false);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
    }).format(amount);
  };

  const colorPresets = [
    '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899',
    '#06B6D4', '#84CC16', '#F97316', '#6366F1'
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Settings className="w-8 h-8 text-gray-700" />
        <h2 className="text-2xl font-bold text-gray-900">Configuration Budgétaire</h2>
      </div>

      <div className="flex gap-2 border-b border-gray-200">
        <button
          onClick={() => setActiveTab('categories')}
          className={`px-6 py-3 font-medium transition-colors ${
            activeTab === 'categories'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Catégories Budgétaires
        </button>
        <button
          onClick={() => setActiveTab('periods')}
          className={`px-6 py-3 font-medium transition-colors ${
            activeTab === 'periods'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Périodes Budgétaires
        </button>
      </div>

      {activeTab === 'categories' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowCategoryForm(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 font-medium"
            >
              <Plus className="w-5 h-5" />
              Nouvelle Catégorie
            </button>
          </div>

          {showCategoryForm && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                {editingCategory ? 'Modifier la Catégorie' : 'Nouvelle Catégorie'}
              </h3>
              <form onSubmit={handleCategorySubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nom de la catégorie *
                    </label>
                    <input
                      type="text"
                      value={categoryForm.name}
                      onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Ex: Formations Pré-embauche"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Budget alloué (€) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={categoryForm.allocated_budget}
                      onChange={(e) =>
                        setCategoryForm({ ...categoryForm, allocated_budget: e.target.value })
                      }
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="0.00"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={categoryForm.description}
                    onChange={(e) =>
                      setCategoryForm({ ...categoryForm, description: e.target.value })
                    }
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Description de la catégorie..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Couleur
                  </label>
                  <div className="flex gap-2">
                    {colorPresets.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setCategoryForm({ ...categoryForm, color })}
                        className={`w-10 h-10 rounded-lg transition-all ${
                          categoryForm.color === color
                            ? 'ring-2 ring-offset-2 ring-blue-500 scale-110'
                            : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                  >
                    {editingCategory ? 'Mettre à jour' : 'Créer'}
                  </button>
                  <button
                    type="button"
                    onClick={resetCategoryForm}
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((category) => (
              <div
                key={category.id}
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: category.color }}
                    />
                    <h4 className="font-semibold text-gray-900">{category.name}</h4>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => editCategory(category)}
                      className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteCategory(category.id)}
                      className="p-1 text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {category.description && (
                  <p className="text-sm text-gray-600 mb-3">{category.description}</p>
                )}
                <p className="text-lg font-bold text-gray-900">
                  {formatCurrency(category.allocated_budget)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'periods' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowPeriodForm(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 font-medium"
            >
              <Plus className="w-5 h-5" />
              Nouvelle Période
            </button>
          </div>

          {showPeriodForm && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                {editingPeriod ? 'Modifier la Période' : 'Nouvelle Période'}
              </h3>
              <form onSubmit={handlePeriodSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nom de la période *
                    </label>
                    <input
                      type="text"
                      value={periodForm.name}
                      onChange={(e) => setPeriodForm({ ...periodForm, name: e.target.value })}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Ex: Q1 2025"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Budget total (€) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={periodForm.total_budget}
                      onChange={(e) =>
                        setPeriodForm({ ...periodForm, total_budget: e.target.value })
                      }
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="0.00"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Date de début *
                    </label>
                    <input
                      type="date"
                      value={periodForm.start_date}
                      onChange={(e) =>
                        setPeriodForm({ ...periodForm, start_date: e.target.value })
                      }
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Date de fin *
                    </label>
                    <input
                      type="date"
                      value={periodForm.end_date}
                      onChange={(e) => setPeriodForm({ ...periodForm, end_date: e.target.value })}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Statut</label>
                    <select
                      value={periodForm.status}
                      onChange={(e) =>
                        setPeriodForm({
                          ...periodForm,
                          status: e.target.value as 'active' | 'closed',
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="active">Active</option>
                      <option value="closed">Clôturée</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                  >
                    {editingPeriod ? 'Mettre à jour' : 'Créer'}
                  </button>
                  <button
                    type="button"
                    onClick={resetPeriodForm}
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {periods.map((period) => (
              <div
                key={period.id}
                className={`bg-white rounded-xl shadow-sm border-2 p-5 hover:shadow-md transition-shadow ${
                  period.status === 'active' ? 'border-green-400' : 'border-gray-200'
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-gray-600" />
                    <h4 className="font-semibold text-gray-900">{period.name}</h4>
                    {period.status === 'active' && (
                      <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-semibold rounded-full">
                        Active
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => editPeriod(period)}
                      className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deletePeriod(period.id)}
                      className="p-1 text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-gray-600 mb-2">
                  {new Date(period.start_date).toLocaleDateString('fr-FR')} -{' '}
                  {new Date(period.end_date).toLocaleDateString('fr-FR')}
                </p>
                <p className="text-lg font-bold text-gray-900">
                  {formatCurrency(period.total_budget)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
