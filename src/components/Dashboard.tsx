import { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, AlertTriangle, DollarSign, Calendar, PieChart } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type BudgetCategory = Database['public']['Tables']['budget_categories']['Row'];
type Transaction = Database['public']['Tables']['transactions']['Row'];
type BudgetAlert = Database['public']['Tables']['budget_alerts']['Row'];
type BudgetPeriod = Database['public']['Tables']['budget_periods']['Row'];

interface CategoryWithSpending extends BudgetCategory {
  totalSpent: number;
  totalRevenue: number;
  percentage: number;
}

interface DashboardProps {
  activePeriod: BudgetPeriod | null;
  onGenerateReport: () => void;
}

export function Dashboard({ activePeriod, onGenerateReport }: DashboardProps) {
  const [categories, setCategories] = useState<CategoryWithSpending[]>([]);
  const [alerts, setAlerts] = useState<BudgetAlert[]>([]);
  const [stats, setStats] = useState({
    totalBudget: 0,
    totalSpent: 0,
    totalRevenue: 0,
    remainingBudget: 0,
    spentPercentage: 0,
  });

  useEffect(() => {
    if (activePeriod) {
      loadDashboardData();
    }
  }, [activePeriod]);

  const loadDashboardData = async () => {
    if (!activePeriod) return;

    const { data: categoriesData } = await supabase
      .from('budget_categories')
      .select('*')
      .order('name');

    const { data: transactionsData } = await supabase
      .from('transactions')
      .select('*')
      .eq('period_id', activePeriod.id);

    const { data: alertsData } = await supabase
      .from('budget_alerts')
      .select('*')
      .eq('period_id', activePeriod.id)
      .eq('is_read', false)
      .order('created_at', { ascending: false });

    if (categoriesData && transactionsData) {
      const categoriesWithSpending = categoriesData.map((cat) => {
        const categoryTransactions = transactionsData.filter((t) => t.category_id === cat.id);
        const totalSpent = categoryTransactions
          .filter((t) => t.type === 'expense')
          .reduce((sum, t) => sum + Number(t.amount), 0);
        const totalRevenue = categoryTransactions
          .filter((t) => t.type === 'revenue')
          .reduce((sum, t) => sum + Number(t.amount), 0);
        const percentage = cat.allocated_budget > 0 ? (totalSpent / cat.allocated_budget) * 100 : 0;

        return {
          ...cat,
          totalSpent,
          totalRevenue,
          percentage,
        };
      });

      setCategories(categoriesWithSpending);

      const totalBudget = categoriesData.reduce((sum, cat) => sum + Number(cat.allocated_budget), 0);
      const totalSpent = categoriesWithSpending.reduce((sum, cat) => sum + cat.totalSpent, 0);
      const totalRevenue = categoriesWithSpending.reduce((sum, cat) => sum + cat.totalRevenue, 0);
      const remainingBudget = totalBudget - totalSpent;
      const spentPercentage = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

      setStats({
        totalBudget,
        totalSpent,
        totalRevenue,
        remainingBudget,
        spentPercentage,
      });

      checkBudgetAlerts(categoriesWithSpending, activePeriod.id);
    }

    if (alertsData) {
      setAlerts(alertsData);
    }
  };

  const checkBudgetAlerts = async (cats: CategoryWithSpending[], periodId: string) => {
    for (const cat of cats) {
      if (cat.percentage >= 90 && cat.percentage < 100) {
        await supabase.from('budget_alerts').insert({
          category_id: cat.id,
          period_id: periodId,
          alert_type: 'warning',
          message: `La catégorie "${cat.name}" a atteint ${cat.percentage.toFixed(1)}% de son budget alloué`,
          threshold_percentage: cat.percentage,
        });
      } else if (cat.percentage >= 100) {
        await supabase.from('budget_alerts').insert({
          category_id: cat.id,
          period_id: periodId,
          alert_type: 'danger',
          message: `DÉPASSEMENT: La catégorie "${cat.name}" a dépassé son budget de ${(cat.totalSpent - cat.allocated_budget).toFixed(2)}€`,
          threshold_percentage: cat.percentage,
        });
      }
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
    }).format(amount);
  };

  const getAlertColor = (type: string) => {
    switch (type) {
      case 'danger':
        return 'bg-red-50 border-red-200 text-red-800';
      case 'warning':
        return 'bg-amber-50 border-amber-200 text-amber-800';
      case 'success':
        return 'bg-green-50 border-green-200 text-green-800';
      default:
        return 'bg-blue-50 border-blue-200 text-blue-800';
    }
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 100) return 'bg-red-500';
    if (percentage >= 90) return 'bg-amber-500';
    if (percentage >= 75) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  if (!activePeriod) {
    return (
      <div className="text-center py-12">
        <Calendar className="w-16 h-16 mx-auto text-gray-400 mb-4" />
        <p className="text-gray-600">Aucune période budgétaire active</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Budget Total</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">
                {formatCurrency(stats.totalBudget)}
              </p>
            </div>
            <div className="p-3 bg-blue-50 rounded-lg">
              <DollarSign className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Dépenses</p>
              <p className="text-2xl font-bold text-red-600 mt-2">
                {formatCurrency(stats.totalSpent)}
              </p>
              <p className="text-xs text-gray-500 mt-1">{stats.spentPercentage.toFixed(1)}% du budget</p>
            </div>
            <div className="p-3 bg-red-50 rounded-lg">
              <TrendingDown className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Revenus</p>
              <p className="text-2xl font-bold text-green-600 mt-2">
                {formatCurrency(stats.totalRevenue)}
              </p>
            </div>
            <div className="p-3 bg-green-50 rounded-lg">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Budget Restant</p>
              <p className={`text-2xl font-bold mt-2 ${stats.remainingBudget >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(stats.remainingBudget)}
              </p>
            </div>
            <div className={`p-3 rounded-lg ${stats.remainingBudget >= 0 ? 'bg-green-50' : 'bg-red-50'}`}>
              <PieChart className={`w-6 h-6 ${stats.remainingBudget >= 0 ? 'text-green-600' : 'text-red-600'}`} />
            </div>
          </div>
        </div>
      </div>

      {alerts.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              Alertes Budgétaires
            </h3>
          </div>
          <div className="space-y-3">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-4 rounded-lg border ${getAlertColor(alert.alert_type)}`}
              >
                <p className="text-sm font-medium">{alert.message}</p>
                {alert.threshold_percentage && (
                  <p className="text-xs mt-1 opacity-75">
                    Utilisation: {alert.threshold_percentage.toFixed(1)}%
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">Suivi par Catégorie</h3>
          <button
            onClick={onGenerateReport}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
          >
            Générer Rapport
          </button>
        </div>
        <div className="space-y-4">
          {categories.map((category) => (
            <div key={category.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: category.color }}
                  />
                  <span className="font-medium text-gray-900">{category.name}</span>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-gray-900">
                    {formatCurrency(category.totalSpent)} / {formatCurrency(category.allocated_budget)}
                  </p>
                  <p className="text-xs text-gray-500">{category.percentage.toFixed(1)}%</p>
                </div>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${getProgressColor(category.percentage)}`}
                  style={{ width: `${Math.min(category.percentage, 100)}%` }}
                />
              </div>
              {category.percentage >= 90 && (
                <p className="text-xs text-amber-600 font-medium">
                  {category.percentage >= 100
                    ? `⚠️ Dépassement de ${formatCurrency(category.totalSpent - category.allocated_budget)}`
                    : '⚠️ Proche de la limite budgétaire'}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
