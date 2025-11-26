import { useState } from 'react';
import { LayoutDashboard, Receipt, Settings as SettingsIcon, FileText } from 'lucide-react';
import { Dashboard } from './components/Dashboard';
import { TransactionManager } from './components/TransactionManager';
import { BudgetSetup } from './components/BudgetSetup';
import { ReportGenerator } from './components/ReportGenerator';
import type { Database } from './lib/database.types';

type BudgetPeriod = Database['public']['Tables']['budget_periods']['Row'];

type View = 'dashboard' | 'transactions' | 'settings';

function App() {
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [activePeriod, setActivePeriod] = useState<BudgetPeriod | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handlePeriodChange = (period: BudgetPeriod | null) => {
    setActivePeriod(period);
    setRefreshTrigger((prev) => prev + 1);
  };

  const handleTransactionChange = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  const navItems = [
    { id: 'dashboard' as View, label: 'Tableau de Bord', icon: LayoutDashboard },
    { id: 'transactions' as View, label: 'Transactions', icon: Receipt },
    { id: 'settings' as View, label: 'Configuration', icon: SettingsIcon },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
                <FileText className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Budget Manager</h1>
                <p className="text-xs text-gray-600">Gestion Budgétaire Formation</p>
              </div>
            </div>

            {activePeriod && (
              <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-green-50 border border-green-200 rounded-lg">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-sm font-medium text-green-800">
                  Période active: {activePeriod.name}
                </span>
              </div>
            )}
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-6">
          <aside className="w-64 flex-shrink-0">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sticky top-24">
              <nav className="space-y-2">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentView === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setCurrentView(item.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="font-medium">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>

          <main className="flex-1 min-w-0">
            {currentView === 'dashboard' && (
              <Dashboard
                key={refreshTrigger}
                activePeriod={activePeriod}
                onGenerateReport={() => setIsReportModalOpen(true)}
              />
            )}

            {currentView === 'transactions' && (
              <TransactionManager
                activePeriod={activePeriod}
                onTransactionChange={handleTransactionChange}
              />
            )}

            {currentView === 'settings' && (
              <BudgetSetup onPeriodChange={handlePeriodChange} />
            )}
          </main>
        </div>
      </div>

      <ReportGenerator
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        activePeriod={activePeriod}
      />
    </div>
  );
}

export default App;
