/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, AlertTriangle, CheckCircle, Info, Edit3, Save, X } from 'lucide-react';
import { ExpenseCategory, Budget, Expense } from '../types';

interface BudgetRecommendationProps {
  budgets: Budget[];
  expenses: Expense[];
  totalIncome: number;
  onUpdateBudget: (category: ExpenseCategory, amount: number) => Promise<void>;
  formatCurrency: (amount: number) => string;
  currency: string;
}

export default function BudgetRecommendation({
  budgets,
  expenses,
  totalIncome,
  onUpdateBudget,
  formatCurrency,
  currency,
}: BudgetRecommendationProps) {
  const [editingCategory, setEditingCategory] = useState<ExpenseCategory | null>(null);
  const [editValue, setEditValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const getCurrencySymbol = (code: string) => {
    const symbols: Record<string, string> = {
      INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥', CNY: '¥', AED: 'د.إ', SGD: 'S$', CAD: 'C$', AUD: 'A$'
    };
    return symbols[code] || '₹';
  };
  const activeSymbol = getCurrencySymbol(currency);

  const categories: ExpenseCategory[] = [
    'Food',
    'Rent',
    'Travel',
    'Shopping',
    'Bills',
    'Education',
    'Medical',
    'Other',
  ];

  // Group current expenses by category
  const expenseByCategory = categories.reduce((acc, cat) => {
    acc[cat] = expenses
      .filter((e) => e.category === cat)
      .reduce((sum, e) => sum + e.amount, 0);
    return acc;
  }, {} as Record<ExpenseCategory, number>);

  const totalExpenses = Object.values(expenseByCategory).reduce((sum, val) => sum + val, 0);

  // Standard budget recommendations based on total income (suggested percentage of income)
  // 50/30/20 split adapted to our 8 categories:
  // Needs: Rent (25%), Bills (10%), Medical (5%) = 40%
  // Discretionary/Wants: Food (12%), Shopping (8%), Travel (5%), Other (5%) = 30%
  // Growth/Future: Education (10%), Savings (20%) = 30%
  const getSuggestedBudget = (category: ExpenseCategory, income: number): number => {
    const baseIncome = income > 0 ? income : 3000; // default benchmark if income is 0
    switch (category) {
      case 'Rent':
        return Math.round(baseIncome * 0.25);
      case 'Bills':
        return Math.round(baseIncome * 0.10);
      case 'Food':
        return Math.round(baseIncome * 0.12);
      case 'Shopping':
        return Math.round(baseIncome * 0.08);
      case 'Travel':
        return Math.round(baseIncome * 0.05);
      case 'Medical':
        return Math.round(baseIncome * 0.05);
      case 'Education':
        return Math.round(baseIncome * 0.10);
      case 'Other':
        return Math.round(baseIncome * 0.05);
      default:
        return 100;
    }
  };

  const handleEditClick = (category: ExpenseCategory, currentLimit: number) => {
    setEditingCategory(category);
    setEditValue(currentLimit.toString());
    setError('');
  };

  const handleSaveBudget = async (category: ExpenseCategory) => {
    const parsed = parseFloat(editValue);
    if (isNaN(parsed) || parsed < 0) {
      setError('Please enter a valid non-negative amount.');
      return;
    }

    setSubmitting(true);
    try {
      await onUpdateBudget(category, parsed);
      setEditingCategory(null);
    } catch (err: any) {
      setError(err.message || 'Failed to update budget limit.');
    } finally {
      setSubmitting(false);
    }
  };

  // Warnings & Overruns
  const currentOverspentCount = budgets.filter((b) => {
    const spent = expenseByCategory[b.category] || 0;
    return spent > b.limitAmount;
  }).length;

  const potentialMonthlySavings = totalIncome > totalExpenses ? totalIncome - totalExpenses : 0;
  const recommendedSavingsRate = totalIncome > 0 ? Math.round(totalIncome * 0.2) : 600;

  return (
    <div className="space-y-6" id="budget-recommendation-panel">
      {/* Overview alerts banner */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {totalExpenses > totalIncome && totalIncome > 0 ? (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex gap-3 text-rose-800 animate-pulse" id="income-exceeded-warning">
            <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
            <div>
              <h4 className="text-sm font-bold font-display">Deficit Alert: Expenses Exceed Income</h4>
              <p className="text-xs text-rose-600 mt-1 leading-relaxed">
                Your current expenses ({formatCurrency(totalExpenses)}) exceed your total income ({formatCurrency(totalIncome)}) by {formatCurrency(totalExpenses - totalIncome)}. Reduce non-essential shopping or dining immediately!
              </p>
            </div>
          </div>
        ) : (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex gap-3 text-emerald-800" id="income-safe-indicator">
            <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
            <div>
              <h4 className="text-sm font-bold font-display">Surplus Balance: Safe Zone</h4>
              <p className="text-xs text-emerald-600 mt-1 leading-relaxed">
                Excellent! Your expenses are below your income. You are saving {formatCurrency(potentialMonthlySavings)} this month, a savings rate of {totalIncome > 0 ? Math.round((potentialMonthlySavings / totalIncome) * 100) : 0}%.
              </p>
            </div>
          </div>
        )}

        <div className="p-4 bg-indigo-900 text-white rounded-2xl flex gap-3 shadow-md shadow-indigo-950/15" id="budget-summary-indicator">
          <Sparkles className="w-5 h-5 text-indigo-300 shrink-0" />
          <div>
            <h4 className="text-sm font-bold font-display">Recommended Savings Target</h4>
            <p className="text-xs text-indigo-200 mt-1 leading-relaxed">
              Based on the 50/30/20 financial rule, you should aim to save at least 20% ({formatCurrency(recommendedSavingsRate)}/mo) of your income. Your current actual savings are {formatCurrency(potentialMonthlySavings)}.
            </p>
          </div>
        </div>
      </div>

      {/* Main Budget Matrix Table/Grid */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 mb-6">
          <div>
            <h3 className="text-lg font-bold font-display text-slate-900">
              Budget Category Limits & Recommendation Matrix
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Customize your monthly targets below. Recommendations are dynamically calibrated based on your current income ({formatCurrency(totalIncome)}).
            </p>
          </div>
          {currentOverspentCount > 0 && (
            <div className="self-start sm:self-center px-3 py-1 bg-amber-50 text-amber-700 font-semibold text-[11px] rounded-full border border-amber-200 flex items-center gap-1 animate-pulse">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              {currentOverspentCount} Overrun{currentOverspentCount > 1 ? 's' : ''} Active
            </div>
          )}
        </div>

        {error && (
          <div className="p-3 text-xs bg-rose-50 text-rose-600 rounded-lg mb-4 border border-rose-100" id="budget-error">
            {error}
          </div>
        )}

        <div className="space-y-4">
          {categories.map((cat) => {
            const budget = budgets.find((b) => b.category === cat);
            const currentLimit = budget ? budget.limitAmount : 0;
            const spent = expenseByCategory[cat] || 0;
            const suggested = getSuggestedBudget(cat, totalIncome);
            const percentage = currentLimit > 0 ? Math.min((spent / currentLimit) * 100, 100) : 0;
            const isEditing = editingCategory === cat;

            // Health color class
            let progressColorClass = 'bg-indigo-600';
            let textColorClass = 'text-indigo-600 bg-indigo-50';
            if (spent > currentLimit && currentLimit > 0) {
              progressColorClass = 'bg-rose-500';
              textColorClass = 'text-rose-600 bg-rose-50 border border-rose-100';
            } else if (percentage >= 75) {
              progressColorClass = 'bg-amber-500';
              textColorClass = 'text-amber-600 bg-amber-50 border border-amber-100';
            } else if (currentLimit > 0) {
              textColorClass = 'text-indigo-600 bg-indigo-50 border border-indigo-100/50';
            }

            return (
              <div
                key={cat}
                className="p-4 bg-slate-50 rounded-xl border border-slate-200 transition-all hover:bg-slate-100/50"
                id={`budget-row-${cat.toLowerCase()}`}
              >
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                  {/* Category info */}
                  <div className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-900" />
                    <div>
                      <h4 className="text-sm font-bold text-slate-800">{cat}</h4>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[11px] font-medium text-slate-400">
                          Suggested Limit: <span className="font-semibold text-slate-600 font-mono">{formatCurrency(suggested)}</span>
                        </span>
                        <span className="text-[10px] text-slate-300">|</span>
                        <span className="text-[11px] font-medium text-slate-400">
                          Spent: <span className="font-semibold text-slate-600 font-mono">{formatCurrency(spent)}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Budget adjustments & values */}
                  <div className="flex items-center gap-4 shrink-0 self-end sm:self-center">
                    <AnimatePresence mode="wait">
                      {isEditing ? (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          className="flex items-center gap-1.5"
                        >
                          <span className="text-xs font-mono text-slate-400">{activeSymbol}</span>
                          <input
                            type="number"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            className="w-20 px-2 py-1 text-xs font-semibold bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 font-mono"
                            id={`input-edit-budget-${cat.toLowerCase()}`}
                            disabled={submitting}
                            autoFocus
                          />
                          <button
                            onClick={() => handleSaveBudget(cat)}
                            disabled={submitting}
                            className="p-1 text-indigo-600 hover:bg-indigo-50 rounded-lg cursor-pointer transition-all"
                            id={`btn-save-budget-${cat.toLowerCase()}`}
                            title="Save Limit"
                          >
                            <Save className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setEditingCategory(null)}
                            disabled={submitting}
                            className="p-1 text-slate-400 hover:bg-slate-100 rounded-lg cursor-pointer transition-all"
                            id={`btn-cancel-budget-${cat.toLowerCase()}`}
                            title="Cancel"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </motion.div>
                      ) : (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="flex items-center gap-3"
                        >
                          <div className="text-right">
                            <span className="text-xs font-semibold text-slate-400 block">Current Budget</span>
                            <span className="text-sm font-bold text-slate-800 font-mono">
                              {formatCurrency(currentLimit)}
                            </span>
                          </div>
                          <button
                            onClick={() => handleEditClick(cat, currentLimit)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg cursor-pointer transition-all"
                            id={`btn-edit-budget-${cat.toLowerCase()}`}
                            title="Set Target Budget"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {currentLimit > 0 && (
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md font-mono ${textColorClass}`}>
                        {Math.round((spent / currentLimit) * 100)}%
                      </span>
                    )}
                  </div>
                </div>

                {/* Progress bar */}
                {currentLimit > 0 && (
                  <div className="mt-3.5">
                    <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${percentage}%` }}
                        transition={{ duration: 0.4 }}
                        className={`h-full rounded-full ${progressColorClass}`}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
