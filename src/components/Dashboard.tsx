/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  TrendingUp,
  TrendingDown,
  Percent,
  Wallet,
  Trash2,
  Calendar,
  Layers,
  ArrowRight,
  AlertTriangle,
  FileText,
  Search,
  Edit2,
  ChevronDown,
  X,
  Filter,
  ArrowUpDown
} from 'lucide-react';
import { Income, Expense, Budget, ExpenseCategory } from '../types';

interface DashboardProps {
  income: Income[];
  expenses: Expense[];
  budgets: Budget[];
  onDeleteTransaction: (type: 'income' | 'expense', id: string) => Promise<void>;
  onSelectEditTransaction: (transaction: { id: string; type: 'income' | 'expense'; amount: number; category: string; description: string; date: string }) => void;
  onOpenAddTransaction: () => void;
  formatCurrency: (amount: number) => string;
  currency: string;
}

type SortOption = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

export default function Dashboard({
  income,
  expenses,
  budgets,
  onDeleteTransaction,
  onSelectEditTransaction,
  onOpenAddTransaction,
  formatCurrency,
  currency,
}: DashboardProps) {
  // --- FILTERS & STATE ---
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [minAmount, setMinAmount] = useState<string>('');
  const [maxAmount, setMaxAmount] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // --- CALCULATE SUMMARY ---
  const totalIncome = income.reduce((sum, item) => sum + item.amount, 0);
  const totalExpenses = expenses.reduce((sum, item) => sum + item.amount, 0);
  const totalSavings = Math.max(0, totalIncome - totalExpenses);
  const remainingBalance = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? Math.round((totalSavings / totalIncome) * 100) : 0;

  // --- CATEGORY SPENDING (FOR DISCIPLINE RADAR) ---
  const expenseByCategory = expenses.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + e.amount;
    return acc;
  }, {} as Record<string, number>);

  // Identify potentially unnecessary expenses or budget limit breaches
  const unnecessarySpendings = Object.entries(expenseByCategory)
    .map(([cat, amount]) => {
      const budget = budgets.find((b) => b.category === cat);
      const limit = budget ? budget.limitAmount : 0;
      const isExceeded = limit > 0 && amount > limit;
      const isHighDiscretionary = (cat === 'Shopping' || cat === 'Others' || cat === 'Entertainment' || cat === 'Other') && amount > 300;

      let priority = 0;
      let reason = '';

      if (isExceeded) {
        priority = 2;
        reason = `Overspent budget limit of ${formatCurrency(limit)} by ${formatCurrency(amount - limit)}.`;
      } else if (isHighDiscretionary) {
        priority = 1;
        reason = `High spending on discretionary area without predefined budgets.`;
      }

      return {
        category: cat,
        amount,
        limit,
        reason,
        priority,
      };
    })
    .filter((x) => x.priority > 0)
    .sort((a, b) => b.priority - a.priority);

  // Emojis mapping
  const categoryEmojis: Record<string, string> = {
    Food: '🍔',
    Shopping: '🛒',
    Travel: '🚗',
    Bills: '💡',
    Entertainment: '🎬',
    Education: '📚',
    Health: '🏥',
    Others: '📦',
    Rent: '🏠',
    Medical: '💊',
    Other: '📁',
    Salary: '💼',
    Business: '🏢',
  };

  // --- MERGED TRANSACTIONS LIST ---
  const mergedTransactions = [
    ...income.map((item) => ({ ...item, type: 'income' as const })),
    ...expenses.map((item) => ({ ...item, type: 'expense' as const })),
  ];

  // Unique categories for filtering
  const allCategories = Array.from(new Set(mergedTransactions.map(t => t.category)));

  // Apply filters & searching
  let filteredTransactions = mergedTransactions.filter((t) => {
    const matchesType =
      filterType === 'all' ||
      (filterType === 'income' && t.type === 'income') ||
      (filterType === 'expense' && t.type === 'expense');

    const matchesSearch =
      t.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.description || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory =
      selectedCategory === 'all' || t.category === selectedCategory;

    const matchesMinAmt =
      minAmount === '' || t.amount >= parseFloat(minAmount);

    const matchesMaxAmt =
      maxAmount === '' || t.amount <= parseFloat(maxAmount);

    const matchesStartDate =
      startDate === '' || t.date >= startDate;

    const matchesEndDate =
      endDate === '' || t.date <= endDate;

    return (
      matchesType &&
      matchesSearch &&
      matchesCategory &&
      matchesMinAmt &&
      matchesMaxAmt &&
      matchesStartDate &&
      matchesEndDate
    );
  });

  // Apply sorting options
  filteredTransactions.sort((a, b) => {
    if (sortBy === 'date-desc') {
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    }
    if (sortBy === 'date-asc') {
      return new Date(a.date).getTime() - new Date(b.date).getTime();
    }
    if (sortBy === 'amount-desc') {
      return b.amount - a.amount;
    }
    if (sortBy === 'amount-asc') {
      return a.amount - b.amount;
    }
    return 0;
  });

  const clearAllFilters = () => {
    setSearchTerm('');
    setSelectedCategory('all');
    setMinAmount('');
    setMaxAmount('');
    setStartDate('');
    setEndDate('');
    setSortBy('date-desc');
  };

  return (
    <div className="space-y-6" id="dashboard-panel">
      {/* 1. CORE METRICS STRIP */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Income */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-slate-300 transition-all">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-500 block uppercase tracking-wide">
                Total Income
              </span>
              <span className="text-2xl font-black font-mono text-slate-900">
                {formatCurrency(totalIncome)}
              </span>
            </div>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 border-t border-slate-100 pt-3">
            <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
              Recorded: <span className="font-extrabold text-slate-700 font-mono">{income.length} items</span>
            </span>
          </div>
        </div>

        {/* Total Expenses */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-slate-300 transition-all">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-500 block uppercase tracking-wide">
                Total Expenses
              </span>
              <span className="text-2xl font-black font-mono text-slate-900">
                {formatCurrency(totalExpenses)}
              </span>
            </div>
            <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
              <TrendingDown className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 border-t border-slate-100 pt-3">
            <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
              Disbursed: <span className="font-extrabold text-slate-700 font-mono">{expenses.length} items</span>
            </span>
          </div>
        </div>

        {/* Total Savings */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-slate-300 transition-all">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-500 block uppercase tracking-wide">
                Total Savings
              </span>
              <span className="text-2xl font-black font-mono text-indigo-600">
                {formatCurrency(totalSavings)}
              </span>
            </div>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <Percent className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 border-t border-slate-100 pt-3">
            <div className="flex justify-between items-center text-[10px] mb-1.5 font-semibold text-slate-400 uppercase tracking-wider">
              <span>Savings Rate</span>
              <span className="font-bold text-indigo-600 font-mono">{savingsRate}%</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-1.5">
              <div className="bg-indigo-600 h-1.5 rounded-full" style={{ width: `${savingsRate}%` }} />
            </div>
          </div>
        </div>

        {/* Remaining Balance */}
        <div className={`p-5 rounded-2xl shadow-lg border-0 transition-all ${
          remainingBalance >= 0 
            ? 'bg-slate-900 text-white' 
            : 'bg-rose-950 text-rose-100'
        }`}>
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className={`text-xs font-medium uppercase tracking-wide ${
                remainingBalance >= 0 ? 'text-slate-400' : 'text-rose-300'
              }`}>
                Remaining Balance
              </span>
              <h3 className="text-2xl font-black font-mono">
                {formatCurrency(remainingBalance)}
              </h3>
            </div>
            <div className={`p-2 rounded-lg ${
              remainingBalance >= 0 ? 'bg-slate-800 text-slate-100' : 'bg-rose-900 text-rose-100'
            }`}>
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 border-t pt-3 border-white/10">
            <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider">
              <span>Safe to Spend</span>
              <span className={remainingBalance >= 0 ? 'text-indigo-400 font-extrabold' : 'text-rose-400 font-extrabold animate-pulse'}>
                {remainingBalance >= 0 ? 'Surplus Cashflow' : 'Deficit Critical!'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. LOWER SECTION: RADAR & LOGS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Unnecessary Expenses Radar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between self-start">
          <div>
            <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-1.5 font-display">
              <AlertTriangle className="w-4 h-4 text-amber-500 animate-pulse" />
              Discipline Radar: Waste Areas
            </h4>
            <p className="text-xs text-slate-400 leading-normal">
              Automatic scanner flagging unbudgeted outlays, high luxury waste, and limit breaches.
            </p>

            <div className="space-y-4 mt-5">
              {unnecessarySpendings.length === 0 ? (
                <div className="p-8 text-center text-slate-400">
                  <Layers className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-600">Perfect Alignment</p>
                  <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">
                    Your categories are cleanly aligned with budgets! No unneeded luxury waste detected.
                  </p>
                </div>
              ) : (
                unnecessarySpendings.map((u, idx) => (
                  <div
                    key={idx}
                    className={`p-3 border rounded-xl flex gap-3 ${
                      u.priority === 2
                        ? 'bg-rose-50/40 border-rose-100'
                        : 'bg-amber-50/30 border-amber-100'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                      u.priority === 2 ? 'bg-rose-500' : 'bg-amber-400'
                    }`} />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-800">
                          {categoryEmojis[u.category] || '📁'} {u.category}
                        </span>
                        <span className="text-[10px] font-mono font-bold text-slate-500">
                          ({formatCurrency(u.amount)})
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-1 leading-normal">
                        {u.reason}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 mt-4 text-center">
            <button
              onClick={onOpenAddTransaction}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 justify-center mx-auto cursor-pointer"
              id="dash-add-trans-btn"
            >
              Add New Transaction
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Recent Transactions List with Advanced Searching & Filtering */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-5">
              <div>
                <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-1 font-display">
                  <FileText className="w-4 h-4 text-indigo-500" />
                  Transaction Telemetry Logs
                </h4>
                <p className="text-xs text-slate-400">
                  Real-time listing of incoming revenues and outgoing bills.
                </p>
              </div>

              {/* Filtering segmented buttons */}
              <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs self-start sm:self-center border border-slate-200">
                <button
                  onClick={() => { setFilterType('all'); setSelectedCategory('all'); }}
                  className={`px-3 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                    filterType === 'all' ? 'bg-indigo-600 text-white font-bold shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  All
                </button>
                <button
                  onClick={() => { setFilterType('income'); setSelectedCategory('all'); }}
                  className={`px-3 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                    filterType === 'income' ? 'bg-emerald-600 text-white font-bold shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  In
                </button>
                <button
                  onClick={() => { setFilterType('expense'); setSelectedCategory('all'); }}
                  className={`px-3 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                    filterType === 'expense' ? 'bg-rose-600 text-white font-bold shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Out
                </button>
              </div>
            </div>

            {/* Filters panel trigger */}
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search description or category..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 font-medium"
                  id="search-transactions"
                />
              </div>

              <button
                onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                className={`px-3 py-1.5 border rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  showAdvancedFilters || selectedCategory !== 'all' || minAmount || maxAmount || startDate || endDate
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
                title="Toggle advanced filters panel"
              >
                <Filter className="w-3.5 h-3.5" />
                Filters
                <ChevronDown className={`w-3 h-3 transition-transform ${showAdvancedFilters ? 'rotate-180' : ''}`} />
              </button>
            </div>

            {/* Advanced Filters Drawer */}
            <AnimatePresence>
              {showAdvancedFilters && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden bg-slate-50 rounded-xl border border-slate-200 p-4 mb-4 space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Advanced Telemetry Filters</span>
                    <button
                      onClick={clearAllFilters}
                      className="text-[10px] text-rose-600 hover:text-rose-700 font-extrabold uppercase cursor-pointer"
                    >
                      Reset All
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {/* Category Filter */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 block uppercase">Category</label>
                      <select
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className="w-full text-xs p-1.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/10 text-slate-700"
                      >
                        <option value="all">All Categories</option>
                        {allCategories.map((cat) => (
                          <option key={cat} value={cat}>
                            {categoryEmojis[cat] || '📁'} {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Amount Range */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 block uppercase">Min Amount</label>
                      <input
                        type="number"
                        placeholder="0.00"
                        value={minAmount}
                        onChange={(e) => setMinAmount(e.target.value)}
                        className="w-full text-xs p-1.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/10 text-slate-700 font-mono"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 block uppercase">Max Amount</label>
                      <input
                        type="number"
                        placeholder="Unlimited"
                        value={maxAmount}
                        onChange={(e) => setMaxAmount(e.target.value)}
                        className="w-full text-xs p-1.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/10 text-slate-700 font-mono"
                      />
                    </div>

                    {/* Date Range */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 block uppercase">Start Date</label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full text-xs p-1.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/10 text-slate-700"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 block uppercase">End Date</label>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full text-xs p-1.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/10 text-slate-700"
                      />
                    </div>

                    {/* Sorting dropdown */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 block uppercase">Sort Order</label>
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as SortOption)}
                        className="w-full text-xs p-1.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/10 text-slate-700"
                      >
                        <option value="date-desc">Date: Newest first</option>
                        <option value="date-asc">Date: Oldest first</option>
                        <option value="amount-desc">Amount: High to Low</option>
                        <option value="amount-asc">Amount: Low to High</option>
                      </select>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* List container */}
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              <AnimatePresence>
                {filteredTransactions.map((t) => (
                  <motion.div
                    key={`${t.type}-${t.id}`}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="p-3 bg-slate-50 hover:bg-slate-100/70 rounded-xl border border-slate-200 flex items-center justify-between gap-4 group transition-all"
                    id={`transaction-item-${t.id}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Left icon indicator */}
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 font-bold text-sm ${
                        t.type === 'income' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                      }`}>
                        {categoryEmojis[t.category] || '📁'}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-800">{t.category}</span>
                          <span className="text-[9px] text-slate-400 font-medium flex items-center gap-1 font-mono">
                            <Calendar className="w-2.5 h-2.5" />
                            {t.date}
                          </span>
                        </div>
                        {t.description && (
                          <p className="text-[10px] text-slate-500 mt-0.5 truncate">{t.description}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-xs font-extrabold font-mono mr-2 ${
                        t.type === 'income' ? 'text-emerald-600' : 'text-slate-800'
                      }`}>
                        {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}
                      </span>

                      <div className="flex items-center gap-1 md:opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                        <button
                          onClick={() => onSelectEditTransaction(t)}
                          className="p-1.5 bg-white border border-slate-200 hover:bg-indigo-50 hover:border-indigo-200 text-slate-400 hover:text-indigo-600 rounded-lg cursor-pointer transition-all"
                          title="Modify Entry"
                          id={`edit-trans-btn-${t.id}`}
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => onDeleteTransaction(t.type, t.id)}
                          className="p-1.5 bg-white border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer transition-all"
                          title="Delete record"
                          id={`delete-trans-btn-${t.id}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}

                {filteredTransactions.length === 0 && (
                  <div className="text-center py-16 text-slate-400 text-xs italic bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                    <Layers className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                    No transactions match your search filter criteria.
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between">
            <span className="text-[10px] text-slate-400 font-semibold font-mono">
              Displaying {filteredTransactions.length} of {mergedTransactions.length} records
            </span>
            {filteredTransactions.length !== mergedTransactions.length && (
              <button
                onClick={clearAllFilters}
                className="text-[10px] text-indigo-600 hover:text-indigo-700 font-bold uppercase tracking-wider cursor-pointer"
              >
                Clear all active filters
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
