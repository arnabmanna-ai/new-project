/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { InsightSummary } from "../types";
import { TrendingUp, AlertTriangle, ListChecks, ThumbsUp, ArrowDownRight, Award } from "lucide-react";
import { motion } from "motion/react";

interface BusinessInsightsProps {
  insights: InsightSummary;
}

export default function BusinessInsights({ insights }: BusinessInsightsProps) {
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(val);
  };

  const getRiskBadgeColor = (percentage: number) => {
    if (percentage > 15) return "bg-rose-50 border-rose-300 text-rose-800";
    if (percentage > 5) return "bg-amber-50 border-amber-300 text-amber-800";
    return "bg-[#F4F6F0] border-[#A6B0A0] text-[#4F5D48]";
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6" id="business-insights-panel">
      
      {/* Column 1: Core Performance Metrics Summary */}
      <motion.div
        id="insight-card-metrics"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="bg-white p-6 rounded-none border border-[#E5E1DA] flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center gap-2 mb-4 pb-2 border-b border-[#E5E1DA]">
            <div className="p-1.5 bg-[#F8F7F4] rounded-none text-[#1A1A1A] border border-[#E5E1DA]">
              <TrendingUp className="h-3.5 w-3.5" />
            </div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#1A1A1A] font-serif">Regional & Stockout Analysis</h3>
          </div>

          <div className="space-y-4">
            {/* Best Region */}
            <div className="flex items-start justify-between p-3.5 bg-[#F8F7F4] rounded-none border border-[#E5E1DA]">
              <div>
                <span className="text-[10px] font-bold text-[#7E7970] uppercase tracking-widest block">
                  Best Performing Region
                </span>
                <p className="text-sm font-bold text-[#1A1A1A] mt-1 font-serif">
                  {insights.bestPerformingRegion}
                </p>
              </div>
              <div className="text-right flex flex-col items-end">
                <span className="text-[9px] uppercase tracking-wider font-bold text-[#4F5D48] bg-[#F4F6F0] border border-[#A6B0A0] px-2 py-0.5 rounded-none">
                  Top Territory
                </span>
                <p className="text-xs font-bold text-[#1A1A1A] mt-1 font-mono">
                  {formatCurrency(insights.bestPerformingRegionSales)}
                </p>
              </div>
            </div>

            {/* Worst Region */}
            <div className="flex items-start justify-between p-3.5 bg-[#F8F7F4] rounded-none border border-[#E5E1DA]">
              <div>
                <span className="text-[10px] font-bold text-[#7E7970] uppercase tracking-widest block">
                  Worst Performing Region
                </span>
                <p className="text-sm font-bold text-[#1A1A1A] mt-1 font-serif">
                  {insights.worstPerformingRegion}
                </p>
              </div>
              <div className="text-right flex flex-col items-end">
                <span className="text-[9px] uppercase tracking-wider font-bold text-[#8D4E3A] bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-none">
                  Laggard
                </span>
                <p className="text-xs font-bold text-[#1A1A1A] mt-1 font-mono">
                  {formatCurrency(insights.worstPerformingRegionSales)}
                </p>
              </div>
            </div>

            {/* Stockout Risk Level */}
            <div className="p-3.5 bg-[#F8F7F4] rounded-none border border-[#E5E1DA]">
              <span className="text-[10px] font-bold text-[#7E7970] uppercase tracking-widest block mb-1">
                Supply Chain Risk (Stockouts)
              </span>
              <div className="flex items-center justify-between mt-1">
                <span className="text-xs font-bold text-[#1A1A1A]">
                  Overall Risk Status
                </span>
                <span
                  className={`text-[9px] uppercase tracking-widest font-bold px-2.5 py-1 rounded-none border ${getRiskBadgeColor(
                    insights.atRiskPercentage
                  )}`}
                >
                  {insights.overallStockoutRisk}
                </span>
              </div>
            </div>
          </div>
        </div>

        <p className="text-[10px] text-[#7E7970] mt-4 italic">
          Data computed dynamically based on selected date ranges and store dimensions.
        </p>
      </motion.div>

      {/* Column 2: Deficits & Quality Controls */}
      <motion.div
        id="insight-card-deficits"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="bg-white p-6 rounded-none border border-[#E5E1DA]"
      >
        <div className="flex items-center gap-2 mb-4 pb-2 border-b border-[#E5E1DA]">
          <div className="p-1.5 bg-[#F8F7F4] rounded-none text-[#1A1A1A] border border-[#E5E1DA]">
            <AlertTriangle className="h-3.5 w-3.5" />
          </div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#1A1A1A] font-serif">Performance Exceptions</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-4 h-[240px] overflow-y-auto pr-1">
          {/* Stores Below Target */}
          <div className="flex flex-col gap-2">
            <span className="text-[10px] font-bold text-[#7E7970] uppercase tracking-widest flex items-center gap-1.5">
              <ArrowDownRight className="h-3.5 w-3.5 text-rose-700" />
              Stores Below Target ({insights.storesBelowTarget.length})
            </span>
            <div className="bg-[#F8F7F4] rounded-none p-2.5 space-y-2 border border-[#E5E1DA] text-xs">
              {insights.storesBelowTarget.length === 0 ? (
                <p className="text-[#7E7970] text-center py-4 font-bold uppercase text-[10px]">All stores met target</p>
              ) : (
                insights.storesBelowTarget.slice(0, 4).map((s) => (
                  <div key={s.storeId} className="flex justify-between items-center py-1 border-b border-[#E5E1DA] last:border-0">
                    <span className="font-semibold text-[#1A1A1A] truncate max-w-[150px]">{s.storeName}</span>
                    <span className="font-bold text-rose-800 bg-rose-50 px-1.5 py-0.5 rounded-none border border-rose-100 font-mono text-[10px]">
                      {s.achievement.toFixed(1)}%
                    </span>
                  </div>
                ))
              )}
              {insights.storesBelowTarget.length > 4 && (
                <p className="text-[9px] uppercase tracking-wider text-[#7E7970] text-right pt-1 font-bold">
                  + {insights.storesBelowTarget.length - 4} more stores below target
                </p>
              )}
            </div>
          </div>

          {/* Highest Returns */}
          <div className="flex flex-col gap-2">
            <span className="text-[10px] font-bold text-[#7E7970] uppercase tracking-widest flex items-center gap-1.5">
              <Award className="h-3.5 w-3.5 text-[#1A1A1A]" />
              Category Return Rates
            </span>
            <div className="bg-[#F8F7F4] rounded-none p-2.5 space-y-2 border border-[#E5E1DA] text-xs">
              {insights.categoriesWithHighestReturnRate.length === 0 ? (
                <p className="text-[#7E7970] text-center py-4 font-bold uppercase text-[10px]">No categories recorded</p>
              ) : (
                insights.categoriesWithHighestReturnRate.map((c) => {
                  const isHigh = c.returnRate > 5;
                  return (
                    <div key={c.category} className="flex justify-between items-center py-1 border-b border-[#E5E1DA] last:border-0">
                      <span className="font-semibold text-[#1A1A1A]">{c.category}</span>
                      <span className={`font-bold font-mono text-[10px] ${
                        isHigh ? "text-amber-800 bg-amber-50 px-1.5 py-0.5 border border-amber-100 rounded-none" : "text-[#7E7970]"
                      }`}>
                        {c.returnRate.toFixed(1)}%
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Column 3: Recommendations Panel */}
      <motion.div
        id="insight-card-recommendations"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        className="bg-white p-6 rounded-none border border-[#E5E1DA]"
      >
        <div className="flex items-center gap-2 mb-4 pb-2 border-b border-[#E5E1DA]">
          <div className="p-1.5 bg-[#F8F7F4] rounded-none text-[#1A1A1A] border border-[#E5E1DA]">
            <ListChecks className="h-3.5 w-3.5" />
          </div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#1A1A1A] font-serif">Strategic Actions</h3>
        </div>

        <div className="space-y-3.5 h-[240px] overflow-y-auto pr-1">
          {insights.recommendations.map((rec, idx) => (
            <div key={idx} className="flex items-start gap-2.5 text-xs text-[#1A1A1A] leading-relaxed border-b border-[#E5E1DA] pb-3 last:border-0 last:pb-0">
              <div className="mt-0.5 p-1 bg-[#F8F7F4] border border-[#E5E1DA] text-[#1A1A1A] shrink-0">
                <ThumbsUp className="h-3 w-3" />
              </div>
              <p className="text-[#1A1A1A]" dangerouslySetInnerHTML={{ __html: rec }} />
            </div>
          ))}
          {insights.recommendations.length === 0 && (
            <p className="text-[#7E7970] text-center py-12 text-[10px] font-bold uppercase tracking-widest">
              Upload sales dataset to extract actionable insights.
            </p>
          )}
        </div>
      </motion.div>

    </div>
  );
}
