/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from "react";
import { JoinedSalesRecord } from "../types";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts";
import { motion } from "motion/react";

interface DashboardChartsProps {
  records: JoinedSalesRecord[];
}

export default function DashboardCharts({ records }: DashboardChartsProps) {
  const [pageSize, setPageSize] = useState<number | "all">(16);
  const [currentPage, setCurrentPage] = useState(1);

  // 1. Weekly Sales Trend Aggregation
  const weeklyTrendData = useMemo(() => {
    const map = new Map<string, { week: string; netSales: number; targetSales: number }>();
    records.forEach((r) => {
      const existing = map.get(r.week) || { week: r.week, netSales: 0, targetSales: 0 };
      existing.netSales += r.netSales;
      existing.targetSales += r.targetSales;
      map.set(r.week, existing);
    });
    
    // Sort weeks naturally (Week 1, Week 2...)
    return Array.from(map.values()).sort((a, b) => {
      const aNum = parseInt(a.week.replace(/[^0-9]/g, "")) || 0;
      const bNum = parseInt(b.week.replace(/[^0-9]/g, "")) || 0;
      return aNum - bNum;
    });
  }, [records]);

  // Compute pagination details dynamically
  const totalPages = useMemo(() => {
    if (pageSize === "all") return 1;
    return Math.ceil(weeklyTrendData.length / pageSize);
  }, [weeklyTrendData, pageSize]);

  // Safely cap current page within valid bounds
  const activePage = Math.min(Math.max(1, currentPage), totalPages);

  // Filter visible week data for trend chart
  const visibleTrendData = useMemo(() => {
    if (pageSize === "all" || weeklyTrendData.length <= pageSize) {
      return weeklyTrendData;
    }
    const start = (activePage - 1) * pageSize;
    return weeklyTrendData.slice(start, start + pageSize);
  }, [weeklyTrendData, activePage, pageSize]);

  // Calculate clean spacing dynamically to prevent overlapping ticks
  const xAxisInterval = useMemo(() => {
    if (pageSize === "all") {
      if (weeklyTrendData.length > 24) return Math.ceil(weeklyTrendData.length / 12);
      if (weeklyTrendData.length > 12) return 1;
    }
    return 0;
  }, [weeklyTrendData, pageSize]);

  // 2. Sales by Region Aggregation
  const regionSalesData = useMemo(() => {
    const map = new Map<string, { region: string; netSales: number; targetSales: number }>();
    records.forEach((r) => {
      const existing = map.get(r.region) || { region: r.region, netSales: 0, targetSales: 0 };
      existing.netSales += r.netSales;
      existing.targetSales += r.targetSales;
      map.set(r.region, existing);
    });
    return Array.from(map.values()).sort((a, b) => b.netSales - a.netSales);
  }, [records]);

  // 3. Category Performance Aggregation
  const categorySalesData = useMemo(() => {
    const map = new Map<string, { category: string; netSales: number; targetSales: number }>();
    records.forEach((r) => {
      const existing = map.get(r.productCategory) || { category: r.productCategory, netSales: 0, targetSales: 0 };
      existing.netSales += r.netSales;
      existing.targetSales += r.targetSales;
      map.set(r.productCategory, existing);
    });
    return Array.from(map.values()).sort((a, b) => b.netSales - a.netSales);
  }, [records]);

  // 4. Store Leaderboard Aggregation (Top 8 stores)
  const storeLeaderboardData = useMemo(() => {
    const map = new Map<string, { storeName: string; storeId: string; netSales: number }>();
    records.forEach((r) => {
      const key = `${r.storeId}-${r.storeName}`;
      const existing = map.get(key) || { storeName: r.storeName, storeId: r.storeId, netSales: 0 };
      existing.netSales += r.netSales;
      map.set(key, existing);
    });
    return Array.from(map.values())
      .sort((a, b) => b.netSales - a.netSales)
      .slice(0, 8); // Top 8
  }, [records]);

  // 5. Stockout Risk Aggregation
  const stockoutRiskData = useMemo(() => {
    let healthyCount = 0;
    let atRiskCount = 0;
    records.forEach((r) => {
      if (r.stockoutIndicator === "At Risk") {
        atRiskCount++;
      } else {
        healthyCount++;
      }
    });

    return [
      { name: "Healthy", value: healthyCount, color: "#10b981" }, // emerald-500
      { name: "At Risk", value: atRiskCount, color: "#f43f5e" },   // rose-500
    ].filter(item => item.value > 0);
  }, [records]);

  // Utility to format values nicely
  const formatCurrencyYAxis = (value: number) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}k`;
    return `$${value}`;
  };

  const formatTooltipValue = (value: any) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(Number(value));
  };

  const renderCustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#FDFCFB] p-3.5 border border-[#E5E1DA] rounded-none text-[11px] flex flex-col gap-1.5 font-sans shadow-none">
          <p className="font-bold text-[#1A1A1A] border-b border-[#E5E1DA] pb-1 mb-1 uppercase tracking-wider">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="flex items-center gap-2" style={{ color: entry.color || entry.fill }}>
              <span className="w-2 h-2 rounded-none" style={{ backgroundColor: entry.color || entry.fill }} />
              <span className="text-[#7E7970] font-semibold uppercase tracking-wider text-[10px]">{entry.name}:</span>
              <span className="font-bold ml-auto font-mono">{formatTooltipValue(entry.value)}</span>
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  const COLORS = {
    netSales: "#1A1A1A", // Warm high-fashion black
    targetSales: "#7E7970", // Editorial gray
    bars: ["#1A1A1A", "#5E5950", "#8D4E3A", "#4F5D48", "#7D847B", "#B8AEA0"],
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-6 gap-6" id="dashboard-charts-grid">
      
      {/* 1. Weekly Sales Trend */}
      <motion.div
        id="chart-weekly-trend"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="lg:col-span-4 bg-white p-6 rounded-none border border-[#E5E1DA] flex flex-col justify-between"
      >
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 border-b border-[#E5E1DA] pb-3">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#1A1A1A] font-serif">Weekly Sales Trend</h3>
              <p className="text-[10px] uppercase tracking-widest text-[#7E7970] mt-0.5">Weekly performance vs target sales</p>
            </div>
            
            <div className="flex flex-wrap items-center gap-4">
              {/* Legend indicators */}
              <div className="flex items-center gap-3 text-[10px] uppercase font-bold tracking-wider">
                <span className="flex items-center gap-1.5 text-[#1A1A1A]">
                  <span className="w-2 h-2 bg-[#1A1A1A]" />
                  Net Sales
                </span>
                <span className="flex items-center gap-1.5 text-[#7E7970]">
                  <span className="w-2 h-2 bg-[#E5E1DA] border border-[#7E7970]" />
                  Target Sales
                </span>
              </div>

              {/* View options / Pagination */}
              {weeklyTrendData.length > 12 && (
                <div className="flex items-center gap-1.5 border border-[#E5E1DA] p-0.5 bg-[#F8F7F4]/50">
                  <button
                    onClick={() => {
                      setPageSize(12);
                      setCurrentPage(1);
                    }}
                    className={`px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider cursor-pointer transition-colors duration-150 ${
                      pageSize === 12
                        ? "bg-[#1A1A1A] text-white"
                        : "text-[#7E7970] hover:text-[#1A1A1A]"
                    }`}
                  >
                    12W
                  </button>
                  <button
                    onClick={() => {
                      setPageSize(24);
                      setCurrentPage(1);
                    }}
                    className={`px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider cursor-pointer transition-colors duration-150 ${
                      pageSize === 24
                        ? "bg-[#1A1A1A] text-white"
                        : "text-[#7E7970] hover:text-[#1A1A1A]"
                    }`}
                  >
                    24W
                  </button>
                  <button
                    onClick={() => {
                      setPageSize("all");
                    }}
                    className={`px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider cursor-pointer transition-colors duration-150 ${
                      pageSize === "all"
                        ? "bg-[#1A1A1A] text-white"
                        : "text-[#7E7970] hover:text-[#1A1A1A]"
                    }`}
                  >
                    All
                  </button>
                </div>
              )}
            </div>
          </div>
          
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={visibleTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorNet" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={COLORS.netSales} stopOpacity={0.06}/>
                    <stop offset="95%" stopColor={COLORS.netSales} stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E1DA" />
                <XAxis 
                  dataKey="week" 
                  stroke="#7E7970" 
                  fontSize={10} 
                  tickLine={false} 
                  axisLine={false} 
                  interval={xAxisInterval}
                />
                <YAxis stroke="#7E7970" fontSize={10} tickLine={false} axisLine={false} tickFormatter={formatCurrencyYAxis} />
                <Tooltip content={renderCustomTooltip} />
                <Area type="monotone" name="Net Sales" dataKey="netSales" stroke={COLORS.netSales} strokeWidth={2} fillOpacity={1} fill="url(#colorNet)" />
                <Line type="monotone" name="Target Sales" dataKey="targetSales" stroke={COLORS.targetSales} strokeWidth={1.5} strokeDasharray="5 5" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {pageSize !== "all" && totalPages > 1 && (
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-[#E5E1DA] text-[10px] uppercase font-bold tracking-wider text-[#7E7970]">
            <div>
              Showing weeks <span className="font-mono text-[#1A1A1A]">{((activePage - 1) * pageSize) + 1}</span> - <span className="font-mono text-[#1A1A1A]">{Math.min(activePage * pageSize, weeklyTrendData.length)}</span> of <span className="font-mono text-[#1A1A1A]">{weeklyTrendData.length}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={activePage === 1}
                className="p-1 border border-[#E5E1DA] hover:bg-[#F8F7F4] disabled:opacity-35 disabled:hover:bg-transparent text-[#1A1A1A] cursor-pointer transition-colors"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="px-1.5 font-mono text-[#1A1A1A]">
                Page {activePage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={activePage === totalPages}
                className="p-1 border border-[#E5E1DA] hover:bg-[#F8F7F4] disabled:opacity-35 disabled:hover:bg-transparent text-[#1A1A1A] cursor-pointer transition-colors"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </motion.div>

      {/* 5. Stockout Risk */}
      <motion.div
        id="chart-stockout-risk"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="lg:col-span-2 bg-white p-6 rounded-none border border-[#E5E1DA] flex flex-col justify-between"
      >
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#1A1A1A] font-serif">Stockout Risk Profile</h3>
          <p className="text-[10px] uppercase tracking-widest text-[#7E7970] mt-0.5">Incident status across store categories</p>
        </div>
        <div className="h-44 relative my-3">
          {stockoutRiskData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stockoutRiskData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {stockoutRiskData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.name === "Healthy" ? "#4F5D48" : "#8D4E3A"} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [`${value} rows`, "Occurrences"]} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-[10px] uppercase tracking-widest text-[#7E7970]">
              No incidents recorded
            </div>
          )}
        </div>
        <div className="flex justify-around items-center pt-3 border-t border-[#E5E1DA] text-[10px] uppercase font-bold tracking-wider">
          {stockoutRiskData.map((item) => {
            const pct = records.length > 0 ? (item.value / records.length) * 100 : 0;
            const itemColor = item.name === "Healthy" ? "#4F5D48" : "#8D4E3A";
            return (
              <div key={item.name} className="flex flex-col items-center gap-0.5">
                <span className="flex items-center gap-1.5 text-[#1A1A1A]">
                  <span className="w-2.5 h-2.5" style={{ backgroundColor: itemColor }} />
                  {item.name}
                </span>
                <span className="text-[#7E7970] font-semibold font-mono">
                  {item.value} ({pct.toFixed(1)}%)
                </span>
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* 2. Sales by Region */}
      <motion.div
        id="chart-region-sales"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.15 }}
        className="lg:col-span-3 bg-white p-6 rounded-none border border-[#E5E1DA]"
      >
        <div className="mb-4 border-b border-[#E5E1DA] pb-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#1A1A1A] font-serif">Regional Sales</h3>
          <p className="text-[10px] uppercase tracking-widest text-[#7E7970] mt-0.5">Aggregate Net Sales vs Target by Region</p>
        </div>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={regionSalesData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E1DA" />
              <XAxis dataKey="region" stroke="#7E7970" fontSize={10} tickLine={false} axisLine={false} />
              <YAxis stroke="#7E7970" fontSize={10} tickLine={false} axisLine={false} tickFormatter={formatCurrencyYAxis} />
              <Tooltip content={renderCustomTooltip} />
              <Bar name="Net Sales" dataKey="netSales" fill="#1A1A1A" radius={[0, 0, 0, 0]} barSize={20} />
              <Bar name="Target Sales" dataKey="targetSales" fill="#E5E1DA" radius={[0, 0, 0, 0]} barSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* 3. Product Category Performance */}
      <motion.div
        id="chart-category-performance"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        className="lg:col-span-3 bg-white p-6 rounded-none border border-[#E5E1DA]"
      >
        <div className="mb-4 border-b border-[#E5E1DA] pb-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#1A1A1A] font-serif">Category Contribution</h3>
          <p className="text-[10px] uppercase tracking-widest text-[#7E7970] mt-0.5">Net Sales performance by product sector</p>
        </div>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categorySalesData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E1DA" />
              <XAxis dataKey="category" stroke="#7E7970" fontSize={10} tickLine={false} axisLine={false} />
              <YAxis stroke="#7E7970" fontSize={10} tickLine={false} axisLine={false} tickFormatter={formatCurrencyYAxis} />
              <Tooltip content={renderCustomTooltip} />
              <Bar name="Net Sales" dataKey="netSales" fill="#1A1A1A" radius={[0, 0, 0, 0]} barSize={24}>
                {categorySalesData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS.bars[index % COLORS.bars.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* 4. Store Leaderboard */}
      <motion.div
        id="chart-store-leaderboard"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.25 }}
        className="lg:col-span-6 bg-white p-6 rounded-none border border-[#E5E1DA]"
      >
        <div className="mb-4 border-b border-[#E5E1DA] pb-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#1A1A1A] font-serif">Store Leaderboard</h3>
          <p className="text-[10px] uppercase tracking-widest text-[#7E7970] mt-0.5">Top stores by cumulative Net Sales</p>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={storeLeaderboardData}
              layout="vertical"
              margin={{ top: 5, right: 15, left: 30, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E5E1DA" />
              <XAxis type="number" stroke="#7E7970" fontSize={10} tickLine={false} axisLine={false} tickFormatter={formatCurrencyYAxis} />
              <YAxis dataKey="storeName" type="category" stroke="#1A1A1A" fontSize={10} tickLine={false} axisLine={false} width={150} />
              <Tooltip formatter={(value) => [formatTooltipValue(value), "Net Sales"]} />
              <Bar name="Net Sales" dataKey="netSales" fill="#1A1A1A" radius={[0, 0, 0, 0]} barSize={12}>
                {storeLeaderboardData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill="#1A1A1A" opacity={1 - index * 0.09} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

    </div>
  );
}
