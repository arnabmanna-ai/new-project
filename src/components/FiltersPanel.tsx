/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { DashboardFilters, JoinedSalesRecord } from "../types";
import { Filter, RotateCcw, ChevronDown, ChevronUp, Search } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface FiltersPanelProps {
  availableFilters: DashboardFilters;
  selectedFilters: {
    weeks: string[];
    regions: string[];
    stores: string[];
    cities: string[];
    storeFormats: string[];
    productCategories: string[];
  };
  onChange: (filters: {
    weeks: string[];
    regions: string[];
    stores: string[];
    cities: string[];
    storeFormats: string[];
    productCategories: string[];
  }) => void;
  totalRecords: number;
  filteredCount: number;
}

export default function FiltersPanel({
  availableFilters,
  selectedFilters,
  onChange,
  totalRecords,
  filteredCount,
}: FiltersPanelProps) {
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [storeSearch, setStoreSearch] = useState("");

  const handleToggleSelect = (
    category: keyof typeof selectedFilters,
    value: string
  ) => {
    const current = selectedFilters[category];
    const updated = current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value];
    onChange({
      ...selectedFilters,
      [category]: updated,
    });
  };

  const handleSelectAll = (category: keyof typeof selectedFilters) => {
    onChange({
      ...selectedFilters,
      [category]: [], // Empty list signifies "All"
    });
  };

  const resetAll = () => {
    setStoreSearch("");
    setActiveDropdown(null);
    onChange({
      weeks: [],
      regions: [],
      stores: [],
      cities: [],
      storeFormats: [],
      productCategories: [],
    });
  };

  // Helper to render a compact side-by-side dropdown filter
  const renderFilterDropdown = (
    label: string,
    category: keyof typeof selectedFilters,
    items: string[],
    isStoreFilter = false
  ) => {
    const selected = selectedFilters[category];
    const isAll = selected.length === 0;
    
    let buttonText = "All";
    if (!isAll) {
      if (selected.length === 1) {
        buttonText = selected[0];
      } else {
        buttonText = `${selected.length} Selected`;
      }
    }

    const isOpen = activeDropdown === category;

    // Filter list if it's the store filter
    const listToRender = isStoreFilter
      ? items.filter((item) => item.toLowerCase().includes(storeSearch.toLowerCase()))
      : items;

    return (
      <div className="flex flex-col gap-1.5 relative w-full" id={`filter-group-${category}`}>
        <label className="text-[9px] font-extrabold text-[#7E7970] uppercase tracking-widest">
          {label}
        </label>
        
        {/* Dropdown Toggle Button */}
        <button
          onClick={() => {
            setActiveDropdown(isOpen ? null : category);
            if (isStoreFilter) {
              setStoreSearch(""); // Reset search when toggling
            }
          }}
          className={`w-full flex items-center justify-between px-3 py-2 bg-white border text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer rounded-none h-9 relative z-30 ${
            isOpen 
              ? "border-[#1A1A1A] bg-[#F8F7F4] ring-1 ring-[#1A1A1A]" 
              : isAll 
                ? "border-[#E5E1DA] text-[#1A1A1A] hover:bg-[#F8F7F4]/50" 
                : "border-[#1A1A1A] text-[#1A1A1A] bg-[#F4F6F0]/50"
          }`}
          id={`btn-dropdown-${category}`}
        >
          <span className="truncate pr-1">
            {buttonText}
          </span>
          <ChevronDown className={`h-3.5 w-3.5 text-[#7E7970] shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180 text-[#1A1A1A]" : ""}`} />
        </button>

        {/* Floating Options list */}
        {isOpen && (
          <div 
            className="absolute top-[52px] left-0 bg-white border border-[#1A1A1A] shadow-lg z-30 p-1.5 flex flex-col gap-1 w-full min-w-[180px] lg:min-w-[200px]"
            onClick={(e) => e.stopPropagation()} // Prevent close when clicking inside
            id={`options-${category}`}
          >
            {isStoreFilter && (
              <div className="p-1 border-b border-[#E5E1DA] mb-1">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search stores..."
                    value={storeSearch}
                    onChange={(e) => setStoreSearch(e.target.value)}
                    className="w-full pl-7 pr-2 py-1.5 text-[10px] bg-[#F8F7F4] border border-[#E5E1DA] focus:outline-hidden focus:ring-1 focus:ring-[#1A1A1A] focus:bg-white text-[#1A1A1A] uppercase tracking-wider font-bold"
                  />
                  <Search className="absolute left-2 top-2 h-3 w-3 text-[#7E7970]" />
                </div>
              </div>
            )}

            {/* "All" selection helper */}
            <button
              onClick={() => {
                handleSelectAll(category);
                if (!isStoreFilter) {
                  setActiveDropdown(null);
                }
              }}
              className={`w-full text-left px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-between ${
                isAll 
                  ? "bg-[#1A1A1A] text-white" 
                  : "hover:bg-[#F8F7F4] text-[#1A1A1A]"
              }`}
            >
              <span>All</span>
              {isAll && <span className="w-1.5 h-1.5 bg-white" />}
            </button>

            {/* Scrollable list content */}
            <div className="flex flex-col gap-0.5 overflow-y-auto max-h-44">
              {listToRender.map((item) => {
                const isSelected = selected.includes(item);
                return (
                  <button
                    key={item}
                    onClick={() => {
                      handleToggleSelect(category, item);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-between ${
                      isSelected 
                        ? "bg-[#F4F6F0] text-[#1A1A1A] font-extrabold border-l-2 border-[#1A1A1A] pl-2" 
                        : "hover:bg-[#F8F7F4]/60 text-[#1A1A1A]/80"
                    }`}
                  >
                    <span className="truncate">{item}</span>
                    {isSelected && <span className="w-1.5 h-1.5 bg-[#1A1A1A]" />}
                  </button>
                );
              })}
              {listToRender.length === 0 && (
                <span className="text-[9px] text-[#7E7970] py-3 text-center font-bold uppercase tracking-widest">No match found</span>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  // Filter store list for rendering checks
  const filteredStoreList = availableFilters.stores;

  return (
    <div className="bg-white border border-[#E5E1DA] rounded-none relative" id="filters-panel">
      {/* Click-away backdrop overlay */}
      {activeDropdown && (
        <div 
          className="fixed inset-0 z-20 cursor-default bg-transparent" 
          onClick={() => setActiveDropdown(null)} 
        />
      )}

      <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E1DA]">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 bg-[#F8F7F4] border border-[#E5E1DA] rounded-none text-[#1A1A1A]">
            <Filter className="h-3.5 w-3.5" />
          </div>
          <div>
            <h2 className="text-xs uppercase font-bold tracking-widest text-[#1A1A1A]">Control Panel</h2>
            <p className="text-[10px] uppercase tracking-widest text-[#7E7970] mt-0.5">
              Showing {filteredCount.toLocaleString()} of {totalRecords.toLocaleString()} rows
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {(selectedFilters.weeks.length > 0 ||
            selectedFilters.regions.length > 0 ||
            selectedFilters.stores.length > 0 ||
            selectedFilters.cities.length > 0 ||
            selectedFilters.storeFormats.length > 0 ||
            selectedFilters.productCategories.length > 0 ||
            storeSearch !== "") && (
            <button
              onClick={resetAll}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-rose-700 hover:bg-rose-50 border border-transparent rounded-none transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Grid of Side-by-Side dropdowns */}
      <div className="p-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 border-b border-[#E5E1DA]">
        {renderFilterDropdown("Week", "weeks", availableFilters.weeks)}
        {renderFilterDropdown("Region", "regions", availableFilters.regions)}
        {renderFilterDropdown("City", "cities", availableFilters.cities)}
        {renderFilterDropdown("Format", "storeFormats", availableFilters.storeFormats)}
        {renderFilterDropdown("Category", "productCategories", availableFilters.productCategories)}
        {renderFilterDropdown("Store", "stores", availableFilters.stores, true)}
      </div>

      {/* Quick Summary Pill Section */}
      <div className="bg-[#F8F7F4]/60 px-6 py-3 flex flex-wrap gap-2 items-center text-xs text-[#7E7970]">
        <span className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]">Active Filters:</span>
        {Object.keys(selectedFilters).every(
          (k) => selectedFilters[k as keyof typeof selectedFilters].length === 0
        ) ? (
          <span className="bg-white border border-[#E5E1DA] text-[#7E7970] px-3 py-1 rounded-none text-[10px] uppercase font-bold tracking-wider">
            None (All Records Loaded)
          </span>
        ) : (
          Object.entries(selectedFilters).map(([key, list]) => {
            if (list.length === 0) return null;
            const label = key.replace(/([A-Z])/g, " $1");
            return (
              <div
                key={key}
                className="bg-white border border-[#E5E1DA] text-[#1A1A1A] px-3 py-1 rounded-none text-[10px] uppercase font-bold tracking-wider flex items-center gap-1.5 shadow-none"
              >
                <span className="text-[#7E7970]">{label}:</span>
                <span>
                  {list.length > 2
                    ? `${list.slice(0, 2).join(", ")} (+${list.length - 2})`
                    : list.join(", ")}
                </span>
                <button
                  onClick={() => handleSelectAll(key as any)}
                  className="text-red-600 hover:text-red-800 font-bold ml-1.5 cursor-pointer text-xs"
                >
                  ×
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
