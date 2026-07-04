/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Target,
  Plus,
  Trash2,
  Calendar,
  Sparkles,
  Trophy,
  Award,
  TrendingUp,
  X,
  Edit2,
  CheckCircle2
} from 'lucide-react';
import { SavingsGoal } from '../types';

interface SavingsGoalsProps {
  goals: SavingsGoal[];
  onAddGoal: (data: { name: string; targetAmount: number; currentAmount: number; targetDate: string; category: string }) => Promise<void>;
  onUpdateGoal: (id: string, data: Partial<SavingsGoal>) => Promise<void>;
  onDeleteGoal: (id: string) => Promise<void>;
  formatCurrency: (amount: number) => string;
  currency: string;
}

export default function SavingsGoals({
  goals,
  onAddGoal,
  onUpdateGoal,
  onDeleteGoal,
  formatCurrency,
  currency,
}: SavingsGoalsProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [category, setCategory] = useState('General');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  // Editing state
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [contribAmount, setContribAmount] = useState('');

  const completedGoals = goals.filter(g => g.currentAmount >= g.targetAmount);
  const totalCompletedCount = completedGoals.length;

  // Badge levels
  const badges = [
    {
      id: 'b-start',
      name: 'Starter Spark',
      desc: 'Created your first savings goal.',
      unlocked: goals.length > 0,
      icon: <Award className="w-8 h-8 text-indigo-400" />,
      colorClass: 'bg-indigo-50 border-indigo-200 text-indigo-700',
    },
    {
      id: 'b-bronze',
      name: 'Bronze Saver',
      desc: 'Completed 1 savings goal successfully.',
      unlocked: totalCompletedCount >= 1,
      icon: <Trophy className="w-8 h-8 text-amber-600" />,
      colorClass: 'bg-amber-50 border-amber-200 text-amber-800',
    },
    {
      id: 'b-silver',
      name: 'Silver Saver',
      desc: 'Completed 2 savings goals successfully.',
      unlocked: totalCompletedCount >= 2,
      icon: <Trophy className="w-8 h-8 text-slate-400" />,
      colorClass: 'bg-slate-100 border-slate-300 text-slate-800',
    },
    {
      id: 'b-gold',
      name: 'Gold Saver Champion',
      desc: 'Completed 3 or more savings goals!',
      unlocked: totalCompletedCount >= 3,
      icon: <Sparkles className="w-8 h-8 text-yellow-500 animate-bounce" />,
      colorClass: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (!name.trim()) {
      setError('Please provide a descriptive goal name.');
      return;
    }
    const target = parseFloat(targetAmount);
    if (isNaN(target) || target <= 0) {
      setError('Please provide a valid target amount.');
      return;
    }
    const current = parseFloat(currentAmount || '0');
    if (isNaN(current) || current < 0) {
      setError('Current savings must be a positive number.');
      return;
    }
    if (!targetDate) {
      setError('Please pick a target achievement date.');
      return;
    }

    try {
      await onAddGoal({
        name: name.trim(),
        targetAmount: target,
        currentAmount: current,
        targetDate,
        category,
      });

      setSuccess(true);
      setName('');
      setTargetAmount('');
      setCurrentAmount('');
      setTargetDate('');
      setCategory('General');
      
      setTimeout(() => {
        setSuccess(false);
        setShowAddForm(false);
      }, 1200);
    } catch (err: any) {
      setError(err.message || 'Failed to establish savings goal.');
    }
  };

  const handleContribute = async (goal: SavingsGoal) => {
    const contrib = parseFloat(contribAmount);
    if (isNaN(contrib) || contrib <= 0) {
      alert('Please enter a positive contribution amount.');
      return;
    }

    const updatedAmount = goal.currentAmount + contrib;
    try {
      await onUpdateGoal(goal.id, { currentAmount: Math.min(goal.targetAmount, updatedAmount) });
      setEditingGoalId(null);
      setContribAmount('');
    } catch (err: any) {
      alert(err.message || 'Failed to save contribution.');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in" id="goals-stage">
      
      {/* Overview stats header */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 block uppercase tracking-wider">Total Active Goals</span>
            <span className="text-2xl font-black font-mono text-slate-900 mt-1 block">
              {goals.length}
            </span>
          </div>
          <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center shrink-0">
            <Target className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 block uppercase tracking-wider">Completed Goals</span>
            <span className="text-2xl font-black font-mono text-emerald-600 mt-1 block">
              {totalCompletedCount}
            </span>
          </div>
          <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-indigo-950 rounded-2xl p-5 text-white flex items-center justify-between shadow-md border-0">
          <div>
            <span className="text-xs font-semibold text-indigo-200 block uppercase tracking-wider">Unlocked Achievements</span>
            <span className="text-2xl font-black font-mono mt-1 block">
              {badges.filter(b => b.unlocked).length} / {badges.length}
            </span>
          </div>
          <div className="w-10 h-10 bg-indigo-900 text-indigo-300 rounded-xl flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main goals feed */}
        <div className="lg:col-span-2 space-y-4 flex flex-col">
          <div className="flex justify-between items-center bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <div>
              <h3 className="text-sm font-bold text-slate-800 font-display">Target Saving Milestones</h3>
              <p className="text-[11px] text-slate-400">Maintain capital targets to unlock dynamic rewards.</p>
            </div>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
            >
              {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              New Goal
            </button>
          </div>

          <AnimatePresence>
            {showAddForm && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4"
              >
                <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-indigo-600" />
                  Configure Saving Milestone
                </h4>

                {error && (
                  <div className="p-3 text-xs bg-rose-50 border border-rose-100 text-rose-600 rounded-lg">
                    {error}
                  </div>
                )}

                {success && (
                  <div className="p-3 text-xs bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-lg flex items-center gap-1.5 font-bold">
                    <Sparkles className="w-4 h-4 text-emerald-500 animate-spin" />
                    Goal initiated successfully!
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-500 block">Goal Description</label>
                      <input
                        type="text"
                        placeholder="E.g., Emergency safety net"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-medium"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-500 block">Asset Category</label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                      >
                        <option value="General">General Savings</option>
                        <option value="Gadgets">Electronics & Gadgets</option>
                        <option value="Travel">Vacation & Travel</option>
                        <option value="Emergency">Emergency Reserve</option>
                        <option value="Property">Housing & Property</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-500 block">Target Fund</label>
                      <input
                        type="number"
                        placeholder="0.00"
                        value={targetAmount}
                        onChange={(e) => setTargetAmount(e.target.value)}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-500 block">Initial Balance (Optional)</label>
                      <input
                        type="number"
                        placeholder="0.00"
                        value={currentAmount}
                        onChange={(e) => setCurrentAmount(e.target.value)}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-500 block">Deadline Date</label>
                      <input
                        type="date"
                        value={targetDate}
                        onChange={(e) => setTargetDate(e.target.value)}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-bold transition-all"
                  >
                    Initiate Target Goal
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Goals catalog */}
          <div className="space-y-4">
            {goals.map((g) => {
              const progress = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100));
              const isCompleted = g.currentAmount >= g.targetAmount;

              return (
                <div
                  key={g.id}
                  className={`bg-white rounded-2xl border p-5 shadow-sm transition-all flex flex-col justify-between relative overflow-hidden ${
                    isCompleted ? 'border-emerald-200 bg-emerald-50/10' : 'border-slate-200'
                  }`}
                >
                  {isCompleted && (
                    <div className="absolute top-0 right-0 bg-emerald-500 text-white px-3 py-1 rounded-bl-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-sm">
                      <Trophy className="w-3.5 h-3.5" />
                      Completed
                    </div>
                  )}

                  <div>
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[9px] text-indigo-600 font-extrabold bg-indigo-50 px-2 py-0.5 rounded-full uppercase tracking-wider">
                          {g.category}
                        </span>
                        <h4 className="text-sm font-bold text-slate-800 mt-2 font-display">{g.name}</h4>
                      </div>

                      <button
                        onClick={() => onDeleteGoal(g.id)}
                        className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-all cursor-pointer"
                        title="Discard Goal"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 text-center bg-slate-50 rounded-xl p-3 border border-slate-200/50">
                      <div>
                        <span className="text-[9px] text-slate-400 font-semibold block uppercase">Target</span>
                        <span className="text-xs font-bold font-mono text-slate-800">{formatCurrency(g.targetAmount)}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-400 font-semibold block uppercase">Saved</span>
                        <span className="text-xs font-bold font-mono text-slate-800">{formatCurrency(g.currentAmount)}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-400 font-semibold block uppercase">Remaining</span>
                        <span className="text-xs font-bold font-mono text-slate-800">
                          {formatCurrency(Math.max(0, g.targetAmount - g.currentAmount))}
                        </span>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="mt-4 space-y-1.5">
                      <div className="flex justify-between text-[10px] font-bold text-slate-500">
                        <span>Milestone Progress</span>
                        <span className="font-mono text-indigo-600 font-extrabold">{progress}%</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200/40">
                        <div
                          className={`h-2 rounded-full transition-all duration-500 ${
                            isCompleted ? 'bg-emerald-500' : 'bg-indigo-600'
                          }`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Contribution tools */}
                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                    <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1 font-mono">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      Target Date: {g.targetDate}
                    </span>

                    {!isCompleted && (
                      <div className="flex items-center gap-2">
                        {editingGoalId === g.id ? (
                          <div className="flex items-center gap-1.5 animate-fade-in">
                            <input
                              type="number"
                              placeholder="Amount"
                              value={contribAmount}
                              onChange={(e) => setContribAmount(e.target.value)}
                              className="w-20 p-1 text-xs border border-indigo-200 rounded-lg bg-slate-50 font-mono text-slate-800"
                              title="Enter amount to save"
                            />
                            <button
                              onClick={() => handleContribute(g)}
                              className="px-2 py-1 bg-indigo-600 text-white rounded-lg text-[10px] font-bold hover:bg-indigo-700 transition-all cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => setEditingGoalId(null)}
                              className="p-1 hover:bg-slate-100 text-slate-400 rounded-lg cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => { setEditingGoalId(g.id); setContribAmount(''); }}
                            className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer"
                          >
                            <Edit2 className="w-3 h-3" />
                            Add Fund Contribution
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {goals.length === 0 && (
              <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-200 text-slate-400">
                <Target className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-600">No savings targets found</p>
                <p className="text-[10px] text-slate-400 mt-1 max-w-sm mx-auto leading-normal">
                  Configure goals to keep track of your cash reserve targets. Completing goals unlocks Saver Badges!
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Achievements / Badges Panel */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm self-start space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5 font-display">
              <Trophy className="w-4 h-4 text-indigo-600" />
              Achievements Showcase
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
              Maintain disciplined target cycles to unlock certified rewards.
            </p>
          </div>

          <div className="space-y-3 pt-3">
            {badges.map((b) => (
              <div
                key={b.id}
                className={`p-3.5 border rounded-xl flex items-center gap-4 transition-all ${
                  b.unlocked 
                    ? b.colorClass
                    : 'bg-slate-50/50 border-slate-100 text-slate-300'
                }`}
              >
                <div className={`shrink-0 ${b.unlocked ? '' : 'grayscale opacity-30'}`}>
                  {b.icon}
                </div>
                <div>
                  <h4 className={`text-xs font-bold ${b.unlocked ? '' : 'text-slate-400'}`}>{b.name}</h4>
                  <p className="text-[10px] mt-0.5 leading-relaxed">{b.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
