/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export type IncomeCategory = 'Salary' | 'Business' | 'Other';

export interface Income {
  id: string;
  userId: string;
  amount: number;
  category: IncomeCategory;
  description: string;
  date: string; // YYYY-MM-DD
}

export type ExpenseCategory =
  | 'Food'
  | 'Shopping'
  | 'Travel'
  | 'Bills'
  | 'Entertainment'
  | 'Education'
  | 'Health'
  | 'Others'
  | 'Rent'
  | 'Medical'
  | 'Other';

export interface Expense {
  id: string;
  userId: string;
  amount: number;
  category: ExpenseCategory;
  description: string;
  date: string; // YYYY-MM-DD
}

export interface Budget {
  id: string;
  userId: string;
  category: ExpenseCategory;
  limitAmount: number;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  category: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'warning' | 'info' | 'success';
  date: string;
  read: boolean;
}

export interface SavingsReport {
  totalIncome: number;
  totalExpenses: number;
  totalSavings: number;
  savingsRate: number; // percentage
  remainingBalance: number;
  monthlyTrend: { month: string; income: number; expenses: number; savings: number }[];
}

export interface AIAnalysis {
  tips: string[];
  reductions: { category: string; currentAmount: number; recommendedAmount: number; reason: string }[];
  predictions: {
    sixMonthSavings: number;
    trendAnalysis: string;
    milestones: string[];
  };
}

export interface CurrencyOption {
  code: string;
  symbol: string;
  name: string;
  locale: string;
}

