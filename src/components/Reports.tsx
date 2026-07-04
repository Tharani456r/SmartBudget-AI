/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import {
  PieChart,
  BarChart2,
  TrendingUp,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  FileSpreadsheet,
  FileText
} from 'lucide-react';
import { Expense, Income, ExpenseCategory } from '../types';

// Import ChartJS elements
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  Filler,
} from 'chart.js';
import { Bar, Pie, Line } from 'react-chartjs-2';

// Import Export libraries safely
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

// Register ChartJS plugins
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  Filler
);

interface ReportsProps {
  income: Income[];
  expenses: Expense[];
  formatCurrency: (amount: number) => string;
  currency: string;
}

export default function Reports({ income, expenses, formatCurrency, currency }: ReportsProps) {
  const categories: ExpenseCategory[] = [
    'Food',
    'Shopping',
    'Travel',
    'Bills',
    'Entertainment',
    'Education',
    'Health',
    'Others',
  ];

  const categoryColors: Record<string, string> = {
    Food: '#f59e0b', // amber-500
    Shopping: '#ec4899', // pink-500
    Travel: '#3b82f6', // blue-500
    Bills: '#f97316', // orange-500
    Entertainment: '#a855f7', // purple-500
    Education: '#6366f1', // indigo-500
    Health: '#10b981', // emerald-500
    Others: '#64748b', // slate-500
    Rent: '#06b6d4', // cyan-500
    Medical: '#ef4444', // red-500
    Other: '#94a3b8', // slate-400
  };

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
  };

  // --- CALCULATE VALUES ---
  const totalIncomeSum = income.reduce((sum, i) => sum + i.amount, 0);
  const totalExpenseSum = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netSavings = Math.max(0, totalIncomeSum - totalExpenseSum);
  const savingsPercent = totalIncomeSum > 0 ? Math.round((netSavings / totalIncomeSum) * 100) : 0;

  // --- PREPARE DATA BY CATEGORY ---
  const expenseByCategory = expenses.reduce((acc, e) => {
    const cat = e.category;
    acc[cat] = (acc[cat] || 0) + e.amount;
    return acc;
  }, {} as Record<string, number>);

  const categoryDataPoints = Object.entries(expenseByCategory).map(([category, amount]) => ({
    category,
    amount,
    color: categoryColors[category] || '#94a3b8',
    emoji: categoryEmojis[category] || '📁',
  })).sort((a, b) => b.amount - a.amount);

  // --- MONTHLY METRICS GROUPING ---
  // Get unique months sorted
  const allMonths = Array.from(
    new Set([
      ...income.map((i) => i.date.substring(0, 7)),
      ...expenses.map((e) => e.date.substring(0, 7)),
    ])
  ).sort();

  const formatMonthName = (yrMo: string) => {
    if (!yrMo) return 'Unknown';
    const [year, month] = yrMo.split('-');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[parseInt(month, 10) - 1]} ${year}`;
  };

  const monthlyMetrics = allMonths.map((mStr) => {
    const monthIncome = income
      .filter((i) => i.date.startsWith(mStr))
      .reduce((sum, i) => sum + i.amount, 0);
    const monthExpenses = expenses
      .filter((e) => e.date.startsWith(mStr))
      .reduce((sum, e) => sum + e.amount, 0);
    const monthSavings = Math.max(0, monthIncome - monthExpenses);
    return {
      monthStr: mStr,
      label: formatMonthName(mStr),
      income: monthIncome,
      expenses: monthExpenses,
      savings: monthSavings,
    };
  });

  // --- CHART CONFIGURATIONS ---
  
  // 1. Category-Wise Expense Pie Chart
  const pieData = {
    labels: categoryDataPoints.map(c => `${c.emoji} ${c.category}`),
    datasets: [
      {
        data: categoryDataPoints.map(c => c.amount),
        backgroundColor: categoryDataPoints.map(c => c.color),
        borderColor: '#ffffff',
        borderWidth: 2,
        hoverOffset: 6,
      }
    ]
  };

  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right' as const,
        labels: {
          boxWidth: 12,
          font: {
            size: 11,
            weight: 'bold' as const,
          },
          color: '#334155'
        }
      },
      tooltip: {
        callbacks: {
          label: function (context: any) {
            const label = context.label || '';
            const value = context.parsed || 0;
            const percentage = totalExpenseSum > 0 ? Math.round((value / totalExpenseSum) * 100) : 0;
            return ` ${label}: ${formatCurrency(value)} (${percentage}%)`;
          }
        }
      }
    }
  };

  // 2. Monthly Income vs Expense Bar Chart
  const barData = {
    labels: monthlyMetrics.map(m => m.label),
    datasets: [
      {
        label: 'Inflow (Income)',
        data: monthlyMetrics.map(m => m.income),
        backgroundColor: '#4f46e5', // indigo-600
        borderRadius: 6,
      },
      {
        label: 'Outflow (Expenses)',
        data: monthlyMetrics.map(m => m.expenses),
        backgroundColor: '#ef4444', // red-500
        borderRadius: 6,
      }
    ]
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
        labels: {
          boxWidth: 12,
          font: {
            size: 11,
            weight: 'bold' as const,
          }
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: function (value: any) {
            return formatCurrency(value);
          }
        }
      }
    }
  };

  // 3. Savings Trend Line Chart
  const lineData = {
    labels: monthlyMetrics.map(m => m.label),
    datasets: [
      {
        fill: true,
        label: 'Monthly Savings Rate',
        data: monthlyMetrics.map(m => m.savings),
        borderColor: '#10b981', // emerald-500
        backgroundColor: 'rgba(16, 185, 129, 0.12)',
        tension: 0.35,
        pointBackgroundColor: '#10b981',
        pointRadius: 5,
        pointHoverRadius: 7,
      }
    ]
  };

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
        labels: {
          boxWidth: 12,
          font: {
            size: 11,
            weight: 'bold' as const,
          }
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: function (value: any) {
            return formatCurrency(value);
          }
        }
      }
    }
  };

  // --- EXPORTS LOGIC ---
  const handleExportExcel = () => {
    // Generate Income Sheet
    const incomeData = income.map(i => ({
      ID: i.id,
      Type: 'Income',
      Category: i.category,
      Amount: i.amount,
      Date: i.date,
      Description: i.description || ''
    }));

    // Generate Expense Sheet
    const expenseData = expenses.map(e => ({
      ID: e.id,
      Type: 'Expense',
      Category: e.category,
      Amount: e.amount,
      Date: e.date,
      Description: e.description || ''
    }));

    // Monthly Metrics Sheet
    const monthlySummary = monthlyMetrics.map(m => ({
      'Period': m.label,
      'Total Income': m.income,
      'Total Expenses': m.expenses,
      'Saved Amount': m.savings,
      'Savings Ratio': m.income > 0 ? `${Math.round((m.savings / m.income) * 100)}%` : '0%'
    }));

    const wb = XLSX.utils.book_new();
    
    const wsSummary = XLSX.utils.json_to_sheet(monthlySummary);
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Financial Summary');

    const wsIncome = XLSX.utils.json_to_sheet(incomeData);
    XLSX.utils.book_append_sheet(wb, wsIncome, 'Incomes List');

    const wsExpense = XLSX.utils.json_to_sheet(expenseData);
    XLSX.utils.book_append_sheet(wb, wsExpense, 'Expenses List');

    XLSX.writeFile(wb, `SmartBudget_Report_${new Date().toISOString().substring(0, 10)}.xlsx`);
  };

  const handleExportPDF = () => {
    const doc = new jsPDF();
    
    // Header title
    doc.setFontSize(22);
    doc.setTextColor(30, 41, 59);
    doc.text('SmartBudget AI - Financial Audit Report', 14, 20);
    
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`Generated on: ${new Date().toLocaleString()} | Currency: ${currency}`, 14, 26);
    
    doc.setDrawColor(226, 232, 240);
    doc.line(14, 30, 196, 30);

    // Summary Section
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text('Executive Financial Metrics Summary', 14, 38);

    doc.setFontSize(11);
    doc.text(`All-Time Total Inflow:  ${formatCurrency(totalIncomeSum)}`, 14, 46);
    doc.text(`All-Time Total Outflow: ${formatCurrency(totalExpenseSum)}`, 14, 52);
    doc.text(`Net Accumulated Savings: ${formatCurrency(netSavings)} (Rate: ${savingsPercent}%)`, 14, 58);

    // Historic Periodic Summary Table
    doc.setFontSize(13);
    doc.text('Historic Monthly Summary Table', 14, 70);

    const periodRows = monthlyMetrics.map(m => [
      m.label,
      formatCurrency(m.income),
      formatCurrency(m.expenses),
      formatCurrency(m.savings),
      m.income > 0 ? `${Math.round((m.savings / m.income) * 100)}%` : '0%'
    ]);

    autoTable(doc, {
      startY: 75,
      head: [['Period', 'Total Income', 'Total Expenses', 'Saved Amount', 'Savings Ratio']],
      body: periodRows,
      theme: 'striped',
      headStyles: { fillColor: [79, 70, 229] }, // indigo-600
    });

    // Recent Transaction Records list
    doc.setFontSize(13);
    doc.text('All Financial Transaction Logs', 14, (doc as any).lastAutoTable.finalY + 12);

    const mergedTransactions = [
      ...income.map((i) => ({ ...i, type: 'Income' })),
      ...expenses.map((e) => ({ ...e, type: 'Expense' })),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const transactionRows = mergedTransactions.map(t => [
      t.date,
      t.type,
      t.category,
      t.description || '-',
      formatCurrency(t.amount)
    ]);

    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 18,
      head: [['Date', 'Type', 'Category', 'Description', 'Amount']],
      body: transactionRows,
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42] }, // slate-900
    });

    doc.save(`SmartBudget_Financial_Report_${new Date().toISOString().substring(0, 10)}.pdf`);
  };

  return (
    <div className="space-y-6" id="reports-panel">
      {/* 1. TOP SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 block uppercase tracking-wider">All-Time Income</span>
            <span className="text-xl font-black font-mono text-slate-900">
              {formatCurrency(totalIncomeSum)}
            </span>
          </div>
          <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shrink-0">
            <ArrowUpRight className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 block uppercase tracking-wider">All-Time Expenses</span>
            <span className="text-xl font-black font-mono text-slate-900">
              {formatCurrency(totalExpenseSum)}
            </span>
          </div>
          <div className="w-10 h-10 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center shrink-0">
            <ArrowDownRight className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-indigo-900 rounded-2xl p-5 shadow-md shadow-indigo-950/10 flex items-center justify-between text-white border-0">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-indigo-200 block uppercase tracking-wider">Net Savings Margin</span>
            <span className="text-xl font-black font-mono">
              {formatCurrency(netSavings)}
            </span>
          </div>
          <div className="w-10 h-10 bg-indigo-800 text-indigo-200 rounded-xl flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 2. EXPORTS PANEL */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h4 className="text-xs font-bold text-slate-800 tracking-tight flex items-center gap-1.5 font-display uppercase">
            <Download className="w-3.5 h-3.5 text-indigo-600" />
            Download Financial Audit Exports
          </h4>
          <p className="text-[10px] text-slate-400 mt-0.5">
            Export all logs, budget configurations, and balance histories instantly.
          </p>
        </div>
        <div className="flex gap-2.5 w-full sm:w-auto">
          <button
            onClick={handleExportExcel}
            className="flex-1 sm:flex-none px-4 py-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
            id="export-excel-btn"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Excel Audit
          </button>
          <button
            onClick={handleExportPDF}
            className="flex-1 sm:flex-none px-4 py-2 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
            id="export-pdf-btn"
          >
            <FileText className="w-4 h-4" />
            PDF Report
          </button>
        </div>
      </div>

      {/* 3. CHARTS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Category-Wise Expense Distribution Pie Chart */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2 mb-1 font-display">
              <PieChart className="w-4 h-4 text-indigo-600" />
              Category-Wise Spending
            </h4>
            <p className="text-[11px] text-slate-400">
              Categorized expense ratio breakdown for active allocations.
            </p>
          </div>
          <div className="relative h-64 mt-4 flex items-center justify-center">
            {totalExpenseSum === 0 ? (
              <p className="text-xs text-slate-400 italic">No spending records logged.</p>
            ) : (
              <Pie data={pieData} options={pieOptions} />
            )}
          </div>
        </div>

        {/* Income vs Expenses Bar Chart */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2 mb-1 font-display">
              <BarChart2 className="w-4 h-4 text-indigo-600" />
              Monthly Comparison (Income vs Expense)
            </h4>
            <p className="text-[11px] text-slate-400">
              Cash inflows compared side-by-side with cash outflows.
            </p>
          </div>
          <div className="h-64 mt-4">
            {monthlyMetrics.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No historical comparisons logged.</p>
            ) : (
              <Bar data={barData} options={barOptions} />
            )}
          </div>
        </div>

        {/* Savings Trend Line Chart */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col lg:col-span-2 justify-between">
          <div>
            <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2 mb-1 font-display">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              Savings Momentum Chart
            </h4>
            <p className="text-[11px] text-slate-400">
              Line visual representing your monthly savings rate trajectory.
            </p>
          </div>
          <div className="h-64 mt-4">
            {monthlyMetrics.length === 0 ? (
              <p className="text-xs text-slate-400 italic">Add incomes and expenses to see savings trend lines.</p>
            ) : (
              <Line data={lineData} options={lineOptions} />
            )}
          </div>
        </div>

      </div>

      {/* 4. HISTORIC SUMMARY TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2 mb-4 font-display">
          <TrendingUp className="w-4 h-4 text-indigo-600" />
          Historic Monthly Savings Table
        </h4>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs" id="savings-report-table">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400">
                <th className="py-2.5 font-semibold">Period</th>
                <th className="py-2.5 font-semibold">Total Income</th>
                <th className="py-2.5 font-semibold">Total Expenses</th>
                <th className="py-2.5 font-semibold">Saved Amount</th>
                <th className="py-2.5 font-semibold">Savings Ratio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/50">
              {monthlyMetrics.map((m) => {
                const ratio = m.income > 0 ? Math.round((m.savings / m.income) * 100) : 0;
                let badgeClass = 'bg-emerald-50 text-emerald-700 border border-emerald-100';
                if (ratio < 10) badgeClass = 'bg-rose-50 text-rose-700 border border-rose-100';
                else if (ratio < 25) badgeClass = 'bg-indigo-50 text-indigo-700 border border-indigo-100';

                return (
                  <tr key={m.monthStr} className="text-slate-700 hover:bg-slate-50/50">
                    <td className="py-3 font-semibold">{m.label}</td>
                    <td className="py-3 font-mono font-medium">{formatCurrency(m.income)}</td>
                    <td className="py-3 font-mono font-medium text-slate-500">{formatCurrency(m.expenses)}</td>
                    <td className="py-3 font-mono font-bold text-slate-800">{formatCurrency(m.savings)}</td>
                    <td className="py-3">
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] font-mono ${badgeClass}`}>
                        {ratio}%
                      </span>
                    </td>
                  </tr>
                );
              })}
              {monthlyMetrics.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400 italic">
                    No historic cycles detected yet. Log incomes and expenses to evaluate monthly balances.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
