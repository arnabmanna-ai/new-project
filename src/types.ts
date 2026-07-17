/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface RetailSalesRaw {
  storeId: string;
  week: string;
  netSales: number;
  targetSales: number;
  transactions: number;
  returnAmount: number;
  discountAmount: number;
  grossSales: number;
  stockout: number;
  productCategory: string;
}

export interface StoreMasterRaw {
  storeId: string;
  storeName: string;
  region: string;
  city: string;
  storeFormat: string;
}

export interface JoinedSalesRecord {
  storeId: string;
  week: string;
  netSales: number;
  targetSales: number;
  transactions: number;
  returnAmount: number;
  discountAmount: number;
  grossSales: number;
  stockout: number;
  productCategory: string;
  
  // From store master
  storeName: string;
  region: string;
  city: string;
  storeFormat: string;

  // Calculated fields for UI
  targetAchievement: number;         // (netSales / targetSales) * 100
  averageTransactionValue: number;   // netSales / transactions
  returnRate: number;                // (returnAmount / netSales) * 100
  discountRate: number;              // (discountAmount / grossSales) * 100
  stockoutIndicator: "Healthy" | "At Risk";
}

export interface DashboardFilters {
  weeks: string[];
  regions: string[];
  stores: string[];
  cities: string[];
  storeFormats: string[];
  productCategories: string[];
}

export interface KPIStats {
  totalNetSales: number;
  totalTargetSales: number;
  targetAchievement: number;
  averageTransactionValue: number;
  returnRate: number;
  discountRate: number;
  totalTransactions: number;
  totalReturnAmount: number;
  totalDiscountAmount: number;
  totalGrossSales: number;
  stockoutHealthyCount: number;
  stockoutAtRiskCount: number;
}

export interface InsightSummary {
  bestPerformingRegion: string;
  bestPerformingRegionSales: number;
  worstPerformingRegion: string;
  worstPerformingRegionSales: number;
  storesBelowTarget: { storeName: string; achievement: number; storeId: string }[];
  categoriesWithHighestReturnRate: { category: string; returnRate: number }[];
  overallStockoutRisk: string; // percentage of at-risk stores or text description
  atRiskPercentage: number;
  recommendations: string[];
}
