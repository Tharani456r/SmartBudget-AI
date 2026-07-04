/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Calculator, DollarSign, Calendar, Percent, Landmark, Table, ListTodo, Trophy } from 'lucide-react';

interface LoanCalculatorProps {
  formatCurrency: (amount: number) => string;
  currency: string;
}

interface ScheduleRow {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
}

export default function LoanCalculator({ formatCurrency, currency }: LoanCalculatorProps) {
  const [loanAmount, setLoanAmount] = useState('100000');
  const [interestRate, setInterestRate] = useState('8.5');
  const [tenureYears, setTenureYears] = useState('5');
  const [tenureType, setTenureType] = useState<'years' | 'months'>('years');

  // Outputs
  let emi = 0;
  let totalInterest = 0;
  let totalPayment = 0;
  let schedule: ScheduleRow[] = [];

  const principal = parseFloat(loanAmount);
  const annualRate = parseFloat(interestRate);
  const tenureValue = parseInt(tenureYears);

  if (!isNaN(principal) && principal > 0 && !isNaN(annualRate) && annualRate >= 0 && !isNaN(tenureValue) && tenureValue > 0) {
    const months = tenureType === 'years' ? tenureValue * 12 : tenureValue;
    const monthlyRate = annualRate / 12 / 100;

    if (monthlyRate === 0) {
      emi = principal / months;
      totalPayment = principal;
      totalInterest = 0;

      let tempBalance = principal;
      for (let m = 1; m <= months; m++) {
        const principalPaid = emi;
        tempBalance -= principalPaid;
        schedule.push({
          month: m,
          payment: emi,
          principal: principalPaid,
          interest: 0,
          balance: Math.max(0, tempBalance),
        });
      }
    } else {
      emi = (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1);
      totalPayment = emi * months;
      totalInterest = totalPayment - principal;

      let tempBalance = principal;
      for (let m = 1; m <= months; m++) {
        const interestPaid = tempBalance * monthlyRate;
        const principalPaid = emi - interestPaid;
        tempBalance -= principalPaid;

        schedule.push({
          month: m,
          payment: emi,
          principal: principalPaid,
          interest: interestPaid,
          balance: Math.max(0, tempBalance),
        });
      }
    }
  }

  const getCurrencySymbol = (code: string) => {
    const symbols: Record<string, string> = {
      INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥', CNY: '¥', AED: 'د.إ', SGD: 'S$', CAD: 'C$', AUD: 'A$'
    };
    return symbols[code] || '₹';
  };
  const activeSymbol = getCurrencySymbol(currency);

  return (
    <div className="space-y-6" id="loan-calculator-panel">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800 font-display flex items-center gap-1.5">
          <Calculator className="w-4 h-4 text-indigo-500" />
          Interactive Loan & EMI Simulator
        </h3>
        <p className="text-[11px] text-slate-400 mt-0.5 leading-normal">
          Evaluate monthly principal payments, cumulative interest schedules, and repayment options.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Calculator Inputs */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-1.5">
            <Landmark className="w-4 h-4 text-indigo-600" />
            Simulator Inputs
          </h4>

          <div className="space-y-3 text-xs">
            {/* Loan Principal */}
            <div className="space-y-1">
              <label className="font-semibold text-slate-500 block">Principal Amount ({activeSymbol})</label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 font-bold text-slate-400">{activeSymbol}</span>
                <input
                  type="number"
                  placeholder="0.00"
                  value={loanAmount}
                  onChange={(e) => setLoanAmount(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-bold font-mono"
                />
              </div>
            </div>

            {/* Interest Rate */}
            <div className="space-y-1">
              <label className="font-semibold text-slate-500 block">Annual Interest Rate (%)</label>
              <div className="relative">
                <Percent className="absolute right-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.0"
                  value={interestRate}
                  onChange={(e) => setInterestRate(e.target.value)}
                  className="w-full pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-bold font-mono"
                />
              </div>
            </div>

            {/* Tenure */}
            <div className="space-y-1">
              <label className="font-semibold text-slate-500 block">Repayment Tenure</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={tenureYears}
                  onChange={(e) => setTenureYears(e.target.value)}
                  className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-bold font-mono"
                  title="Tenure value"
                />
                <select
                  value={tenureType}
                  onChange={(e) => setTenureType(e.target.value as 'years' | 'months')}
                  className="p-2 bg-slate-100 border border-slate-200 rounded-lg font-bold text-slate-600"
                  title="Tenure Unit"
                >
                  <option value="years">Years</option>
                  <option value="months">Months</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Repayment Results */}
        <div className="lg:col-span-2 bg-slate-900 text-white rounded-2xl p-6 shadow-md flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider border-b border-white/10 pb-2 flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-yellow-500" />
              Repayment Analysis Output
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
              <div className="bg-slate-800/50 rounded-xl p-4 border border-white/5">
                <span className="text-[10px] text-slate-400 font-semibold block uppercase">Monthly EMI Payment</span>
                <span className="text-xl font-black font-mono text-indigo-300 mt-1 block">
                  {formatCurrency(emi)}
                </span>
              </div>
              <div className="bg-slate-800/50 rounded-xl p-4 border border-white/5">
                <span className="text-[10px] text-slate-400 font-semibold block uppercase">Cumulative Interest</span>
                <span className="text-xl font-black font-mono text-rose-400 mt-1 block">
                  {formatCurrency(totalInterest)}
                </span>
              </div>
              <div className="bg-slate-800/50 rounded-xl p-4 border border-white/5">
                <span className="text-[10px] text-slate-400 font-semibold block uppercase">Total Payable Capital</span>
                <span className="text-xl font-black font-mono text-emerald-400 mt-1 block">
                  {formatCurrency(totalPayment)}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <div>
              <span className="text-[10px] text-slate-400 font-semibold block uppercase">Principal to Interest Ratio</span>
              <div className="flex items-center gap-2 mt-1 w-full sm:w-48 bg-slate-800 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-indigo-500 h-full"
                  style={{ width: `${totalPayment > 0 ? (principal / totalPayment) * 100 : 100}%` }}
                />
                <div
                  className="bg-rose-500 h-full"
                  style={{ width: `${totalPayment > 0 ? (totalInterest / totalPayment) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div className="flex gap-4 text-[9px] font-bold text-slate-400 mt-2 sm:mt-0 uppercase tracking-wide">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-500" /> Principal: {totalPayment > 0 ? Math.round((principal / totalPayment) * 100) : 100}%
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500" /> Interest: {totalPayment > 0 ? Math.round((totalInterest / totalPayment) * 100) : 0}%
              </span>
            </div>
          </div>
        </div>

      </div>

      {/* Amortization schedule breakdown */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2 mb-4 font-display">
          <Table className="w-4 h-4 text-indigo-600" />
          Monthly Amortization Payment Schedule
        </h4>

        <div className="overflow-y-auto max-h-[300px] border border-slate-200/50 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 z-10">
              <tr className="text-slate-400">
                <th className="p-3 font-semibold">Month</th>
                <th className="p-3 font-semibold">Monthly EMI</th>
                <th className="p-3 font-semibold">Principal Component</th>
                <th className="p-3 font-semibold">Interest Component</th>
                <th className="p-3 font-semibold">Remaining Loan Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/50">
              {schedule.map((row) => (
                <tr key={row.month} className="hover:bg-slate-50/50 text-slate-700 font-medium">
                  <td className="p-3 font-bold font-mono">Month {row.month}</td>
                  <td className="p-3 font-mono">{formatCurrency(row.payment)}</td>
                  <td className="p-3 font-mono text-indigo-600">{formatCurrency(row.principal)}</td>
                  <td className="p-3 font-mono text-rose-500">{formatCurrency(row.interest)}</td>
                  <td className="p-3 font-mono font-bold text-slate-800">{formatCurrency(row.balance)}</td>
                </tr>
              ))}
              {schedule.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400 italic">
                    Configure loan principal and tenure to generate payment matrices.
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
