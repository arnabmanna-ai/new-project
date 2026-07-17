/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as XLSX from "xlsx";
import {
  RetailSalesRaw,
  StoreMasterRaw,
  JoinedSalesRecord,
  KPIStats,
  InsightSummary,
} from "../types";

// Standardize object keys to help match different formatting
function normalizeKey(key: string): string {
  return key
    .toLowerCase()
    .replace(/[^a-z0-9]/g, ""); // strip underscores, spaces, dashes, etc.
}

// Normalize a parsed row's headers to canonical lowercase names
function normalizeRow(row: any): any {
  const normalized: any = {};
  for (const key of Object.keys(row)) {
    normalized[normalizeKey(key)] = row[key];
  }
  return normalized;
}

// Parse numbers robustly (handles currency symbols, commas, spaces, etc.)
function parseSafeFloat(val: any): number {
  if (val === undefined || val === null || val === "") return 0;
  if (typeof val === "number") return val;
  // If it's a string, strip commas, currency signs, spaces
  const cleaned = String(val).replace(/[^0-9.-]/g, "");
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

function parseSafeInt(val: any): number {
  if (val === undefined || val === null || val === "") return 0;
  if (typeof val === "number") return Math.floor(val);
  const cleaned = String(val).replace(/[^0-9-]/g, "");
  const num = parseInt(cleaned, 10);
  return isNaN(num) ? 0 : num;
}

// Parse percentage values robustly (handles raw decimals like 0.085 as 8.5%, strings like "8.5%", and raw numbers like 8.5)
function parsePercentage(val: any): number {
  if (val === undefined || val === null || val === "") return 0;
  if (typeof val === "number") {
    // Excel stores percentages as fractions of 1 (e.g. 85% is 0.85).
    // If it's a raw decimal between 0 and 1.5, convert to full percentage.
    if (val > 0 && val <= 1.5) {
      return val * 100;
    }
    return val;
  }
  const str = String(val).trim();
  const hasPercentSign = str.includes("%");
  const cleaned = str.replace(/[^0-9.-]/g, "");
  const num = parseFloat(cleaned);
  if (isNaN(num)) return 0;
  
  if (hasPercentSign) {
    return num;
  }
  
  if (num > 0 && num <= 1.5) {
    return num * 100;
  }
  return num;
}

export async function parseExcelOrCsv(file: File): Promise<any[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);
        resolve(jsonData);
      } catch (err) {
        reject(new Error("Failed to parse spreadsheet file. Please ensure it is a valid Excel or CSV file."));
      }
    };
    reader.onerror = () => {
      reject(new Error("Error reading file."));
    };
    reader.readAsArrayBuffer(file);
  });
}

export function processRetailSales(rows: any[]): RetailSalesRaw[] {
  return rows.map((rawRow, index) => {
    const r = normalizeRow(rawRow);
    
    // Find store id
    const storeId = String(r.storeid || r.store || r.id || r.storeno || r.storenum || "").trim();
    // Week
    const week = String(r.week || r.weekly || r.weekno || r.weeknumber || r.period || `Week ${index + 1}`).trim();
    // Numeric conversions
    const netSales = parseSafeFloat(r.netsales || r.net || r.sales || r.netsale || r.actualsales || r.actual);
    const targetSales = parseSafeFloat(r.targetsales || r.target || r.salestarget || r.weeklytarget || r.targetsale || r.budget);
    const transactions = parseSafeInt(r.transactions || r.txns || r.customercount || r.txn || r.orders || r.count || "1") || 1;
    const returnAmount = parseSafeFloat(r.returnamount || r.returns || r.return || r.refunds || r.refund || r.returnvalue || r.refundamount);
    const discountAmount = parseSafeFloat(r.discountamount || r.discounts || r.discount || r.discountvalue || r.markdowns || r.markdown);
    
    // Extract direct rates/achievement percentages from sheet if present
    const sheetTargetAchievement = parsePercentage(
      r.targetachievement || 
      r.achievement || 
      r.achievementpercentage || 
      r.achpct || 
      r.targetpct || 
      r.ach || 
      r.achievementpct
    );
    const sheetReturnRate = parsePercentage(
      r.returnrate || 
      r.returnpct || 
      r.returnpercentage || 
      r.returnsrate || 
      r.returnspercentage || 
      r.returnspct || 
      r.returnratepct
    );

    // Dynamic fallbacks if absolute values are 0 but direct rates are specified
    let finalTargetSales = targetSales;
    if (finalTargetSales === 0 && sheetTargetAchievement > 0) {
      finalTargetSales = sheetTargetAchievement > 0 ? (netSales / (sheetTargetAchievement / 100)) : 0;
    }

    let finalReturnAmount = returnAmount;
    if (finalReturnAmount === 0 && sheetReturnRate > 0) {
      finalReturnAmount = netSales * (sheetReturnRate / 100);
    }

    const grossSales = parseSafeFloat(r.grosssales || r.gross || r.grosssale) || (netSales + finalReturnAmount + discountAmount);
    const stockout = parseSafeInt(r.stockout || r.stockouts || r.outofstock || r.stockoutincidents);
    // Category
    const productCategory = String(r.productcategory || r.category || r.prodcategory || r.product || r.dept || r.department || "General").trim();

    return {
      storeId,
      week,
      netSales,
      targetSales: finalTargetSales,
      transactions: transactions || 1, // Avoid zero division
      returnAmount: finalReturnAmount,
      discountAmount,
      grossSales: grossSales || (netSales + finalReturnAmount + discountAmount),
      stockout,
      productCategory,
    };
  });
}

export function processStoreMaster(rows: any[]): StoreMasterRaw[] {
  return rows.map((rawRow) => {
    const r = normalizeRow(rawRow);
    const storeId = String(r.storeid || r.store || r.id || r.storeno || r.storenum || "").trim();
    const storeName = String(r.storename || r.name || r.store || r.storetitle || `Store ${storeId}`).trim();
    const region = String(r.region || r.storeregion || r.district || "Unassigned").trim();
    const city = String(r.city || r.storecity || r.location || "Other").trim();
    const storeFormat = String(r.storeformat || r.format || r.storetype || r.type || "Standard").trim();

    return {
      storeId,
      storeName,
      region,
      city,
      storeFormat,
    };
  });
}

export function joinDatasets(
  sales: RetailSalesRaw[],
  stores: StoreMasterRaw[]
): JoinedSalesRecord[] {
  // Create lookup map for store metadata
  const storeMap = new Map<string, StoreMasterRaw>();
  stores.forEach((s) => {
    storeMap.set(normalizeKey(s.storeId), s);
  });

  return sales.map((sale) => {
    const storeMeta = storeMap.get(normalizeKey(sale.storeId));
    const storeName = storeMeta ? storeMeta.storeName : `Store ${sale.storeId}`;
    const region = storeMeta ? storeMeta.region : "Unknown Region";
    const city = storeMeta ? storeMeta.city : "Unknown City";
    const storeFormat = storeMeta ? storeMeta.storeFormat : "Unknown Format";

    // Computed fields
    const targetAchievement = sale.targetSales > 0 ? (sale.netSales / sale.targetSales) * 100 : 0;
    const averageTransactionValue = sale.transactions > 0 ? sale.netSales / sale.transactions : 0;
    const returnRate = sale.netSales > 0 ? (sale.returnAmount / sale.netSales) * 100 : 0;
    const discountRate = sale.grossSales > 0 ? (sale.discountAmount / sale.grossSales) * 100 : 0;
    const stockoutIndicator = sale.stockout > 0 ? "At Risk" : "Healthy";

    return {
      ...sale,
      storeName,
      region,
      city,
      storeFormat,
      targetAchievement,
      averageTransactionValue,
      returnRate,
      discountRate,
      stockoutIndicator,
    };
  });
}

// Generate complete, mathematically consistent mock datasets
export function generateSampleStoreMaster(): StoreMasterRaw[] {
  return [
    { storeId: "S001", storeName: "North Star Flagship", region: "North", city: "Chicago", storeFormat: "Flagship" },
    { storeId: "S002", storeName: "Windy City Express", region: "North", city: "Chicago", storeFormat: "Express" },
    { storeId: "S003", storeName: "Milwaukee Lakeside Outlet", region: "North", city: "Milwaukee", storeFormat: "Outlet" },
    { storeId: "S004", storeName: "Atlanta Dixie Plaza", region: "South", city: "Atlanta", storeFormat: "Supercenter" },
    { storeId: "S005", storeName: "Peach Tree Express", region: "South", city: "Atlanta", storeFormat: "Express" },
    { storeId: "S006", storeName: "Miami Gulf Breeze", region: "South", city: "Miami", storeFormat: "Flagship" },
    { storeId: "S007", storeName: "Metro Manhattan Hub", region: "East", city: "New York", storeFormat: "Flagship" },
    { storeId: "S008", storeName: "Liberty Essentials", region: "East", city: "Philadelphia", storeFormat: "Express" },
    { storeId: "S009", storeName: "Empire Outlets", region: "East", city: "New York", storeFormat: "Outlet" },
    { storeId: "S010", storeName: "Pacific Northwest Star", region: "West", city: "Seattle", storeFormat: "Flagship" },
    { storeId: "S011", storeName: "Silicon Valley Tech Mart", region: "West", city: "San Jose", storeFormat: "Supercenter" },
    { storeId: "S012", storeName: "Golden Gate Goods", region: "West", city: "San Francisco", storeFormat: "Express" },
  ];
}

export function generateSampleRetailWeeklySales(): RetailSalesRaw[] {
  const stores = ["S001", "S002", "S003", "S004", "S005", "S006", "S007", "S008", "S009", "S010", "S011", "S012"];
  const weeks = ["Week 1", "Week 2", "Week 3", "Week 4"];
  const categories = ["Apparel", "Electronics", "Groceries", "Home Goods", "Beauty"];

  const sales: RetailSalesRaw[] = [];

  // Deterministic random generator for reproducibility
  let seed = 42;
  function random(): number {
    const x = Math.sin(seed++) * 10000;
    return x - Math.floor(x);
  }

  stores.forEach((storeId) => {
    // Determine base performance scale based on store ID
    // Flagships and Supercenters have higher sales
    let baseScale = 1.0;
    if (["S001", "S006", "S007", "S010"].includes(storeId)) baseScale = 1.8; // Flagships
    else if (["S004", "S011"].includes(storeId)) baseScale = 2.2; // Supercenters
    else if (["S003", "S009"].includes(storeId)) baseScale = 1.2; // Outlets
    else baseScale = 0.7; // Express

    // Region-based variations
    let regionScale = 1.0;
    if (["S001", "S002", "S003"].includes(storeId)) regionScale = 1.15; // North
    if (["S004", "S005", "S006"].includes(storeId)) regionScale = 0.90; // South is performing slightly lower
    if (["S007", "S008", "S009"].includes(storeId)) regionScale = 1.25; // East performs best
    if (["S010", "S011", "S012"].includes(storeId)) regionScale = 1.05; // West

    weeks.forEach((week) => {
      categories.forEach((category) => {
        // Base value for category
        let categoryBase = 25000;
        if (category === "Electronics") categoryBase = 45000;
        if (category === "Apparel") categoryBase = 30000;
        if (category === "Groceries") categoryBase = 35000;
        if (category === "Beauty") categoryBase = 15000;

        const noise = 0.85 + random() * 0.3; // ±15% variation
        const netSales = Math.round(categoryBase * baseScale * regionScale * noise);
        
        // Target is set around netSales with some below and some above target
        // South is generally below target in this mock data, East is above
        const targetMultiplier = ["S004", "S005", "S006"].includes(storeId)
          ? 1.05 + random() * 0.15 // Targets higher than actuals for South
          : 0.90 + random() * 0.15; // Realistic targets for others
        const targetSales = Math.round(netSales * targetMultiplier);

        // Average customer spend varies by category
        let atvBase = 50;
        if (category === "Electronics") atvBase = 350;
        if (category === "Apparel") atvBase = 85;
        if (category === "Home Goods") atvBase = 120;
        if (category === "Beauty") atvBase = 45;
        if (category === "Groceries") atvBase = 65;

        const atv = atvBase * (0.9 + random() * 0.2);
        const transactions = Math.max(1, Math.round(netSales / atv));

        // Returns: higher for Apparel and Electronics
        let returnRateBase = 0.02;
        if (category === "Apparel") returnRateBase = 0.085; // Highest returns
        if (category === "Electronics") returnRateBase = 0.05;
        if (category === "Groceries") returnRateBase = 0.005;

        const returnAmount = Math.round(netSales * returnRateBase * (0.8 + random() * 0.4));

        // Discounts: higher for Apparel/Outlets
        let discountRateBase = 0.05;
        if (["S003", "S009"].includes(storeId)) discountRateBase = 0.12; // Outlets discount heavily
        if (category === "Apparel") discountRateBase = 0.08;

        const discountAmount = Math.round(netSales * discountRateBase * (0.7 + random() * 0.6));
        const grossSales = netSales + returnAmount + discountAmount;

        // Stockouts: random chance, higher in high-sales categories / stores
        // Let's make groceries and electronics have occasional stockouts
        const stockoutChance = random();
        let stockout = 0;
        if (stockoutChance > 0.85) {
          stockout = Math.floor(random() * 4) + 1;
        }

        sales.push({
          storeId,
          week,
          netSales,
          targetSales,
          transactions,
          returnAmount,
          discountAmount,
          grossSales,
          stockout,
          productCategory: category,
        });
      });
    });
  });

  return sales;
}

export function calculateKPIs(records: JoinedSalesRecord[]): KPIStats {
  if (records.length === 0) {
    return {
      totalNetSales: 0,
      totalTargetSales: 0,
      targetAchievement: 0,
      averageTransactionValue: 0,
      returnRate: 0,
      discountRate: 0,
      totalTransactions: 0,
      totalReturnAmount: 0,
      totalDiscountAmount: 0,
      totalGrossSales: 0,
      stockoutHealthyCount: 0,
      stockoutAtRiskCount: 0,
    };
  }

  let totalNetSales = 0;
  let totalTargetSales = 0;
  let totalTransactions = 0;
  let totalReturnAmount = 0;
  let totalDiscountAmount = 0;
  let totalGrossSales = 0;
  let stockoutHealthyCount = 0;
  let stockoutAtRiskCount = 0;

  records.forEach((r) => {
    totalNetSales += r.netSales;
    totalTargetSales += r.targetSales;
    totalTransactions += r.transactions;
    totalReturnAmount += r.returnAmount;
    totalDiscountAmount += r.discountAmount;
    totalGrossSales += r.grossSales;

    if (r.stockoutIndicator === "At Risk") {
      stockoutAtRiskCount++;
    } else {
      stockoutHealthyCount++;
    }
  });

  const targetAchievement = totalTargetSales > 0 ? (totalNetSales / totalTargetSales) * 100 : 0;
  const averageTransactionValue = totalTransactions > 0 ? totalNetSales / totalTransactions : 0;
  const returnRate = totalNetSales > 0 ? (totalReturnAmount / totalNetSales) * 100 : 0;
  const discountRate = totalGrossSales > 0 ? (totalDiscountAmount / totalGrossSales) * 100 : 0;

  return {
    totalNetSales,
    totalTargetSales,
    targetAchievement,
    averageTransactionValue,
    returnRate,
    discountRate,
    totalTransactions,
    totalReturnAmount,
    totalDiscountAmount,
    totalGrossSales,
    stockoutHealthyCount,
    stockoutAtRiskCount,
  };
}

export function calculateInsights(records: JoinedSalesRecord[]): InsightSummary {
  if (records.length === 0) {
    return {
      bestPerformingRegion: "N/A",
      bestPerformingRegionSales: 0,
      worstPerformingRegion: "N/A",
      worstPerformingRegionSales: 0,
      storesBelowTarget: [],
      categoriesWithHighestReturnRate: [],
      overallStockoutRisk: "No data",
      atRiskPercentage: 0,
      recommendations: [],
    };
  }

  // Region performance
  const regionSalesMap = new Map<string, number>();
  records.forEach((r) => {
    const cur = regionSalesMap.get(r.region) || 0;
    regionSalesMap.set(r.region, cur + r.netSales);
  });

  let bestRegion = "N/A";
  let bestSales = -1;
  let worstRegion = "N/A";
  let worstSales = Infinity;

  regionSalesMap.forEach((sales, region) => {
    if (sales > bestSales) {
      bestSales = sales;
      bestRegion = region;
    }
    if (sales < worstSales) {
      worstSales = sales;
      worstRegion = region;
    }
  });

  // Stores below target (group by store name to find aggregate store achievement)
  const storeTargetMap = new Map<string, { id: string; name: string; net: number; target: number }>();
  records.forEach((r) => {
    const existing = storeTargetMap.get(r.storeName) || { id: r.storeId, name: r.storeName, net: 0, target: 0 };
    existing.net += r.netSales;
    existing.target += r.targetSales;
    storeTargetMap.set(r.storeName, existing);
  });

  const storesBelowTarget: { storeName: string; achievement: number; storeId: string }[] = [];
  storeTargetMap.forEach((val) => {
    const achievement = val.target > 0 ? (val.net / val.target) * 100 : 0;
    if (achievement < 100) {
      storesBelowTarget.push({
        storeName: val.name,
        achievement,
        storeId: val.id,
      });
    }
  });
  // Sort lowest achievement first
  storesBelowTarget.sort((a, b) => a.achievement - b.achievement);

  // Categories return rates
  const catReturnMap = new Map<string, { net: number; returns: number }>();
  records.forEach((r) => {
    const existing = catReturnMap.get(r.productCategory) || { net: 0, returns: 0 };
    existing.net += r.netSales;
    existing.returns += r.returnAmount;
    catReturnMap.set(r.productCategory, existing);
  });

  const categoriesWithHighestReturnRate: { category: string; returnRate: number }[] = [];
  catReturnMap.forEach((val, category) => {
    const returnRate = val.net > 0 ? (val.returns / val.net) * 100 : 0;
    categoriesWithHighestReturnRate.push({ category, returnRate });
  });
  // Sort highest returns first
  categoriesWithHighestReturnRate.sort((a, b) => b.returnRate - a.returnRate);

  // Stockout Risk
  let stockoutItemsCount = 0;
  records.forEach((r) => {
    if (r.stockoutIndicator === "At Risk") stockoutItemsCount++;
  });
  const atRiskPercentage = (stockoutItemsCount / records.length) * 100;
  
  let overallStockoutRisk = "Low";
  if (atRiskPercentage > 15) overallStockoutRisk = "High";
  else if (atRiskPercentage > 5) overallStockoutRisk = "Moderate";

  const stockoutRiskDesc = `${overallStockoutRisk} (${atRiskPercentage.toFixed(1)}% of category-week lines experienced a stockout)`;

  // Generate dynamic actionable recommendations
  const recommendations: string[] = [];

  if (bestRegion !== "N/A") {
    recommendations.push(
      `Leverage the successful commercial playbook of **${bestRegion}** region ($${(bestSales / 1000).toFixed(0)}k sales) to boost sales in other territories, particularly **${worstRegion}** which is lagging behind.`
    );
  }

  if (storesBelowTarget.length > 0) {
    const bottomStore = storesBelowTarget[0];
    recommendations.push(
      `Conduct an operational review for **${bottomStore.storeName}** (${bottomStore.storeId}), currently performing at only **${bottomStore.achievement.toFixed(1)}%** of its target sales.`
    );
  }

  const topReturnedCategory = categoriesWithHighestReturnRate[0];
  if (topReturnedCategory && topReturnedCategory.returnRate > 5) {
    recommendations.push(
      `Investigate supply chain quality and size-mapping accuracy for **${topReturnedCategory.category}** due to an elevated return rate of **${topReturnedCategory.returnRate.toFixed(1)}%**.`
    );
  }

  if (atRiskPercentage > 10) {
    recommendations.push(
      `Implement predictive safety stock guidelines immediately to address high stockout incidence (${atRiskPercentage.toFixed(1)}% lines at risk), prioritizing high-sales categories.`
    );
  } else {
    recommendations.push(
      `Maintain current optimal supply chain practices since stockout rates are low (${atRiskPercentage.toFixed(1)}% lines at risk).`
    );
  }

  // Add category specific recommendation
  const electroStats = catReturnMap.get("Electronics");
  if (electroStats && electroStats.net > 0) {
    const electroDiscount = records
      .filter((r) => r.productCategory === "Electronics")
      .reduce((sum, r) => sum + r.discountAmount, 0);
    const electroGross = records
      .filter((r) => r.productCategory === "Electronics")
      .reduce((sum, r) => sum + r.grossSales, 0);
    const electroDiscountRate = electroGross > 0 ? (electroDiscount / electroGross) * 100 : 0;
    
    if (electroDiscountRate > 10) {
      recommendations.push(
        `Review markdown strategies on Electronics. Promotional discounts are high at **${electroDiscountRate.toFixed(1)}%** of gross sales, which may be diluting margin unnecessarily.`
      );
    }
  }

  return {
    bestPerformingRegion: bestRegion,
    bestPerformingRegionSales: bestSales,
    worstPerformingRegion: worstRegion,
    worstPerformingRegionSales: worstSales,
    storesBelowTarget,
    categoriesWithHighestReturnRate,
    overallStockoutRisk: stockoutRiskDesc,
    atRiskPercentage,
    recommendations,
  };
}

export function downloadCSV(records: JoinedSalesRecord[]) {
  if (records.length === 0) return;

  const headers = [
    "Store_ID",
    "Store_Name",
    "Region",
    "City",
    "Store_Format",
    "Week",
    "Product_Category",
    "Net_Sales",
    "Target_Sales",
    "Target_Achievement_Pct",
    "Transactions",
    "Average_Transaction_Value",
    "Return_Amount",
    "Return_Rate_Pct",
    "Discount_Amount",
    "Discount_Rate_Pct",
    "Gross_Sales",
    "Stockout_Incidents",
    "Stockout_Status"
  ];

  const csvRows = [headers.join(",")];

  records.forEach((r) => {
    const values = [
      `"${r.storeId}"`,
      `"${r.storeName.replace(/"/g, '""')}"`,
      `"${r.region}"`,
      `"${r.city}"`,
      `"${r.storeFormat}"`,
      `"${r.week}"`,
      `"${r.productCategory}"`,
      r.netSales.toFixed(2),
      r.targetSales.toFixed(2),
      r.targetAchievement.toFixed(2),
      r.transactions,
      r.averageTransactionValue.toFixed(2),
      r.returnAmount.toFixed(2),
      r.returnRate.toFixed(2),
      r.discountAmount.toFixed(2),
      r.discountRate.toFixed(2),
      r.grossSales.toFixed(2),
      r.stockout,
      `"${r.stockoutIndicator}"`
    ];
    csvRows.push(values.join(","));
  });

  const csvContent = "data:text/csv;charset=utf-8," + csvRows.join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", "retail_sales_intelligence_export.csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function downloadXlsxTemplate(data: any[], fileName: string) {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");
  const wbout = XLSX.write(workbook, { bookType: "xlsx", type: "binary" });

  function s2ab(s: string) {
    const buf = new ArrayBuffer(s.length);
    const view = new Uint8Array(buf);
    for (let i = 0; i < s.length; i++) view[i] = s.charCodeAt(i) & 0xff;
    return buf;
  }

  const blob = new Blob([s2ab(wbout)], { type: "application/octet-stream" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}
