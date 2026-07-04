/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Sparkles, Brain, Lightbulb, TrendingDown, Target, RefreshCw, AlertCircle } from 'lucide-react';
import { AIAnalysis } from '../types';

interface AIAdvisorProps {
  token: string;
  triggerRefreshRef: React.MutableRefObject<(() => void) | null>;
  formatCurrency: (amount: number) => string;
}

export default function AIAdvisor({ token, triggerRefreshRef, formatCurrency }: AIAdvisorProps) {
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchAIAnalysis = async (force = false) => {
    // Check if we already have cached data in sessionStorage to prevent multiple unneeded API roundtrips
    if (!force) {
      const cached = sessionStorage.getItem('budget_ai_analysis');
      if (cached) {
        try {
          setAnalysis(JSON.parse(cached));
          return;
        } catch (e) {
          // ignore parsing errors and proceed to fetch
        }
      }
    }

    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/ai/analyze', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to retrieve AI insights.');
      }

      const data = await response.json();
      setAnalysis(data);
      sessionStorage.setItem('budget_ai_analysis', JSON.stringify(data));
    } catch (err: any) {
      console.error(err);
      setError('AI Advisor is currently analyzing your transactions. Please retry in a moment.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAIAnalysis();
    
    // Wire up parent-triggered refresh
    triggerRefreshRef.current = () => {
      fetchAIAnalysis(true);
    };

    return () => {
      triggerRefreshRef.current = null;
    };
  }, [token]);

  const handleRefresh = () => {
    fetchAIAnalysis(true);
  };

  return (
    <div className="space-y-6" id="ai-advisor-panel">
      {/* AI Header Card */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-md border border-slate-800 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl" />

        <div className="relative flex flex-col sm:flex-row justify-between sm:items-center gap-4 z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-emerald-400/10 rounded-xl flex items-center justify-center border border-emerald-400/20 shadow-inner">
              <Brain className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-lg font-bold font-display flex items-center gap-1.5">
                AI Budgeting Advisor
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-semibold px-2 py-0.5 rounded-full border border-emerald-500/20">
                  Gemini Active
                </span>
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Get context-aware tips, reductions, and savings forecasts based on real-time transaction telemetry.
              </p>
            </div>
          </div>

          <button
            onClick={handleRefresh}
            disabled={loading}
            className="self-start sm:self-center px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer border border-white/10 shadow-sm"
            id="refresh-ai-btn"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Re-Analyze Budget
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-12 bg-white rounded-2xl border border-slate-200 flex flex-col items-center justify-center text-center shadow-sm" id="ai-loading">
          <div className="w-12 h-12 border-4 border-slate-100 border-t-indigo-600 rounded-full animate-spin mb-4" />
          <h4 className="text-sm font-bold text-slate-800">Refining Budget Recommendations...</h4>
          <p className="text-xs text-slate-400 mt-1 max-w-sm">
            Gemini is computing aggregate categories, predicting velocity trends, and building personalized strategies for you.
          </p>
        </div>
      ) : error ? (
        <div className="p-6 bg-white rounded-2xl border border-slate-200 flex gap-3 text-rose-800 items-start shadow-sm" id="ai-error-banner">
          <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold">Analysis Offline</h4>
            <p className="text-xs text-rose-600 mt-1">{error}</p>
            <button
              onClick={handleRefresh}
              className="mt-3 px-3 py-1.5 bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-xs font-semibold rounded-lg transition-all cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        </div>
      ) : analysis ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Actionable Tips */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-4 font-display">
                <Lightbulb className="w-4 h-4 text-amber-500" />
                Personalized Financial Insights
              </h4>
              <div className="space-y-4">
                {analysis.tips.map((tip, idx) => (
                  <div key={idx} className="p-3.5 bg-amber-50/40 rounded-xl border border-amber-200/50 flex gap-3">
                    <span className="w-5 h-5 bg-amber-500/10 text-amber-600 rounded-full flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 animate-pulse">
                      {idx + 1}
                    </span>
                    <p className="text-xs text-slate-700 leading-relaxed font-medium">
                      {tip}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Reductions recommendations */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-4 font-display">
                <TrendingDown className="w-4 h-4 text-rose-500" />
                Identified Expense Reductions
              </h4>
              <div className="space-y-4">
                {analysis.reductions.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3 text-center italic">
                    No unnecessary high expenditure flagged. Great spending discipline!
                  </p>
                ) : (
                  analysis.reductions.map((red, idx) => (
                    <div key={idx} className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col md:flex-row justify-between gap-4">
                      <div className="space-y-1.5">
                        <span className="inline-block px-2 py-0.5 bg-slate-200 text-slate-700 font-bold text-[10px] rounded">
                          {red.category}
                        </span>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {red.reason}
                        </p>
                      </div>

                      <div className="flex gap-4 items-center justify-between md:justify-end shrink-0 bg-white md:bg-transparent p-2.5 md:p-0 rounded-lg border border-slate-200 md:border-0">
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 font-medium block">Current</span>
                          <span className="text-xs font-bold text-slate-500 font-mono">{formatCurrency(red.currentAmount)}</span>
                        </div>
                        <div className="w-px h-6 bg-slate-200" />
                        <div className="text-right">
                          <span className="text-[10px] text-emerald-500 font-bold block">Target</span>
                          <span className="text-xs font-extrabold text-emerald-600 font-mono">{formatCurrency(red.recommendedAmount)}</span>
                        </div>
                        <div className="w-px h-6 bg-slate-200" />
                        <div className="text-right">
                          <span className="text-[10px] text-rose-500 font-bold block">Saves</span>
                          <span className="text-xs font-extrabold text-rose-600 font-mono">
                            {formatCurrency(red.currentAmount - red.recommendedAmount)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Savings Prediction & Milestones */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-4 font-display">
                <Target className="w-4 h-4 text-indigo-500" />
                Savings & Milestone Engine
              </h4>

              {/* Six Month Forecast Metric */}
              <div className="p-4 bg-indigo-950 border border-indigo-900 rounded-xl text-center text-white mb-4 shadow-sm">
                <span className="text-[10px] uppercase tracking-wider font-semibold text-emerald-400 block">
                  Projected 6-Month Savings
                </span>
                <span className="text-2xl font-black font-mono tracking-tight text-white block mt-1.5">
                  {formatCurrency(analysis.predictions.sixMonthSavings)}
                </span>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                    Spending Pattern Analysis
                  </span>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {analysis.predictions.trendAnalysis}
                  </p>
                </div>

                <div className="h-px bg-slate-200" />

                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">
                    Recommended Milestone Targets
                  </span>
                  {analysis.predictions.milestones.map((milestone, index) => (
                    <div key={index} className="flex gap-2.5 items-start">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0 animate-ping" />
                      <p className="text-xs font-semibold text-slate-700 leading-normal">
                        {milestone}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-12 bg-white rounded-2xl border border-slate-200 text-center shadow-sm" id="ai-blank-state">
          <Brain className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h4 className="text-sm font-bold text-slate-700">AI Advisor is Standby</h4>
          <p className="text-xs text-slate-400 mt-1">
            Click "Re-Analyze Budget" above to query the Gemini engine for personalized tips, trends, and future forecast vectors.
          </p>
        </div>
      )}
    </div>
  );
}
