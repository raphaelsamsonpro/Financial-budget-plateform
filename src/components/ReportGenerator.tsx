import { useState } from 'react';
import { FileText, Download, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type BudgetPeriod = Database['public']['Tables']['budget_periods']['Row'];
type BudgetCategory = Database['public']['Tables']['budget_categories']['Row'];
type Transaction = Database['public']['Tables']['transactions']['Row'];

interface ReportGeneratorProps {
  isOpen: boolean;
  onClose: () => void;
  activePeriod: BudgetPeriod | null;
}

export function ReportGenerator({ isOpen, onClose, activePeriod }: ReportGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [reportHtml, setReportHtml] = useState<string>('');

  if (!isOpen || !activePeriod) return null;

  const generateReport = async () => {
    setIsGenerating(true);

    const { data: categories } = await supabase
      .from('budget_categories')
      .select('*')
      .order('name');

    const { data: transactions } = await supabase
      .from('transactions')
      .select('*')
      .eq('period_id', activePeriod.id)
      .order('date', { ascending: false });

    if (!categories || !transactions) {
      setIsGenerating(false);
      return;
    }

    const categoriesWithData = categories.map((cat) => {
      const catTransactions = transactions.filter((t) => t.category_id === cat.id);
      const totalSpent = catTransactions
        .filter((t) => t.type === 'expense')
        .reduce((sum, t) => sum + Number(t.amount), 0);
      const totalRevenue = catTransactions
        .filter((t) => t.type === 'revenue')
        .reduce((sum, t) => sum + Number(t.amount), 0);
      const percentage = cat.allocated_budget > 0 ? (totalSpent / cat.allocated_budget) * 100 : 0;

      return {
        ...cat,
        totalSpent,
        totalRevenue,
        percentage,
        transactions: catTransactions,
      };
    });

    const totalBudget = categories.reduce((sum, cat) => sum + Number(cat.allocated_budget), 0);
    const totalSpent = categoriesWithData.reduce((sum, cat) => sum + cat.totalSpent, 0);
    const totalRevenue = categoriesWithData.reduce((sum, cat) => sum + cat.totalRevenue, 0);
    const remainingBudget = totalBudget - totalSpent;

    const reportData = {
      period: activePeriod,
      categories: categoriesWithData,
      summary: {
        totalBudget,
        totalSpent,
        totalRevenue,
        remainingBudget,
        spentPercentage: totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0,
      },
      transactions,
      generatedDate: new Date().toISOString(),
    };

    await supabase.from('reports').insert({
      period_id: activePeriod.id,
      title: `Rapport Budgétaire - ${activePeriod.name}`,
      report_data: reportData,
    });

    const html = generateReportHtml(reportData);
    setReportHtml(html);
    setIsGenerating(false);
  };

  const generateReportHtml = (data: any) => {
    const formatCurrency = (amount: number) =>
      new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount);

    const formatDate = (date: string) =>
      new Date(date).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' });

    return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Rapport Budgétaire - ${data.period.name}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; background: #f5f5f5; }
    .container { max-width: 1200px; margin: 0 auto; padding: 40px 20px; }
    .header { background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%); color: white; padding: 40px; border-radius: 12px; margin-bottom: 30px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
    .header h1 { font-size: 32px; margin-bottom: 10px; }
    .header p { font-size: 16px; opacity: 0.9; }
    .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; margin-bottom: 30px; }
    .summary-card { background: white; padding: 25px; border-radius: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.05); border-left: 4px solid #2563eb; }
    .summary-card h3 { font-size: 14px; color: #666; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.5px; }
    .summary-card p { font-size: 28px; font-weight: bold; color: #111; }
    .summary-card.expense p { color: #dc2626; }
    .summary-card.revenue p { color: #16a34a; }
    .summary-card.remaining p { color: #2563eb; }
    .section { background: white; padding: 30px; border-radius: 12px; margin-bottom: 30px; box-shadow: 0 2px 4px rgba(0,0,0,0.05); }
    .section h2 { font-size: 24px; margin-bottom: 20px; color: #111; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px; }
    .category { margin-bottom: 25px; padding-bottom: 25px; border-bottom: 1px solid #e5e7eb; }
    .category:last-child { border-bottom: none; }
    .category-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
    .category-name { font-size: 18px; font-weight: 600; color: #111; }
    .category-budget { font-size: 16px; color: #666; }
    .progress-bar { width: 100%; height: 24px; background: #e5e7eb; border-radius: 12px; overflow: hidden; margin: 10px 0; }
    .progress-fill { height: 100%; display: flex; align-items: center; justify-content: flex-end; padding-right: 12px; color: white; font-size: 12px; font-weight: bold; transition: width 0.3s; }
    .progress-fill.green { background: linear-gradient(90deg, #10b981, #059669); }
    .progress-fill.yellow { background: linear-gradient(90deg, #f59e0b, #d97706); }
    .progress-fill.orange { background: linear-gradient(90deg, #f97316, #ea580c); }
    .progress-fill.red { background: linear-gradient(90deg, #ef4444, #dc2626); }
    .recommendation { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; border-radius: 8px; margin: 15px 0; }
    .recommendation.success { background: #d1fae5; border-left-color: #10b981; }
    .recommendation.danger { background: #fee2e2; border-left-color: #ef4444; }
    .recommendation h4 { font-size: 14px; margin-bottom: 5px; color: #78350f; }
    .recommendation.success h4 { color: #065f46; }
    .recommendation.danger h4 { color: #7f1d1d; }
    .recommendation p { font-size: 13px; color: #78350f; }
    .recommendation.success p { color: #065f46; }
    .recommendation.danger p { color: #7f1d1d; }
    table { width: 100%; border-collapse: collapse; margin-top: 15px; }
    thead { background: #f9fafb; }
    th { padding: 12px; text-align: left; font-size: 13px; font-weight: 600; color: #374151; border-bottom: 2px solid #e5e7eb; }
    td { padding: 12px; font-size: 14px; border-bottom: 1px solid #f3f4f6; }
    tr:hover { background: #f9fafb; }
    .footer { text-align: center; padding: 30px; color: #666; font-size: 14px; }
    .badge { display: inline-block; padding: 4px 12px; border-radius: 12px; font-size: 12px; font-weight: 600; }
    .badge.expense { background: #fee2e2; color: #991b1b; }
    .badge.revenue { background: #d1fae5; color: #065f46; }
    @media print { body { background: white; } .container { padding: 20px; } }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📊 Rapport Budgétaire</h1>
      <p>${data.period.name} | ${formatDate(data.period.start_date)} - ${formatDate(data.period.end_date)}</p>
      <p style="margin-top: 15px; font-size: 14px;">Généré le ${formatDate(data.generatedDate)}</p>
    </div>

    <div class="summary">
      <div class="summary-card">
        <h3>Budget Total Alloué</h3>
        <p>${formatCurrency(data.summary.totalBudget)}</p>
      </div>
      <div class="summary-card expense">
        <h3>Dépenses Totales</h3>
        <p>${formatCurrency(data.summary.totalSpent)}</p>
        <span style="font-size: 14px; color: #666;">${data.summary.spentPercentage.toFixed(1)}% du budget</span>
      </div>
      <div class="summary-card revenue">
        <h3>Revenus Totaux</h3>
        <p>${formatCurrency(data.summary.totalRevenue)}</p>
      </div>
      <div class="summary-card remaining">
        <h3>Budget Restant</h3>
        <p>${formatCurrency(data.summary.remainingBudget)}</p>
      </div>
    </div>

    <div class="section">
      <h2>💡 Recommandations Stratégiques</h2>
      ${data.summary.spentPercentage >= 100 ? `
        <div class="recommendation danger">
          <h4>⚠️ ALERTE: Dépassement Budgétaire</h4>
          <p>Votre budget total est dépassé de ${formatCurrency(Math.abs(data.summary.remainingBudget))}.
          Action immédiate requise: réduire les dépenses non essentielles et réviser les allocations budgétaires.</p>
        </div>
      ` : data.summary.spentPercentage >= 90 ? `
        <div class="recommendation">
          <h4>⚠️ Attention: Proche de la Limite</h4>
          <p>Vous avez utilisé ${data.summary.spentPercentage.toFixed(1)}% de votre budget.
          Recommandation: surveiller de près les dépenses restantes et prioriser uniquement les dépenses essentielles.</p>
        </div>
      ` : `
        <div class="recommendation success">
          <h4>✓ Gestion Budgétaire Saine</h4>
          <p>Vous avez utilisé ${data.summary.spentPercentage.toFixed(1)}% de votre budget.
          Continuez à maintenir ce niveau de contrôle pour assurer la stabilité financière.</p>
        </div>
      `}

      ${data.categories.filter((c: any) => c.percentage >= 100).map((cat: any) => `
        <div class="recommendation danger">
          <h4>🔴 ${cat.name}: Dépassement de ${formatCurrency(cat.totalSpent - cat.allocated_budget)}</h4>
          <p>Cette catégorie nécessite une attention immédiate. Analysez les dépenses pour identifier les opportunités d'économie.</p>
        </div>
      `).join('')}

      ${data.categories.filter((c: any) => c.percentage >= 75 && c.percentage < 100).map((cat: any) => `
        <div class="recommendation">
          <h4>🟡 ${cat.name}: ${cat.percentage.toFixed(1)}% utilisé</h4>
          <p>Budget restant: ${formatCurrency(cat.allocated_budget - cat.totalSpent)}. Surveillez cette catégorie de près.</p>
        </div>
      `).join('')}

      ${data.categories.filter((c: any) => c.percentage < 50).map((cat: any) => `
        <div class="recommendation success">
          <h4>🟢 ${cat.name}: Économie Potentielle</h4>
          <p>Seulement ${cat.percentage.toFixed(1)}% utilisé. Ces fonds pourraient être réalloués vers des domaines à forte valeur ajoutée.</p>
        </div>
      `).join('')}
    </div>

    <div class="section">
      <h2>📈 Analyse par Catégorie</h2>
      ${data.categories.map((cat: any) => `
        <div class="category">
          <div class="category-header">
            <span class="category-name">${cat.name}</span>
            <span class="category-budget">${formatCurrency(cat.totalSpent)} / ${formatCurrency(cat.allocated_budget)}</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill ${
              cat.percentage >= 100 ? 'red' :
              cat.percentage >= 90 ? 'orange' :
              cat.percentage >= 75 ? 'yellow' : 'green'
            }" style="width: ${Math.min(cat.percentage, 100)}%">
              ${cat.percentage.toFixed(1)}%
            </div>
          </div>
          <p style="font-size: 13px; color: #666; margin-top: 8px;">
            Revenus: ${formatCurrency(cat.totalRevenue)} |
            Budget restant: ${formatCurrency(cat.allocated_budget - cat.totalSpent)}
          </p>
        </div>
      `).join('')}
    </div>

    <div class="section">
      <h2>📋 Historique des Transactions</h2>
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Description</th>
            <th>Catégorie</th>
            <th>Type</th>
            <th style="text-align: right;">Montant</th>
          </tr>
        </thead>
        <tbody>
          ${data.transactions.slice(0, 50).map((t: Transaction) => {
            const cat = data.categories.find((c: any) => c.id === t.category_id);
            return `
              <tr>
                <td>${formatDate(t.date)}</td>
                <td>${t.description}</td>
                <td>${cat?.name || 'N/A'}</td>
                <td><span class="badge ${t.type}">${t.type === 'expense' ? 'Dépense' : 'Revenu'}</span></td>
                <td style="text-align: right; font-weight: 600; color: ${t.type === 'expense' ? '#dc2626' : '#16a34a'}">
                  ${t.type === 'expense' ? '-' : '+'}${formatCurrency(Number(t.amount))}
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>

    <div class="footer">
      <p>© ${new Date().getFullYear()} | Rapport généré par le Système de Gestion Budgétaire</p>
      <p style="margin-top: 10px; font-size: 13px;">Ce rapport est confidentiel et destiné au Conseil d'Administration</p>
    </div>
  </div>
</body>
</html>
    `;
  };

  const downloadReport = () => {
    const blob = new Blob([reportHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rapport-budgetaire-${activePeriod.name.replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <FileText className="w-6 h-6 text-blue-600" />
            <h2 className="text-2xl font-bold text-gray-900">Générateur de Rapport</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {!reportHtml ? (
            <div className="text-center py-12">
              <FileText className="w-16 h-16 mx-auto text-gray-400 mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Générer un Rapport Budgétaire
              </h3>
              <p className="text-gray-600 mb-6">
                Créez un rapport complet avec analyse, recommandations et historique des transactions
              </p>
              <button
                onClick={generateReport}
                disabled={isGenerating}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isGenerating ? 'Génération en cours...' : 'Générer le Rapport'}
              </button>
            </div>
          ) : (
            <div>
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                <p className="text-green-800 font-medium">
                  ✓ Rapport généré avec succès!
                </p>
                <p className="text-green-700 text-sm mt-1">
                  Votre rapport est prêt à être téléchargé et partagé avec le conseil d'administration.
                </p>
              </div>
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <iframe
                  srcDoc={reportHtml}
                  className="w-full h-[500px] border-0"
                  title="Aperçu du rapport"
                />
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  onClick={downloadReport}
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center justify-center gap-2"
                >
                  <Download className="w-5 h-5" />
                  Télécharger le Rapport
                </button>
                <button
                  onClick={() => setReportHtml('')}
                  className="px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                >
                  Nouveau Rapport
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
