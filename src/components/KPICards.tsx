/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { KPIStats } from "../types";
import { DollarSign, Target, ShoppingBag, RefreshCw, Percent } from "lucide-react";
import { motion } from "motion/react";

interface KPICardsProps {
  stats: KPIStats;
}

export default function KPICards({ stats }: KPICardsProps) {
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(val);
  };

  const formatPercentage = (val: number) => {
    return `${val.toFixed(1)}%`;
  };

  const kpis = [
    {
      id: "net-sales",
      title: "Total Net Sales",
      value: formatCurrency(stats.totalNetSales),
      subtitle: `Gross: ${formatCurrency(stats.totalGrossSales)}`,
      icon: DollarSign,
      color: "text-emerald-600 bg-emerald-50 border-emerald-100",
      description: "Net sales revenue generated",
    },
    {
      id: "target-achievement",
      title: "Target Achievement",
      value: formatPercentage(stats.targetAchievement),
      subtitle: `Target: ${formatCurrency(stats.totalTargetSales)}`,
      icon: Target,
      color: stats.targetAchievement >= 100 
        ? "text-blue-600 bg-blue-50 border-blue-100" 
        : "text-amber-600 bg-amber-50 border-amber-100",
      description: "Net sales against target",
      extra: stats.targetAchievement >= 100 ? "Goal Met" : `${(100 - stats.targetAchievement).toFixed(1)}% below target`,
    },
    {
      id: "avg-transaction",
      title: "Average Transaction Value",
      value: formatCurrency(stats.averageTransactionValue),
      subtitle: `${stats.totalTransactions.toLocaleString()} Transactions`,
      icon: ShoppingBag,
      color: "text-slate-700 bg-slate-50 border-slate-100",
      description: "Average spent per order",
    },
    {
      id: "return-rate",
      title: "Return Rate",
      value: formatPercentage(stats.returnRate),
      subtitle: `Returns: ${formatCurrency(stats.totalReturnAmount)}`,
      icon: RefreshCw,
      color: stats.returnRate > 5 
        ? "text-rose-600 bg-rose-50 border-rose-100" 
        : "text-slate-600 bg-slate-50 border-slate-100",
      description: "Return amount / Net sales",
    },
    {
      id: "discount-rate",
      title: "Discount Rate",
      value: formatPercentage(stats.discountRate),
      subtitle: `Discounts: ${formatCurrency(stats.totalDiscountAmount)}`,
      icon: Percent,
      color: "text-indigo-600 bg-indigo-50 border-indigo-100",
      description: "Discount amount / Gross sales",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6" id="kpi-cards-container">
      {kpis.map((kpi, idx) => {
        const IconComponent = kpi.icon;
        return (
          <motion.div
            key={kpi.id}
            id={`kpi-card-${kpi.id}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: idx * 0.05 }}
            className="border-l-2 border-[#1A1A1A] pl-4 py-1 flex flex-col justify-between hover:translate-x-1 transition-transform"
          >
            <div>
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#7E7970] block">
                  {kpi.title}
                </span>
                <IconComponent className="h-3.5 w-3.5 text-[#7E7970] opacity-60" />
              </div>
              <span className="text-3xl font-serif text-[#1A1A1A] mt-1.5 block tracking-tight">
                {kpi.value}
              </span>
            </div>

            <div className="flex flex-col gap-0.5 mt-2.5 text-[10px]">
              <span className="text-[#7E7970] font-medium">{kpi.subtitle}</span>
              {kpi.extra ? (
                <span className={`font-bold uppercase tracking-tighter ${
                  kpi.id === "target-achievement" && stats.targetAchievement < 100 
                    ? "text-amber-700" 
                    : "text-emerald-700"
                }`}>
                  {kpi.extra}
                </span>
              ) : (
                <span className="text-[#7E7970] italic">
                  {kpi.description}
                </span>
              )}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
