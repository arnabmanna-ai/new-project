/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import {
  JoinedSalesRecord,
  DashboardFilters,
  RetailSalesRaw,
  StoreMasterRaw,
} from "./types";
import {
  parseExcelOrCsv,
  processRetailSales,
  processStoreMaster,
  joinDatasets,
  generateSampleStoreMaster,
  generateSampleRetailWeeklySales,
  calculateKPIs,
  calculateInsights,
  downloadCSV,
  downloadXlsxTemplate,
} from "./utils/dataParser";
import KPICards from "./components/KPICards";
import FiltersPanel from "./components/FiltersPanel";
import DashboardCharts from "./components/DashboardCharts";
import BusinessInsights from "./components/BusinessInsights";
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  Download,
  Database,
  LayoutDashboard,
  FileDown,
  Info,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  // Upload States
  const [salesFile, setSalesFile] = useState<File | null>(null);
  const [masterFile, setMasterFile] = useState<File | null>(null);
  
  const [rawSales, setRawSales] = useState<RetailSalesRaw[] | null>(null);
  const [rawMaster, setRawMaster] = useState<StoreMasterRaw[] | null>(null);

  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Active filters state (empty array means "All")
  const [filters, setFilters] = useState({
    weeks: [] as string[],
    regions: [] as string[],
    stores: [] as string[],
    cities: [] as string[],
    storeFormats: [] as string[],
    productCategories: [] as string[],
  });

  // Load sample/demo data helper
  const handleLoadDemoData = () => {
    setIsLoading(true);
    setUploadError(null);
    
    // Simulate slight loader for smooth UX
    setTimeout(() => {
      const demoMaster = generateSampleStoreMaster();
      const demoSales = generateSampleRetailWeeklySales();

      setRawMaster(demoMaster);
      setRawSales(demoSales);
      setSalesFile({ name: "retail_weekly_sales_DEMO.xlsx" } as File);
      setMasterFile({ name: "store_master_DEMO.xlsx" } as File);
      setIsLoading(false);
    }, 4500);
  };

  // Helper to identify dataset type by inspecting column headers of first row
  const identifyDatasetType = (rows: any[]): "sales" | "master" | "unknown" => {
    if (!rows || rows.length === 0) return "unknown";
    const firstRow = rows[0];
    const keys = Object.keys(firstRow).map((k) =>
      k.toLowerCase().replace(/[^a-z0-9]/g, "")
    );
    
    const hasWeek = keys.some((k) => k.includes("week"));
    const hasNetSales = keys.some(
      (k) => k.includes("netsales") || k === "sales" || k === "net"
    );
    const hasRegion = keys.some(
      (k) => k.includes("region") || k.includes("storeregion")
    );
    const hasStoreName = keys.some((k) => k.includes("storename") || k === "name");

    if (hasWeek || hasNetSales) {
      return "sales";
    }
    if (hasRegion || hasStoreName) {
      return "master";
    }
    return "unknown";
  };

  // Unified Multi-File Processing Routine
  const processFiles = async (files: FileList | File[] | null) => {
    if (!files || files.length === 0) return;
    setIsLoading(true);
    setUploadError(null);

    const fileList = Array.from(files);
    let parsedAny = false;
    const errors: string[] = [];

    for (const file of fileList) {
      try {
        const jsonRows = await parseExcelOrCsv(file);
        const type = identifyDatasetType(jsonRows);

        if (type === "sales") {
          const parsedSales = processRetailSales(jsonRows);
          if (parsedSales.length === 0) {
            errors.push(`"${file.name}": No valid data rows found inside the weekly sales sheet.`);
          } else {
            setRawSales(parsedSales);
            setSalesFile(file);
            parsedAny = true;
          }
        } else if (type === "master") {
          const parsedMaster = processStoreMaster(jsonRows);
          if (parsedMaster.length === 0) {
            errors.push(`"${file.name}": No valid store records found inside the store master catalog.`);
          } else {
            setRawMaster(parsedMaster);
            setMasterFile(file);
            parsedAny = true;
          }
        } else {
          errors.push(
            `"${file.name}": Could not identify file structure. Please ensure columns match either Sales Matrix or Store Master templates.`
          );
        }
      } catch (err: any) {
        errors.push(`"${file.name}": ${err.message || "Failed to parse spreadsheet."}`);
      }
    }

    if (errors.length > 0) {
      setUploadError(errors.join(" | "));
    }
    setIsLoading(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processFiles(e.target.files);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files) {
      processFiles(e.dataTransfer.files);
    }
  };

  // Download exact Excel templates
  const handleDownloadSalesTemplate = () => {
    const sampleSales = generateSampleRetailWeeklySales().slice(0, 5).map((r) => ({
      "Store_ID": r.storeId,
      "Week": r.week,
      "Product_Category": r.productCategory,
      "Net_Sales": r.netSales,
      "Target_Sales": r.targetSales,
      "Transactions": r.transactions,
      "Return_Amount": r.returnAmount,
      "Discount_Amount": r.discountAmount,
      "Gross_Sales": r.grossSales,
      "Stockout": r.stockout,
    }));
    downloadXlsxTemplate(sampleSales, "retail_weekly_sales.xlsx");
  };

  const handleDownloadMasterTemplate = () => {
    const sampleMaster = generateSampleStoreMaster().slice(0, 5).map((r) => ({
      "Store_ID": r.storeId,
      "Store_Name": r.storeName,
      "Region": r.region,
      "City": r.city,
      "Store_Format": r.storeFormat,
    }));
    downloadXlsxTemplate(sampleMaster, "store_master.xlsx");
  };

  const handleResetData = () => {
    setSalesFile(null);
    setMasterFile(null);
    setRawSales(null);
    setRawMaster(null);
    setUploadError(null);
    setDragActive(false);
    setFilters({
      weeks: [],
      regions: [],
      stores: [],
      cities: [],
      storeFormats: [],
      productCategories: [],
    });
  };

  // 1. Join Datasets
  const joinedRecords = useMemo(() => {
    if (!rawSales || !rawMaster) return [];
    return joinDatasets(rawSales, rawMaster);
  }, [rawSales, rawMaster]);

  // 2. Compute Unique Values for Filter Dropdowns
  const availableFilters = useMemo<DashboardFilters>(() => {
    if (joinedRecords.length === 0) {
      return {
        weeks: [],
        regions: [],
        stores: [],
        cities: [],
        storeFormats: [],
        productCategories: [],
      };
    }

    const weeks = new Set<string>();
    const regions = new Set<string>();
    const stores = new Set<string>();
    const cities = new Set<string>();
    const storeFormats = new Set<string>();
    const productCategories = new Set<string>();

    joinedRecords.forEach((r) => {
      if (r.week) weeks.add(r.week);
      if (r.region) regions.add(r.region);
      if (r.storeName) stores.add(r.storeName);
      if (r.city) cities.add(r.city);
      if (r.storeFormat) storeFormats.add(r.storeFormat);
      if (r.productCategory) productCategories.add(r.productCategory);
    });

    // Helper to naturally sort weeks
    const sortWeeks = (arr: string[]) =>
      arr.sort((a, b) => {
        const aNum = parseInt(a.replace(/[^0-9]/g, "")) || 0;
        const bNum = parseInt(b.replace(/[^0-9]/g, "")) || 0;
        return aNum - bNum;
      });

    return {
      weeks: sortWeeks(Array.from(weeks)),
      regions: Array.from(regions).sort(),
      stores: Array.from(stores).sort(),
      cities: Array.from(cities).sort(),
      storeFormats: Array.from(storeFormats).sort(),
      productCategories: Array.from(productCategories).sort(),
    };
  }, [joinedRecords]);

  // 3. Filter Records
  const filteredRecords = useMemo(() => {
    return joinedRecords.filter((r) => {
      if (filters.weeks.length > 0 && !filters.weeks.includes(r.week)) return false;
      if (filters.regions.length > 0 && !filters.regions.includes(r.region)) return false;
      if (filters.stores.length > 0 && !filters.stores.includes(r.storeName)) return false;
      if (filters.cities.length > 0 && !filters.cities.includes(r.city)) return false;
      if (filters.storeFormats.length > 0 && !filters.storeFormats.includes(r.storeFormat)) return false;
      if (filters.productCategories.length > 0 && !filters.productCategories.includes(r.productCategory)) return false;
      return true;
    });
  }, [joinedRecords, filters]);

  // 4. Compute KPIs
  const kpiStats = useMemo(() => {
    return calculateKPIs(filteredRecords);
  }, [filteredRecords]);

  // 5. Compute Executive Insights
  const insights = useMemo(() => {
    return calculateInsights(filteredRecords);
  }, [filteredRecords]);

  const hasData = rawSales !== null && rawMaster !== null;

  return (
    <div className="min-h-screen bg-[#FDFCFB] text-[#1A1A1A] font-sans antialiased" id="app-root">
      {/* Dynamic Global Loader Overlay */}
      <AnimatePresence>
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#1A1A1A]/80 backdrop-blur-xs z-50 flex flex-col items-center justify-center text-[#FDFCFB]"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
              className="w-12 h-12 border-2 border-[#E5E1DA] border-t-[#1A1A1A] rounded-none mb-4"
            />
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#E5E1DA]">
              Analyzing Spreadsheets & Standardizing Store Tables...
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Corporate Dashboard Header */}
      <header className="bg-[#FDFCFB] border-b border-[#E5E1DA] sticky top-0 z-40" id="main-header">
        <div className="max-w-[1600px] mx-auto px-6 py-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#1A1A1A] text-white rounded-none">
              <LayoutDashboard className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#1A1A1A] font-serif uppercase">
                Retail Sales Intelligence
              </h1>
              <p className="text-[10px] uppercase tracking-widest text-[#7E7970] font-bold mt-0.5">
                Unified Store Performance & Weekly Inventory Analytics
              </p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2.5">
            {hasData && (
              <>
                {/* Visual Status Badges */}
                <div className="hidden lg:flex items-center gap-1.5 bg-[#F8F7F4] border border-[#E5E1DA] px-3 py-1.5 rounded-none text-[10px] font-bold uppercase tracking-wider text-[#7E7970]">
                  <Database className="h-3.5 w-3.5 text-[#1A1A1A]" />
                  <span>
                    Sales: {rawSales?.length.toLocaleString()} rows | Stores: {rawMaster?.length}
                  </span>
                </div>

                {/* CSV Download Trigger */}
                <button
                  onClick={() => downloadCSV(filteredRecords)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-[#1A1A1A] hover:bg-[#2A2A2A] text-white rounded-none text-[10px] font-bold uppercase tracking-wider transition-all shadow-none cursor-pointer"
                  id="btn-export-csv"
                >
                  <FileDown className="h-4 w-4" />
                  Export Filtered CSV
                </button>

                <button
                  onClick={handleResetData}
                  className="px-3.5 py-2 bg-white hover:bg-[#F8F7F4] text-[#1A1A1A] border border-[#E5E1DA] rounded-none text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
                  id="btn-reset-data"
                >
                  Reset Sources
                </button>
              </>
            )}

            {!hasData && (
              <button
                onClick={handleLoadDemoData}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-[#1A1A1A] hover:bg-[#2A2A2A] text-white rounded-none text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                id="btn-load-demo-header"
              >
                <Sparkles className="h-4 w-4" />
                Quick Launch (Demo Data)
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-[1600px] mx-auto p-6 space-y-6">
        
        {/* State A: Landing Screen when datasets are NOT yet loaded */}
        {!hasData ? (
          <div className="max-w-4xl mx-auto py-8 space-y-8" id="landing-screen">
            
            {/* Title card */}
            <div className="text-center space-y-3 max-w-2xl mx-auto">
              <span className="text-[10px] font-bold bg-[#F8F7F4] text-[#1A1A1A] border border-[#E5E1DA] px-3 py-1 rounded-none uppercase tracking-widest">
                Retail Intelligence Matrix
              </span>
              <h2 className="text-4xl font-normal text-[#1A1A1A] font-serif tracking-tight">
                Analyze Sales Performance Instantly
              </h2>
              <p className="text-xs text-[#7E7970] leading-relaxed uppercase tracking-wider">
                Upload your retail sales matrices and store catalogs. The engine automatically standardizes formats, joins stores with corresponding regions, calculates targets, and extracts business intelligence.
              </p>
            </div>

            {/* Quick Template Download bar */}
            <div className="bg-[#F8F7F4] rounded-none p-5 border border-[#E5E1DA] flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-[#1A1A1A]">
              <div className="flex items-start gap-3">
                <Info className="h-4 w-4 text-[#7E7970] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[#1A1A1A] uppercase tracking-wider text-[11px]">Need sample formatting templates?</p>
                  <p className="text-[#7E7970] mt-0.5">Download clean spreadsheet templates pre-filled with correctly aligned schema structures.</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleDownloadSalesTemplate}
                  className="flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-[#F8F7F4] text-[#1A1A1A] border border-[#E5E1DA] rounded-none text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  Sales Matrix
                </button>
                <button
                  onClick={handleDownloadMasterTemplate}
                  className="flex items-center gap-1 px-3 py-1.5 bg-white hover:bg-[#F8F7F4] text-[#1A1A1A] border border-[#E5E1DA] rounded-none text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  Store Master
                </button>
              </div>
            </div>

            {/* Unified Upload dropzone interface */}
            <div className="max-w-xl mx-auto">
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                className={`bg-white p-10 border border-dashed rounded-none flex flex-col items-center justify-center text-center transition-all relative group cursor-pointer min-h-[220px] ${
                  dragActive
                    ? "border-[#1A1A1A] bg-[#F8F7F4]"
                    : "border-[#7E7970] hover:border-[#1A1A1A] hover:bg-[#F8F7F4]/40"
                }`}
                id="unified-dropzone"
              >
                {/* Hidden File Input */}
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileChange}
                  multiple
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  id="unified-file-input"
                />

                <UploadCloud className={`h-10 w-10 text-[#7E7970] mb-4 transition-transform ${dragActive ? "scale-110 text-[#1A1A1A]" : "group-hover:scale-105"}`} />
                
                <h4 className="text-xs font-bold text-[#1A1A1A] uppercase tracking-widest">
                  {dragActive ? "Drop the files here" : "Drag & Drop Datasets"}
                </h4>
                <p className="text-[10px] text-[#7E7970] max-w-[340px] mt-2 mb-4 uppercase tracking-wider leading-relaxed">
                  Select or drop your <span className="font-bold text-[#1A1A1A]">weekly sales matrix</span> and <span className="font-bold text-[#1A1A1A]">store master</span> sheets. You can upload multiple files at once.
                </p>
                
                <span className="px-4 py-2 bg-[#1A1A1A] hover:bg-[#2A2A2A] text-white text-[10px] font-bold uppercase tracking-widest transition-all">
                  Browse Files
                </span>
              </div>

              {/* Status checklist of required files */}
              <div className="mt-6 border border-[#E5E1DA] bg-[#F8F7F4]/40 p-5 space-y-4">
                <h5 className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A] border-b border-[#E5E1DA] pb-2">
                  Dataset Compilation Status
                </h5>
                
                {uploadError && (
                  <div className="flex items-start gap-2 text-[10px] uppercase font-bold tracking-wider text-rose-800 bg-rose-50 border border-rose-200 p-3 rounded-none">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <div className="flex-1 leading-normal">
                      {uploadError}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3.5">
                  {/* Weekly Sales Status */}
                  <div className="flex items-center justify-between py-1 border-b border-[#E5E1DA]/60 last:border-0 pb-2 last:pb-0">
                    <div className="flex items-center gap-2.5">
                      {rawSales ? (
                        <CheckCircle2 className="h-4 w-4 text-[#4F5D48] shrink-0" />
                      ) : (
                        <span className="w-4 h-4 rounded-full border border-[#7E7970]/50 flex items-center justify-center text-[8px] font-bold text-[#7E7970]">1</span>
                      )}
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider block text-[#1A1A1A]">
                          1. Weekly Sales Dataset
                        </span>
                        {rawSales ? (
                          <span className="text-[10px] text-[#4F5D48] font-bold font-mono">
                            ✓ Parsed "{salesFile?.name}" ({rawSales.length.toLocaleString()} rows)
                          </span>
                        ) : (
                          <span className="text-[9px] text-[#7E7970] uppercase tracking-wider block">
                            Missing (e.g. retail_weekly_sales.xlsx)
                          </span>
                        )}
                      </div>
                    </div>
                    {rawSales && (
                      <button
                        onClick={() => {
                          setRawSales(null);
                          setSalesFile(null);
                        }}
                        className="text-[9px] font-bold uppercase tracking-wider text-rose-700 hover:text-rose-900 border border-transparent hover:border-rose-200 px-2 py-1 bg-white cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  {/* Store Master Status */}
                  <div className="flex items-center justify-between py-1 border-b border-[#E5E1DA]/60 last:border-0 pb-2 last:pb-0">
                    <div className="flex items-center gap-2.5">
                      {rawMaster ? (
                        <CheckCircle2 className="h-4 w-4 text-[#4F5D48] shrink-0" />
                      ) : (
                        <span className="w-4 h-4 rounded-full border border-[#7E7970]/50 flex items-center justify-center text-[8px] font-bold text-[#7E7970]">2</span>
                      )}
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider block text-[#1A1A1A]">
                          2. Store Master Dataset
                        </span>
                        {rawMaster ? (
                          <span className="text-[10px] text-[#4F5D48] font-bold font-mono">
                            ✓ Parsed "{masterFile?.name}" ({rawMaster.length} stores)
                          </span>
                        ) : (
                          <span className="text-[9px] text-[#7E7970] uppercase tracking-wider block">
                            Missing (e.g. store_master.xlsx)
                          </span>
                        )}
                      </div>
                    </div>
                    {rawMaster && (
                      <button
                        onClick={() => {
                          setRawMaster(null);
                          setMasterFile(null);
                        }}
                        className="text-[9px] font-bold uppercase tracking-wider text-rose-700 hover:text-rose-900 border border-transparent hover:border-rose-200 px-2 py-1 bg-white cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Big demo CTA below dropzones */}
            <div className="text-center pt-4">
              <p className="text-[10px] uppercase tracking-widest text-[#7E7970] mb-3 font-bold">No spreadsheets on hand? Test the platform right now.</p>
              <button
                onClick={handleLoadDemoData}
                className="inline-flex items-center gap-1.5 px-6 py-3 bg-[#1A1A1A] hover:bg-[#2A2A2A] text-white rounded-none text-[10px] font-bold uppercase tracking-widest transition-all cursor-pointer"
                id="btn-load-demo-footer"
              >
                <Sparkles className="h-4 w-4 animate-bounce" />
                Load Full Live Demo Dataset
              </button>
            </div>

          </div>
        ) : (
          /* State B: Dashboard View once both datasets are ready */
          <div className="space-y-8" id="dashboard-view-wrapper">
            
            {/* Top Row: Five KPI cards */}
            <KPICards stats={kpiStats} />

            {/* Middle Left/Right: Filters and Charts */}
            <FiltersPanel
              availableFilters={availableFilters}
              selectedFilters={filters}
              onChange={setFilters}
              totalRecords={joinedRecords.length}
              filteredCount={filteredRecords.length}
            />

            {/* Charts Grid */}
            {filteredRecords.length > 0 ? (
              <DashboardCharts records={filteredRecords} />
            ) : (
              <div className="bg-white rounded-none border border-[#E5E1DA] py-24 text-center space-y-3 shadow-none">
                <p className="text-xs uppercase font-bold tracking-widest text-[#1A1A1A]">No records matched the filter criteria</p>
                <p className="text-[10px] uppercase tracking-widest text-[#7E7970]">Please adjust your control panel selections to refresh the report.</p>
              </div>
            )}

            {/* Bottom Row: Executive Business Insights */}
            <div className="pt-6 border-t border-[#E5E1DA]">
              <div className="mb-4">
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#1A1A1A] font-serif">Executive Intelligence Analysis</h2>
                <p className="text-[10px] uppercase tracking-widest text-[#7E7970] mt-0.5">Auto-generated performance analysis, risk assessments, and recommendations</p>
              </div>
              <BusinessInsights insights={insights} />
            </div>

          </div>
        )}

      </main>

      {/* Global Dashboard Footer */}
      <footer className="bg-white border-t border-[#E5E1DA] mt-16 py-8 px-6 text-center text-[10px] uppercase tracking-widest text-[#7E7970] font-bold">
        <p>© 2026 Retail Sales Intelligence Dashboard. Built in accordance with corporate analytics and supply chain standards.</p>
      </footer>
    </div>
  );
}
