/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Plus, X, DollarSign, Calendar, FileText, Check } from 'lucide-react';
import { IncomeCategory, ExpenseCategory } from '../types';

interface TransactionFormProps {
  onAddTransaction: (type: 'income' | 'expense', data: {
    amount: number;
    category: string;
    description: string;
    date: string;
  }) => Promise<void>;
  onEditTransaction?: (type: 'income' | 'expense', id: string, data: {
    amount: number;
    category: string;
    description: string;
    date: string;
  }) => Promise<void>;
  editingTransaction?: {
    id: string;
    type: 'income' | 'expense';
    amount: number;
    category: string;
    description: string;
    date: string;
  } | null;
  onClose?: () => void;
  currency?: string;
}

export default function TransactionForm({
  onAddTransaction,
  onEditTransaction,
  editingTransaction,
  onClose,
  currency = 'INR'
}: TransactionFormProps) {
  const isEditing = !!editingTransaction;
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  // Synchronize editing state when editingTransaction changes
  useEffect(() => {
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmount(editingTransaction.amount.toString());
      setCategory(editingTransaction.category);
      setDescription(editingTransaction.description || '');
      setDate(editingTransaction.date);
    } else {
      setType('expense');
      setAmount('');
      setCategory('');
      setDescription('');
      setDate(new Date().toISOString().split('T')[0]);
    }
  }, [editingTransaction]);

  const getCurrencySymbol = (code: string) => {
    const symbols: Record<string, string> = {
      INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥', CNY: '¥', AED: 'د.إ', SGD: 'S$', CAD: 'C$', AUD: 'A$'
    };
    return symbols[code] || '₹';
  };
  const activeSymbol = getCurrencySymbol(currency);

  const incomeCategories: IncomeCategory[] = ['Salary', 'Business', 'Other'];
  const expenseCategories: ExpenseCategory[] = [
    'Food',
    'Shopping',
    'Travel',
    'Bills',
    'Entertainment',
    'Education',
    'Health',
    'Others',
    'Rent',
    'Medical',
    'Other'
  ];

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsedAmount = parseFloat(amount);
    if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a valid positive amount.');
      return;
    }

    if (!category) {
      setError('Please select a category.');
      return;
    }

    if (!date) {
      setError('Please select a transaction date.');
      return;
    }

    setLoading(true);
    try {
      if (isEditing && editingTransaction && onEditTransaction) {
        await onEditTransaction(type, editingTransaction.id, {
          amount: parsedAmount,
          category,
          description: description.trim(),
          date,
        });
        setSuccess(true);
        setTimeout(() => {
          setSuccess(false);
          if (onClose) onClose();
        }, 1000);
      } else {
        await onAddTransaction(type, {
          amount: parsedAmount,
          category,
          description: description.trim(),
          date,
        });

        setSuccess(true);
        setAmount('');
        setDescription('');
        setDate(new Date().toISOString().split('T')[0]);
        setCategory('');

        setTimeout(() => {
          setSuccess(false);
          if (onClose) onClose();
        }, 1000);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to save transaction.');
    } finally {
      setLoading(false);
    }
  };

  const handleTypeChange = (newType: 'income' | 'expense') => {
    if (isEditing) return; // Prevent changing type in edit mode for schema security
    setType(newType);
    setCategory('');
    setError('');
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm relative overflow-hidden" id="transaction-form-panel">
      <div className="flex justify-between items-center mb-5">
        <h3 className="text-sm font-bold font-display text-slate-900 flex items-center gap-2">
          <Plus className="w-4 h-4 text-indigo-500" />
          {isEditing ? 'Modify Transaction Entry' : 'Record Transaction'}
        </h3>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-lg transition-all cursor-pointer"
            id="close-form-btn"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex bg-slate-100 p-1 rounded-xl mb-5 border border-slate-200/50">
        <button
          type="button"
          disabled={isEditing}
          onClick={() => handleTypeChange('expense')}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
            type === 'expense'
              ? 'bg-rose-600 text-white shadow-sm font-bold'
              : 'text-slate-600 hover:text-slate-800 disabled:opacity-50'
          }`}
          id="btn-select-expense"
        >
          Expense
        </button>
        <button
          type="button"
          disabled={isEditing}
          onClick={() => handleTypeChange('income')}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
            type === 'income'
              ? 'bg-indigo-600 text-white shadow-sm font-bold'
              : 'text-slate-600 hover:text-slate-800 disabled:opacity-50'
          }`}
          id="btn-select-income"
        >
          Income
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 text-xs bg-rose-50 border border-rose-100 text-rose-600 rounded-lg font-medium" id="form-error">
            {error}
          </div>
        )}

        {success && (
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="p-3 text-xs bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-lg font-medium flex items-center justify-center gap-1.5"
            id="form-success"
          >
            <Check className="w-4 h-4 text-emerald-500" />
            {isEditing ? 'Transaction modified successfully!' : 'Transaction added successfully!'}
          </motion.div>
        )}

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-500 block">Amount ({activeSymbol})</label>
          <div className="relative">
            <span className="absolute left-3.5 top-2.5 text-sm font-bold text-slate-400 select-none">
              {activeSymbol}
            </span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800 font-mono"
              id="input-amount"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-500 block">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800"
              id="select-category"
            >
              <option value="" disabled>Select Category</option>
              {type === 'income'
                ? incomeCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {categoryEmojis[cat] || '📁'} {cat}
                    </option>
                  ))
                : expenseCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {categoryEmojis[cat] || '📁'} {cat}
                    </option>
                  ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-500 block">Date</label>
            <div className="relative">
              <Calendar className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800"
                id="input-date"
              />
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-500 block">Description (Optional)</label>
          <div className="relative">
            <FileText className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
            <textarea
              placeholder="E.g., Weekly grocery run"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800 min-h-[70px] resize-none"
              id="input-description"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`w-full py-2.5 px-4 font-semibold text-sm rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
            type === 'expense'
              ? 'bg-rose-600 hover:bg-rose-700 text-white focus:ring-rose-500'
              : 'bg-indigo-600 hover:bg-indigo-700 text-white focus:ring-indigo-500'
          } disabled:opacity-50 shadow-sm`}
          id="btn-submit-transaction"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            isEditing
              ? `Save Changes`
              : `Add ${type === 'expense' ? 'Expense' : 'Income'}`
          )}
        </button>
      </form>
    </div>
  );
}
