/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Wallet,
  LayoutDashboard,
  Percent,
  LineChart,
  Brain,
  Bell,
  LogOut,
  User as UserIcon,
  Plus,
  X,
  RefreshCw,
  Sun,
  Moon,
  Target,
  Calculator,
} from 'lucide-react';
import { User, Income, Expense, Budget, Notification, SavingsGoal } from './types';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import TransactionForm from './components/TransactionForm';
import BudgetRecommendation from './components/BudgetRecommendation';
import Reports from './components/Reports';
import AIAdvisor from './components/AIAdvisor';
import Notifications from './components/Notifications';
import SavingsGoals from './components/SavingsGoals';
import LoanCalculator from './components/LoanCalculator';

type ActiveTab = 'dashboard' | 'budgets' | 'reports' | 'ai' | 'notifications' | 'goals' | 'loans';

export const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee (INR ₹)', locale: 'en-IN' },
  { code: 'USD', symbol: '$', name: 'US Dollar (USD $)', locale: 'en-US' },
  { code: 'EUR', symbol: '€', name: 'Euro (EUR €)', locale: 'de-DE' },
  { code: 'GBP', symbol: '£', name: 'British Pound (GBP £)', locale: 'en-GB' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen (JPY ¥)', locale: 'ja-JP' },
  { code: 'CNY', symbol: '¥', name: 'Chinese Yuan (CNY ¥)', locale: 'zh-CN' },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham (AED د.إ)', locale: 'ar-AE' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar (SGD S$)', locale: 'en-SG' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar (CAD C$)', locale: 'en-CA' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar (AUD A$)', locale: 'en-AU' },
];

export default function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('budget_token'));
  const [currency, setCurrency] = useState<string>(() => localStorage.getItem('budget_currency') || 'INR');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => (localStorage.getItem('budget_theme') as 'light' | 'dark') || 'light');

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('budget_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const formatCurrency = (amount: number, currencyCode: string = currency) => {
    const currencyObj = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
    return new Intl.NumberFormat(currencyObj.locale, {
      style: 'currency',
      currency: currencyCode,
    }).format(amount);
  };

  const [user, setUser] = useState<User | null>(null);
  const [income, setIncome] = useState<Income[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<any | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loadingData, setLoadingData] = useState(false);

  // Reference to manually trigger AI Advisor refreshment on adding new items
  const aiRefreshTriggerRef = useRef<(() => void) | null>(null);

  // Load profile upon active token
  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }

    const fetchProfile = async () => {
      setLoadingProfile(true);
      try {
        const response = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (response.ok) {
          const userData = await response.json();
          setUser(userData);
          // Load app metrics once authenticated
          fetchAppData(token);
        } else {
          // Token is stale or invalid
          handleLogout();
        }
      } catch (e) {
        console.error('Error fetching profile:', e);
      } finally {
        setLoadingProfile(false);
      }
    };

    fetchProfile();
  }, [token]);

  const fetchAppData = async (authToken: string) => {
    setLoadingData(true);
    try {
      const headers = { Authorization: `Bearer ${authToken}` };

      const [incRes, expRes, budRes, notRes, goalRes] = await Promise.all([
        fetch('/api/income', { headers }),
        fetch('/api/expenses', { headers }),
        fetch('/api/budgets', { headers }),
        fetch('/api/notifications', { headers }),
        fetch('/api/goals', { headers }),
      ]);

      if (incRes.ok && expRes.ok && budRes.ok && notRes.ok && goalRes.ok) {
        const incData = await incRes.json();
        const expData = await expRes.json();
        const budData = await budRes.json();
        const notData = await notRes.json();
        const goalData = await goalRes.json();

        setIncome(incData);
        setExpenses(expData);
        setBudgets(budData);
        setNotifications(notData);
        setGoals(goalData);
      }
    } catch (e) {
      console.error('Error retrieving user metrics:', e);
    } finally {
      setLoadingData(false);
    }
  };

  const handleLoginSuccess = (authToken: string, userData: User) => {
    localStorage.setItem('budget_token', authToken);
    setToken(authToken);
    setUser(userData);
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('budget_token');
    sessionStorage.removeItem('budget_ai_analysis');
    setToken(null);
    setUser(null);
    setIncome([]);
    setExpenses([]);
    setBudgets([]);
    setNotifications([]);
    setGoals([]);
  };

  // --- ACTIONS ---
  const handleAddTransaction = async (
    type: 'income' | 'expense',
    data: { amount: number; category: string; description: string; date: string }
  ) => {
    if (!token) return;

    const endpoint = type === 'income' ? '/api/income' : '/api/expenses';
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.error || 'Failed to register entry.');
    }

    // Refresh application database telemetry
    await fetchAppData(token);

    // clear the session cache to trigger a fresh AI re-run next time they view it
    sessionStorage.removeItem('budget_ai_analysis');
    if (aiRefreshTriggerRef.current) {
      aiRefreshTriggerRef.current();
    }
  };

  const handleEditTransaction = async (
    type: 'income' | 'expense',
    id: string,
    data: { amount: number; category: string; description: string; date: string }
  ) => {
    if (!token) return;

    const endpoint = type === 'income' ? `/api/income/${id}` : `/api/expenses/${id}`;
    const response = await fetch(endpoint, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.error || 'Failed to modify entry.');
    }

    setEditingTransaction(null);
    setShowAddForm(false);
    await fetchAppData(token);

    sessionStorage.removeItem('budget_ai_analysis');
    if (aiRefreshTriggerRef.current) {
      aiRefreshTriggerRef.current();
    }
  };

  const handleDeleteTransaction = async (type: 'income' | 'expense', id: string) => {
    if (!token) return;

    const endpoint = type === 'income' ? `/api/income/${id}` : `/api/expenses/${id}`;
    const response = await fetch(endpoint, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (response.ok) {
      await fetchAppData(token);
      sessionStorage.removeItem('budget_ai_analysis');
      if (aiRefreshTriggerRef.current) {
        aiRefreshTriggerRef.current();
      }
    }
  };

  const handleUpdateBudget = async (category: string, amount: number) => {
    if (!token) return;

    const response = await fetch('/api/budgets', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ category, limitAmount: amount }),
    });

    if (!response.ok) {
      throw new Error('Failed to configure budget target.');
    }

    await fetchAppData(token);
    sessionStorage.removeItem('budget_ai_analysis');
  };

  // Savings Goals actions
  const handleAddGoal = async (data: { name: string; targetAmount: number; currentAmount: number; targetDate: string; category: string }) => {
    if (!token) return;

    const response = await fetch('/api/goals', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.error || 'Failed to add savings goal.');
    }

    await fetchAppData(token);
  };

  const handleUpdateGoal = async (id: string, data: Partial<SavingsGoal>) => {
    if (!token) return;

    const response = await fetch(`/api/goals/${id}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.error || 'Failed to modify savings goal.');
    }

    await fetchAppData(token);
  };

  const handleDeleteGoal = async (id: string) => {
    if (!token) return;

    const response = await fetch(`/api/goals/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (response.ok) {
      await fetchAppData(token);
    }
  };

  const handleMarkNotificationRead = async (id: string) => {
    if (!token) return;

    const response = await fetch(`/api/notifications/${id}/read`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (response.ok) {
      // Sync notifications locally
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    }
  };

  const handleClearNotifications = async () => {
    if (!token) return;

    const response = await fetch('/api/notifications/clear', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (response.ok) {
      setNotifications([]);
    }
  };

  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  const startTransactionEditing = (t: any) => {
    setEditingTransaction({
      id: t.id,
      type: t.type,
      amount: t.amount,
      category: t.category,
      description: t.description,
      date: t.date
    });
    setShowAddForm(true);
  };

  // Render Authentication screen if no active login
  if (!token) {
    return <Auth onLoginSuccess={handleLoginSuccess} />;
  }

  // If loading basic active user profile
  if (loadingProfile) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 font-sans">
        <div className="w-10 h-10 border-4 border-slate-200 dark:border-slate-800 border-t-indigo-600 rounded-full animate-spin mb-4" />
        <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold tracking-wide uppercase">Securing Session Terminal...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col font-sans text-slate-900 dark:text-slate-100 transition-colors" id="app-viewport">
      
      {/* GLOBAL HEADER */}
      <header className="sticky top-0 z-40 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-slate-900 dark:bg-indigo-950 text-white rounded-xl flex items-center justify-center shadow-md">
            <Wallet className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <div className="flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-2">
              <h1 className="text-lg font-black text-slate-900 dark:text-slate-100 tracking-tight font-display">
                SmartBudget AI
              </h1>
              <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-900 px-2 py-0.5 rounded-full uppercase tracking-wider self-start sm:self-auto">
                Personal Finance & Expense Tracker
              </span>
            </div>
            {user && (
              <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 text-[10px] text-slate-400 dark:text-slate-500 font-semibold mt-0.5">
                <span className="flex items-center gap-1.5">
                  <UserIcon className="w-3.5 h-3.5" />
                  Active Account: {user.name} ({user.email})
                </span>
                <span className="hidden sm:inline">|</span>
                <span className="text-indigo-600 dark:text-indigo-400 font-bold">
                  Currency: {currency} ({CURRENCIES.find(c => c.code === currency)?.symbol})
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Light/Dark Mode Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-all cursor-pointer"
            title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
            id="theme-toggle-btn"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-400" />}
          </button>

          {/* Base Currency Dropdown Selector */}
          <div className="relative">
            <select
              value={currency}
              onChange={(e) => {
                const val = e.target.value;
                setCurrency(val);
                localStorage.setItem('budget_currency', val);
              }}
              className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-slate-300 text-xs font-bold rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-700 dark:text-slate-300 cursor-pointer transition-all"
              id="currency-selector"
              title="Select Base Currency"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol})
                </option>
              ))}
            </select>
          </div>

          {/* Record Transaction button */}
          <button
            onClick={() => {
              if (showAddForm) {
                setEditingTransaction(null);
              }
              setShowAddForm(!showAddForm);
            }}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all shadow-md cursor-pointer font-display"
            id="quick-add-transaction-btn"
          >
            {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            Record Transaction
          </button>

          {/* Sync status / loader */}
          <button
            onClick={() => fetchAppData(token)}
            disabled={loadingData}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl transition-all cursor-pointer border border-slate-200 dark:border-slate-700"
            title="Force refresh database sync"
            id="force-sync-btn"
          >
            <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
          </button>

          {/* User Sign Out */}
          <button
            onClick={handleLogout}
            className="p-2 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-500 dark:text-rose-400 border border-rose-100/50 dark:border-rose-900/50 rounded-xl transition-all cursor-pointer"
            title="Sign Out"
            id="sign-out-btn"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* CORE FRAME LAYOUT */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 md:px-6 flex flex-col md:flex-row gap-6">
        
        {/* SIDE BAR NAVIGATION */}
        <aside className="w-full md:w-64 shrink-0 self-start">
          <nav className="bg-slate-900 text-slate-300 rounded-2xl border border-slate-800 p-4 space-y-1 shadow-md" id="sidebar-navigation">
            <div className="px-3 py-1.5 mb-3 border-b border-slate-800 pb-3 hidden md:block">
              <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Navigation Menu</span>
            </div>
            
            <button
              onClick={() => { setActiveTab('dashboard'); setShowAddForm(false); }}
              className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-indigo-600 text-white font-bold shadow-md'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
              id="nav-tab-dashboard"
            >
              <div className="flex items-center gap-3">
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                Dashboard Overview
              </div>
            </button>

            <button
              onClick={() => { setActiveTab('budgets'); setShowAddForm(false); }}
              className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'budgets'
                  ? 'bg-indigo-600 text-white font-bold shadow-md'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
              id="nav-tab-budgets"
            >
              <div className="flex items-center gap-3">
                <Percent className="w-4 h-4 shrink-0" />
                Budgets & Limits
              </div>
            </button>

            <button
              onClick={() => { setActiveTab('goals'); setShowAddForm(false); }}
              className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'goals'
                  ? 'bg-indigo-600 text-white font-bold shadow-md'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
              id="nav-tab-goals"
            >
              <div className="flex items-center gap-3">
                <Target className="w-4 h-4 shrink-0 text-amber-400" />
                Savings Goals
              </div>
            </button>

            <button
              onClick={() => { setActiveTab('loans'); setShowAddForm(false); }}
              className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'loans'
                  ? 'bg-indigo-600 text-white font-bold shadow-md'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
              id="nav-tab-loans"
            >
              <div className="flex items-center gap-3">
                <Calculator className="w-4 h-4 shrink-0 text-cyan-400" />
                Loan & EMI Simulator
              </div>
            </button>

            <button
              onClick={() => { setActiveTab('reports'); setShowAddForm(false); }}
              className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'reports'
                  ? 'bg-indigo-600 text-white font-bold shadow-md'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
              id="nav-tab-reports"
            >
              <div className="flex items-center gap-3">
                <LineChart className="w-4 h-4 shrink-0" />
                Reports & Analytics
              </div>
            </button>

            <button
              onClick={() => { setActiveTab('ai'); setShowAddForm(false); }}
              className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-semibold transition-all cursor-pointer border-l-4 ${
                activeTab === 'ai'
                  ? 'bg-indigo-600 text-white font-bold shadow-md border-indigo-400'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white border-transparent'
              }`}
              id="nav-tab-ai"
            >
              <div className="flex items-center gap-3">
                <Brain className="w-4 h-4 shrink-0 text-indigo-400" />
                AI Strategy Center
              </div>
            </button>

            <button
              onClick={() => { setActiveTab('notifications'); setShowAddForm(false); }}
              className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'notifications'
                  ? 'bg-indigo-600 text-white font-bold shadow-md'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
              id="nav-tab-notifications"
            >
              <div className="flex items-center gap-3">
                <Bell className="w-4 h-4 shrink-0" />
                Alerts & Feeds
              </div>
              {unreadNotificationsCount > 0 && (
                <span className={`text-[10px] font-bold font-mono px-2 py-0.5 rounded-full ${
                  activeTab === 'notifications' ? 'bg-indigo-300 text-indigo-900' : 'bg-indigo-900/50 text-indigo-300'
                }`}>
                  {unreadNotificationsCount}
                </span>
              )}
            </button>
          </nav>
        </aside>

        {/* MAIN VIEWS STAGE */}
        <main className="flex-1 min-w-0 space-y-6">
          <AnimatePresence mode="wait">
            
            {/* Sliding record input panel */}
            {showAddForm && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden mb-6"
              >
                <TransactionForm
                  onAddTransaction={handleAddTransaction}
                  onEditTransaction={handleEditTransaction}
                  editingTransaction={editingTransaction}
                  onClose={() => { setShowAddForm(false); setEditingTransaction(null); }}
                  currency={currency}
                />
              </motion.div>
            )}

            {/* TAB SCREENS */}
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'dashboard' && (
                <Dashboard
                  income={income}
                  expenses={expenses}
                  budgets={budgets}
                  onDeleteTransaction={handleDeleteTransaction}
                  onSelectEditTransaction={startTransactionEditing}
                  onOpenAddTransaction={() => { setEditingTransaction(null); setShowAddForm(true); }}
                  formatCurrency={formatCurrency}
                  currency={currency}
                />
              )}

              {activeTab === 'budgets' && (
                <BudgetRecommendation
                  budgets={budgets}
                  expenses={expenses}
                  totalIncome={income.reduce((sum, item) => sum + item.amount, 0)}
                  onUpdateBudget={handleUpdateBudget}
                  formatCurrency={formatCurrency}
                  currency={currency}
                />
              )}

              {activeTab === 'goals' && (
                <SavingsGoals
                  goals={goals}
                  onAddGoal={handleAddGoal}
                  onUpdateGoal={handleUpdateGoal}
                  onDeleteGoal={handleDeleteGoal}
                  formatCurrency={formatCurrency}
                  currency={currency}
                />
              )}

              {activeTab === 'loans' && (
                <LoanCalculator
                  formatCurrency={formatCurrency}
                  currency={currency}
                />
              )}

              {activeTab === 'reports' && (
                <Reports
                  income={income}
                  expenses={expenses}
                  formatCurrency={formatCurrency}
                  currency={currency}
                />
              )}

              {activeTab === 'ai' && (
                <AIAdvisor
                  token={token}
                  triggerRefreshRef={aiRefreshTriggerRef}
                  formatCurrency={formatCurrency}
                />
              )}

              {activeTab === 'notifications' && (
                <Notifications
                  notifications={notifications}
                  onMarkAsRead={handleMarkNotificationRead}
                  onClearAll={handleClearNotifications}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* FOOTER */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-150 dark:border-slate-800 py-4 px-6 text-center text-[11px] text-slate-400 dark:text-slate-500 font-medium">
        SmartBudget AI &bull; Personal Finance & Expense Tracker &bull; Powered by Google Gemini AI
      </footer>
    </div>
  );
}
