import React, { useEffect, useState, useCallback, useMemo } from "react";
import dayjs from "dayjs";
import { Link } from "react-router-dom";
import {
  CalendarIcon,
  UserGroupIcon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationCircleIcon,
  ArrowPathIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
  BuildingStorefrontIcon,
  ArrowDownTrayIcon,
  FunnelIcon,
  MapPinIcon,
  PhoneIcon,
  EnvelopeIcon,
  EyeIcon,
  ArrowRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from "@heroicons/react/24/outline";
import {
  FaStar,
  FaExclamationTriangle,
  FaHistory,
  FaFileExcel,
  FaExternalLinkAlt,
} from "react-icons/fa";
import { filterAudits } from "../../API/audits";
import { filterAuditsV2 } from "../../API/auditV2";
import { useAuth } from "../../context/AuthProvider";
import Loader from "../Loader";
import { formatTime, calculateDuration, formatDuration } from "../../utils/tool";
import { getProducts } from "../../API/settings";
import { getAllShops } from "../../API/shop";
import { getAllEmployees } from "../../API/employee";
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";

const STORAGE_KEY = "reports_filters";

const getSavedFilters = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
};

const Reports = () => {
  const saved = getSavedFilters();
  const [filteredAudits, setFilteredAudits] = useState([]);
  const [fromDate, setFromDate] = useState(saved.fromDate || "");
  const [toDate, setToDate] = useState(saved.toDate || "");
  const [shopFilter, setShopFilter] = useState(saved.shopFilter || "");
  const [employeeFilter, setEmployeeFilter] = useState(saved.employeeFilter || "");
  const [districtFilter, setdistrictFilter] = useState(saved.districtFilter || "");
  const [statusFilter, setStatusFilter] = useState(saved.statusFilter || "");
  const [minRating, setMinRating] = useState(saved.minRating || "");
  const [maxRating, setMaxRating] = useState(saved.maxRating || "");
  const [filterLoading, setFilterLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(saved.currentPage || 1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;

  const [allShops, setAllShops] = useState([]);
  const [allEmployees, setAllEmployees] = useState([]);

  const { user } = useAuth();

  const [showOldAudits, setShowOldAudits] = useState(saved.showOldAudits || false);
  const [isFilterOpen, setIsFilterOpen] = useState(true);

  // Compute metrics from current page audits
  const metrics = useMemo(() => {
    let completed = 0;
    let inProgress = 0;
    let pending = 0;
    let scoreSum = 0;
    let scoreCount = 0;
    let criticalCount = 0;

    filteredAudits.forEach((a) => {
      const s = (a.status || "").toLowerCase();
      if (s === "completed" || s === "approved") {
        completed++;
      } else if (s === "in progress") {
        inProgress++;
      } else {
        pending++;
      }

      const rating = a.overallRating ?? a.rating;
      if (rating !== null && rating !== undefined && (s === "completed" || s === "approved")) {
        scoreSum += Number(rating);
        scoreCount++;
        if (Number(rating) < 3.0 || (a.finalPercentage !== undefined && a.finalPercentage < 60)) {
          criticalCount++;
        }
      }
    });

    const avgRating = scoreCount > 0 ? (scoreSum / scoreCount).toFixed(1) : "—";
    const avgPercentage = scoreCount > 0 ? Math.round((scoreSum / (scoreCount * 5)) * 100) : 0;

    return {
      total: totalItems || filteredAudits.length,
      completed,
      inProgress,
      pending,
      avgRating,
      avgPercentage,
      criticalCount,
    };
  }, [filteredAudits, totalItems]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (fromDate) count++;
    if (toDate) count++;
    if (shopFilter) count++;
    if (employeeFilter) count++;
    if (districtFilter) count++;
    if (statusFilter) count++;
    if (minRating) count++;
    if (maxRating) count++;
    return count;
  }, [fromDate, toDate, shopFilter, employeeFilter, districtFilter, statusFilter, minRating, maxRating]);

  // Save filters to localStorage whenever they change
  useEffect(() => {
    const filters = { fromDate, toDate, shopFilter, employeeFilter, districtFilter, statusFilter, minRating, maxRating, currentPage, showOldAudits };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
  }, [fromDate, toDate, shopFilter, employeeFilter, districtFilter, statusFilter, minRating, maxRating, currentPage, showOldAudits]);

  // Fetch shops and employees on mount
  useEffect(() => {
    getAllShops().then((res) => setAllShops(res.data || [])).catch(() => { });
    getAllEmployees().then((res) => setAllEmployees(res.data || [])).catch(() => { });
    applyBackendFilter();
  }, []);

  const applyBackendFilter = useCallback(async (overrides = {}) => {
    setFilterLoading(true);
    try {
      const filterData = {
        startDate: fromDate || undefined,
        endDate: toDate || undefined,
        auditor: employeeFilter || undefined,
        shop: shopFilter || undefined,
        status: statusFilter || undefined,
        minRating: minRating || undefined,
        maxRating: maxRating || undefined,
        district: districtFilter || undefined,
        page: currentPage,
        limit: itemsPerPage,
        ...overrides,
      };

      // Clean undefined values
      Object.keys(filterData).forEach(
        (key) => filterData[key] === undefined && delete filterData[key]
      );

      const response = showOldAudits ? await filterAudits(filterData) : await filterAuditsV2(filterData);
      setFilteredAudits(response.data.audits || []);
      setTotalPages(response.data.pagination?.totalPages || 1);
      setTotalItems(response.data.pagination?.totalItems || 0);
    } catch (err) {
      console.error("Filter error:", err);
      setFilteredAudits([]);
      setTotalPages(1);
      setTotalItems(0);
    } finally {
      setFilterLoading(false);
    }
  }, [fromDate, toDate, employeeFilter, shopFilter, statusFilter, minRating, maxRating, districtFilter, currentPage, showOldAudits]);

  // Refetch when showOldAudits changes
  useEffect(() => {
    applyBackendFilter();
  }, [showOldAudits]);

  const resetFilters = () => {
    setFromDate("");
    setToDate("");
    setShopFilter("");
    setEmployeeFilter("");
    setdistrictFilter("");
    setStatusFilter("");
    setMinRating("");
    setMaxRating("");
    setCurrentPage(1);
    localStorage.removeItem(STORAGE_KEY);
    // Pass empty overrides to avoid stale state
    applyBackendFilter({
      startDate: undefined,
      endDate: undefined,
      auditor: undefined,
      shop: undefined,
      status: undefined,
      minRating: undefined,
      maxRating: undefined,
      district: undefined,
      page: 1,
    });
  };

  const handleApply = () => {
    setCurrentPage(1);
    applyBackendFilter({ page: 1 });
  };

  const exportToExcel = async () => {
    setExportLoading(true);
    try {
      const filterData = {
        startDate: fromDate || undefined,
        endDate: toDate || undefined,
        auditor: employeeFilter || undefined,
        shop: shopFilter || undefined,
        status: statusFilter || undefined,
        minRating: minRating || undefined,
        maxRating: maxRating || undefined,
        district: districtFilter || undefined,
        page: 1,
        limit: 10000,
      };

      Object.keys(filterData).forEach(
        (key) => filterData[key] === undefined && delete filterData[key]
      );

      const response = showOldAudits ? await filterAudits(filterData) : await filterAuditsV2(filterData);
      const allFilteredAudits = response.data.audits || [];

      if (!showOldAudits) {
        // --- V2 EXPORT ---
        const workbook = new ExcelJS.Workbook();
        const sheet = workbook.addWorksheet("Audit Reports");

        // 1. Collect all unique section names
        const sectionNames = new Set();
        allFilteredAudits.forEach(a => {
          a.sections?.forEach(s => sectionNames.add(s.sectionName || "Section"));
        });
        const secList = Array.from(sectionNames).sort((a, b) => a.localeCompare(b));

        // 2. Dynamically determine columns based on sections.
        const sectionColumns = {};

        secList.forEach(s => {
          let isRepeatable = false;
          const fieldLabels = new Set();

          allFilteredAudits.forEach(a => {
            const sec = a.sections?.find(x => x.sectionName === s);
            if (sec) {
              if (sec.isRepeatable) {
                isRepeatable = true;
                sec.rows?.forEach(r => {
                  r.fields?.forEach(f => {
                    fieldLabels.add(f.label || f.key);
                  });
                });
              }
            }
          });

          if (isRepeatable) {
            // Use field labels directly as headers (e.g., "Product", "Stock", "Expiry Date")
            // Prefix the first column with the section name for clarity if we want, but field labels are cleaner.
            sectionColumns[s] = { type: 'repeatable', cols: Array.from(fieldLabels) };
          } else {
            sectionColumns[s] = { type: 'non-repeatable', cols: [s, "Value", "Remarks"] };
          }
        });

        // Let's create the header row.
        const headerRow = [
          "S.No",
          "Shop Name",
          "Owner Name",
          "Address",
          "Phone",
          "Email",
          "Audit Date",
          "Config Name",
          "Status",
          "Overall Rating",
          "Final %",
          "Grade"
        ];

        if (user?.role === "super-admin") {
          headerRow.push("Auditor Name", "Auditor Phone", "Auditor Email", "In Time", "Out Time", "Duration");
        }

        headerRow.push("Field", "Score %");

        secList.forEach(s => {
          // To distinguish sections in the header, we can add a super-header or just prepend the section name to the first column.
          const sc = sectionColumns[s];
          if (sc.type === 'repeatable' && sc.cols.length > 0) {
            const modifiedCols = [...sc.cols];
            modifiedCols[0] = `${s} (${modifiedCols[0]})`; // E.g., "Bakshanam Audit (Product)"
            headerRow.push(...modifiedCols);
          } else {
            headerRow.push(...sc.cols);
          }
        });

        sheet.addRow(headerRow).font = { bold: true };

        const extractVal = (v) => {
          if (v === null || v === undefined || v === '') return '-';
          if (Array.isArray(v)) return v.length > 0 ? `${v.length} item(s)` : '-';
          if (typeof v === 'boolean') return v ? 'Yes' : 'No';
          if (typeof v === 'object') return v.status || v.remark || JSON.stringify(v);
          return String(v);
        };

        allFilteredAudits.forEach((audit, index) => {
          // Basic Info (Row 1 for this audit)
          const basicInfo = [
            index + 1,
            audit.shop?.shopName || "N/A",
            audit.shop?.ownerName || "N/A",
            audit.shop?.address || "N/A",
            audit.shop?.phone || "N/A",
            audit.shop?.email || "N/A",
            audit.auditDate ? new Date(audit.auditDate).toLocaleDateString("en-GB") : "N/A",
            audit.configName || "N/A",
            audit.status || "N/A",
            audit.status === "completed" ? (audit.overallRating || 0) : 0,
            audit.status === "completed" ? (audit.finalPercentage?.toFixed(2) || 0) : "N/A",
            audit.status === "completed" ? (audit.overallGrade || "N/A") : "N/A",
          ];
          if (user?.role === "super-admin") {
            basicInfo.push(
              audit.auditor?.name || "N/A",
              audit.auditor?.phone || "N/A",
              audit.auditor?.email || "N/A",
              formatTime(audit.inTime) || "N/A",
              formatTime(audit.outTime) || "N/A",
              formatDuration(calculateDuration(audit.inTime, audit.outTime)) || "N/A"
            );
          }

          // Extract section data
          const auditSecScores = [];
          secList.forEach(s => {
            const sec = audit.sections?.find(x => x.sectionName === s);
            if (sec) {
              auditSecScores.push({ name: s, score: `${Number(sec.percentage || 0).toFixed(1)}%` });
            }
          });

          const sectionItems = {};
          secList.forEach(s => {
            const sec = audit.sections?.find(x => x.sectionName === s);
            sectionItems[s] = [];
            const sc = sectionColumns[s];

            if (sec) {
              if (sec.isRepeatable && sec.rows) {
                sec.rows.forEach((r) => {
                  const rowItem = {};
                  r.fields?.forEach(f => {
                    rowItem[f.label || f.key] = f.isAvailable === 'no' ? 'Not Available' : extractVal(f.value);
                  });
                  // Map to the exact columns
                  const rowVals = sc.cols.map(colName => rowItem[colName] || "-");
                  sectionItems[s].push(rowVals);
                });
              } else if (sec.fields) {
                sec.fields.forEach(f => {
                  const val = f.isAvailable === 'no' ? 'Not Available' : extractVal(f.value);
                  sectionItems[s].push([f.label || f.key, val, f.remarks || "-"]);
                });
              }
            }
          });

          // Calculate max rows needed for this audit
          let maxRows = Math.max(1, auditSecScores.length);
          secList.forEach(s => {
            maxRows = Math.max(maxRows, sectionItems[s].length);
          });

          // Generate rows
          for (let i = 0; i < maxRows; i++) {
            const row = [];

            // Basic info only on first row
            if (i === 0) {
              row.push(...basicInfo);
            } else {
              for (let b = 0; b < basicInfo.length; b++) row.push("");
            }

            // Section Scores
            if (i < auditSecScores.length) {
              row.push(auditSecScores[i].name, auditSecScores[i].score);
            } else {
              row.push("", "");
            }

            // Section Details
            secList.forEach(s => {
              const sc = sectionColumns[s];
              if (i < sectionItems[s].length) {
                row.push(...sectionItems[s][i]);
              } else {
                for (let c = 0; c < sc.cols.length; c++) row.push("");
              }
            });

            sheet.addRow(row);
          }
        });

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
        saveAs(blob, `AuditV2_Reports_${fromDate || "All"}_to_${toDate || "All"}_${new Date().toISOString().split("T")[0]}.xlsx`);
        setExportLoading(false);
        return;
      }

      // --- V1 EXPORT ---
      // Basic headers
      const headers = [
        "S.No",
        "Shop Name",
        "Owner Name",
        "Address",
        "Phone",
        "Email",
        "Audit Date",
        "Status",
        "Overall Rating",
      ];

      // Add auditor info for super-admin
      if (user?.role === "super-admin") {
        headers.push(
          "Auditor Name",
          "Auditor Phone",
          "Auditor Email",
          "In Time",
          "Out Time",
          "Duration"
        );
      }

      // Add inside shop areas dynamically
      const insideShopAreas = [
        "dining",
        "dustbin",
        "frontView",
        "handWash",
        "hotCounter",
        "iceCreamCounter",
        "juiceBar",
        "liveSnackDisplay",
        "normalCounter",
        "snackCounter",
        "teaCounter"
      ];

      insideShopAreas.forEach(area => {
        headers.push(`${area} Rating`, `${area} Hygiene`, `${area} Remark`, `${area} Image URLs`);
      });

      // Wall branding sections
      const wallSections = ["bakshanamSection", "bunzoSection", "map", "menuBrand", "pillarBranding"];
      wallSections.forEach(section => {
        headers.push(`${section} Rating`, `${section} Available`, `${section} Remark`, `${section} Image URLs`);
      });

      // Tea & Coffee audit details
      headers.push(
        "Tea Quality", "Tea Taste", "Tea Color", "Tea Sugar Level", "Tea Temperature", "Tea Aroma", "Tea Rating", "Tea Image URLs",
        "Coffee Quality", "Coffee Taste", "Coffee Color", "Coffee Sugar Level", "Coffee Temperature", "Coffee Aroma", "Coffee Rating", "Coffee Image URLs"
      );

      // Bakery stock
      headers.push("Bakery Products"); // We'll combine product info into a single cell
      const products = await getProducts()

      // Generate rows
      const rows = allFilteredAudits.map((audit, index) => {
        const row = [
          index + 1,
          audit.shop?.shopName || "N/A",
          audit.shop?.ownerName || "N/A",
          audit.shop?.address || "N/A",
          audit.shop?.phone || "N/A",
          audit.shop?.email || "N/A",
          audit.auditDate ? new Date(audit.auditDate).toLocaleDateString("en-GB") : "N/A",
          audit.status || "N/A",
          audit.status === "completed" ? (audit.overallRating || audit.rating || 0) : 0,
        ];

        // Super-admin details
        if (user?.role === "super-admin") {
          row.push(
            audit.auditor?.name || "N/A",
            audit.auditor?.phone || "N/A",
            audit.auditor?.email || "N/A",
            formatTime(audit.inTime) || "N/A",
            formatTime(audit.outTime) || "N/A",
            formatDuration(calculateDuration(audit.inTime, audit.outTime)) || "N/A"
          );
        }

        // Inside shop areas
        insideShopAreas.forEach(area => {
          const data = audit.insideShop?.[area] || {};
          const images = data.captureImages?.map(img => img.imageUrl).join("; ") || "N/A";
          row.push(data.rating || 0, data.hygiene || "N/A", data.remark || "N/A", images);
        });

        // Wall branding
        wallSections.forEach(section => {
          const data = audit.wallBranding?.[section] || {};
          const images = data.captureImages?.map(img => img.imageUrl).join("; ") || "N/A";
          row.push(data.rating || 0, data.available || "N/A", data.remark || "N/A", images);
        });

        // Tea audit
        const tea = audit.teaAudit || {};
        const teaImages = tea.captureImages?.map(img => img.imageUrl).join("; ") || "N/A";
        row.push(
          tea.quality || "N/A", tea.taste || "N/A", tea.color || "N/A", tea.sugarLevel || "N/A", tea.temperature || "N/A", tea.aroma || "N/A", tea.rating || 0, teaImages
        );

        // Coffee audit
        const coffee = audit.coffeeAudit || {};
        const coffeeImages = coffee.captureImages?.map(img => img.imageUrl).join("; ") || "N/A";
        row.push(
          coffee.quality || "N/A", coffee.taste || "N/A", coffee.color || "N/A", coffee.sugarLevel || "N/A", coffee.temperature || "N/A", coffee.aroma || "N/A", coffee.rating || 0, coffeeImages
        );
        // Bakery products
        const bakeryProducts = audit.bakeryProducts?.map(p => {

          const expiry = p.expiryDate ? new Date(p.expiryDate).toLocaleDateString("en-GB") : "N/A";
          return `${products?.data?.find(pro => pro._id === p.product)?.name || "Unknown"} (${p.quantity}, Exp: ${expiry})`;
        }).join("; ") || "N/A";
        row.push(bakeryProducts);

        return row;
      });

      // Convert to CSV
      const csvContent = [
        headers.join(","),
        ...rows.map(row =>
          row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(",")
        ),
      ].join("\n");

      // Download
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `Audit_Reports_${fromDate || "All"}_to_${toDate || "All"}_${new Date()
        .toISOString()
        .split("T")[0]}.csv`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Export error:", err);
      alert("Failed to export data. Please try again.");
    } finally {
      setExportLoading(false);
    }
  };

  return (
    <div className="min-h-screen poppins-regular text-slate-700 text-xs pb-10 font-sans">
      <div className="max-w-7xl mx-auto space-y-4">

        {/* ── 1. Top Header & Intelligence Controls (Dashboard Pattern) ── */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 bg-white p-3.5 rounded-lg border border-slate-200/80 shadow-xs">
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="h-2 w-2 rounded-full bg-red-600 animate-pulse"></span>
              <span className="text-[10px] font-medium uppercase tracking-wider text-red-600">
                REPORTS & HISTORICAL AUDIT STREAM
              </span>
              <span className="px-1.5 py-0.2 rounded bg-slate-100 text-[9px] font-medium text-slate-500 border border-slate-200">
                {showOldAudits ? 'V1 Archive Mode' : 'V2 Quality System'}
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-semibold text-slate-800 tracking-tight mt-0.5">
              {showOldAudits ? 'Archived Audit Reports' : 'Audit Reports & Quality Records'}
            </h1>
            <p className="text-[11px] text-slate-400 mt-0.5 font-normal">
              Historical evaluations, inspector quality tracking, store compliance ratings, and section-wise exports.
            </p>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Toggle Filters Button */}
            <button
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors shadow-xs text-xs font-medium"
            >
              <FunnelIcon className="w-3.5 h-3.5 text-slate-500" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-red-600 text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {/* Switch V1 / V2 Version Button */}
            <button
              onClick={() => {
                setCurrentPage(1);
                setShowOldAudits(!showOldAudits);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-red-600 transition-colors shadow-xs text-xs font-medium"
            >
              <FaHistory className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">{showOldAudits ? 'Switch to V2' : 'Switch to V1'}</span>
            </button>

            {/* Export Excel Button */}
            <button
              onClick={exportToExcel}
              disabled={filteredAudits.length === 0 || exportLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-medium transition-colors shadow-xs"
            >
              <FaFileExcel className="w-3.5 h-3.5 text-emerald-200" />
              <span>{exportLoading ? "Exporting..." : "Export Excel"}</span>
            </button>

            {/* Refresh */}
            <button
              onClick={() => applyBackendFilter()}
              disabled={filterLoading}
              title="Refresh Data"
              className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-red-600 transition-colors bg-white shadow-xs"
            >
              <ArrowPathIcon className={`w-3.5 h-3.5 ${filterLoading ? 'animate-spin text-red-600' : ''}`} />
            </button>
          </div>
        </div>

        {/* ── 2. Top Summary KPI Ribbon (Dashboard Pattern) ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
          {/* Total Matching Audits */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider truncate">
                Total Records
              </span>
              <span className="p-1.5 rounded-md bg-red-50 text-red-600 group-hover:bg-red-600 group-hover:text-white transition-colors shrink-0">
                <BuildingStorefrontIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-xl font-semibold text-slate-800">{totalItems}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                Matching filter query
              </p>
            </div>
          </div>

          {/* Completed Audits */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-emerald-600 uppercase tracking-wider truncate">
                Completed
              </span>
              <span className="p-1.5 rounded-md bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors shrink-0">
                <CheckCircleIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-xl font-semibold text-emerald-700">{metrics.completed}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                Evaluations finished
              </p>
            </div>
          </div>

          {/* Quality Rating */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-amber-600 uppercase tracking-wider truncate">
                Avg Rating
              </span>
              <span className="p-1.5 rounded-md bg-amber-50 text-amber-600 group-hover:bg-amber-500 group-hover:text-white transition-colors shrink-0">
                <FaStar className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <div className="flex items-baseline gap-1">
                <h3 className="text-xl font-semibold text-slate-800">{metrics.avgRating}</h3>
                <span className="text-xs text-slate-400 font-normal">/ 5</span>
                {metrics.avgPercentage > 0 && (
                  <span className="ml-1 text-[10px] font-medium text-amber-700 bg-amber-50 px-1 py-0.2 rounded border border-amber-200">
                    {metrics.avgPercentage}%
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                Quality benchmark
              </p>
            </div>
          </div>

          {/* Critical Risk Count */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-rose-600 uppercase tracking-wider truncate">
                Critical (C/D)
              </span>
              <span className="p-1.5 rounded-md bg-rose-50 text-rose-600 group-hover:bg-rose-600 group-hover:text-white transition-colors shrink-0">
                <FaExclamationTriangle className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-xl font-semibold text-rose-600">{metrics.criticalCount}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                Scoring &lt; 60% or &lt; 3.0
              </p>
            </div>
          </div>
        </div>

        {/* ── 3. Advanced Filter Console (Collapsible Card) ── */}
        {isFilterOpen && (
          <div className="bg-white rounded-lg border border-slate-200/80 shadow-xs p-4 space-y-3.5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-1.5">
                <FunnelIcon className="w-4 h-4 text-red-600" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-800">
                  Filter & Search Console
                </h3>
              </div>
              <span className="text-[11px] text-slate-400">
                {activeFilterCount > 0 ? `${activeFilterCount} active filters applied` : 'No filters applied'}
              </span>
            </div>

            {/* Filter Inputs Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3">
              {/* From Date */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500 transition-colors"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
              </div>

              {/* To Date */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500 transition-colors"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
              </div>

              {/* District */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  District
                </label>
                <select
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500 transition-colors"
                  value={districtFilter}
                  onChange={(e) => {
                    setdistrictFilter(e.target.value);
                    setShopFilter("");
                  }}
                >
                  <option value="">All Districts</option>
                  {[...new Set(allShops.map((s) => s.district).filter(Boolean))].map(
                    (district, index) => (
                      <option key={index} value={district}>
                        {district}
                      </option>
                    )
                  )}
                </select>
              </div>

              {/* Shop */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Outlet / Shop
                </label>
                <select
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500 transition-colors truncate"
                  value={shopFilter}
                  onChange={(e) => setShopFilter(e.target.value)}
                >
                  <option value="">All Outlets</option>
                  {allShops
                    .filter((s) => !districtFilter || s.district === districtFilter)
                    .map((shop) => (
                      <option key={shop._id} value={shop._id}>
                        {shop.shopName}
                      </option>
                    ))}
                </select>
              </div>

              {/* Field Auditor */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Auditor / Employee
                </label>
                <select
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500 transition-colors"
                  value={employeeFilter}
                  onChange={(e) => setEmployeeFilter(e.target.value)}
                >
                  <option value="">All Auditors</option>
                  {allEmployees.map((employee) => (
                    <option key={employee._id} value={employee._id}>
                      {employee.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Status
                </label>
                <select
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500 transition-colors"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="in progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              {/* Min Rating */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Min Rating (0–5)
                </label>
                <input
                  type="number"
                  min="0"
                  max="5"
                  step="0.1"
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500 transition-colors"
                  value={minRating}
                  onChange={(e) => setMinRating(e.target.value)}
                  placeholder="e.g. 3.0"
                />
              </div>

              {/* Max Rating */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Max Rating (0–5)
                </label>
                <input
                  type="number"
                  min="0"
                  max="5"
                  step="0.1"
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500 transition-colors"
                  value={maxRating}
                  onChange={(e) => setMaxRating(e.target.value)}
                  placeholder="e.g. 5.0"
                />
              </div>
            </div>

            {/* Console Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <button
                  onClick={handleApply}
                  disabled={filterLoading}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-slate-300 text-white rounded-md text-xs font-semibold shadow-xs transition-colors"
                >
                  {filterLoading ? "Filtering..." : "Apply Filters"}
                </button>
                <button
                  onClick={resetFilters}
                  disabled={filterLoading}
                  className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-md text-xs font-medium transition-colors"
                >
                  Reset
                </button>
              </div>

              <span className="text-[11px] text-slate-400">
                {totalItems > 0 && `Showing ${filteredAudits.length} of ${totalItems} records`}
              </span>
            </div>
          </div>
        )}

        {/* ── 4. Main Reports Table & Mobile Cards ── */}
        {filterLoading ? (
          <div className="bg-white rounded-lg p-12 border border-slate-200/80 shadow-xs flex items-center justify-center min-h-[300px]">
            <Loader />
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden lg:block bg-white rounded-lg border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200/80">
                  <thead className="bg-slate-50/80 text-slate-500 font-semibold text-[11px] uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 text-left w-12">#</th>
                      <th className="px-4 py-3 text-left">Outlet / Store</th>
                      {user?.role === "super-admin" && (
                        <th className="px-4 py-3 text-left">Assigned Auditor</th>
                      )}
                      <th className="px-4 py-3 text-left">Status & Timing</th>
                      <th className="px-4 py-3 text-left">Score & Grade</th>
                      <th className="px-4 py-3 text-left">Contact</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {filteredAudits.length > 0 ? (
                      filteredAudits.map((audit, index) => {
                        const isCompleted = audit.status === "completed" || audit.status === "approved";
                        const isInProgress = audit.status === "in progress";
                        const duration = calculateDuration(audit.inTime, audit.outTime);
                        const rating = audit.overallRating || audit.rating;

                        return (
                          <tr
                            key={audit._id || index}
                            className="hover:bg-slate-50/70 transition-colors duration-150"
                          >
                            {/* S.No */}
                            <td className="px-4 py-3 text-[11px] font-normal text-slate-400">
                              {index + 1 + (currentPage - 1) * itemsPerPage}
                            </td>

                            {/* Outlet Info */}
                            <td className="px-4 py-3">
                              <div className="flex items-start gap-2.5">
                                <div className="w-8 h-8 rounded-md bg-red-50 text-red-600 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 border border-red-100">
                                  {audit.shop?.shopName?.charAt(0) || "S"}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-slate-800 truncate" title={audit.shop?.shopName}>
                                    {audit.shop?.shopName || "Unnamed Outlet"}
                                  </div>
                                  <div className="text-[11px] text-slate-400 font-normal flex items-center gap-1.5 mt-0.5">
                                    <span>{audit.shop?.ownerName || "Owner N/A"}</span>
                                    {audit.shop?.district && (
                                      <span className="px-1.5 py-0.2 rounded bg-slate-100 text-[9px] font-medium text-slate-600 border border-slate-200">
                                        {audit.shop.district}
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-1 max-w-xs">
                                    <MapPinIcon className="w-3 h-3 text-slate-400 shrink-0" />
                                    <span className="truncate" title={audit.shop?.address}>
                                      {audit.shop?.address || "Address not provided"}
                                    </span>
                                    {audit.location && (
                                      <a
                                        href={audit.location}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-red-600 hover:underline font-medium inline-flex items-center gap-0.5 shrink-0 ml-1"
                                      >
                                        Map <FaExternalLinkAlt size={8} />
                                      </a>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Auditor Details (Super-Admin) */}
                            {user?.role === "super-admin" && (
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-semibold text-xs border border-slate-200 shrink-0">
                                    {audit.auditor?.name ? audit.auditor.name.charAt(0) : "A"}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold text-slate-800 truncate">
                                      {audit.auditor?.name || "Unassigned"}
                                    </div>
                                    <div className="text-[10px] text-slate-400 truncate">
                                      {audit.auditor?.phone || audit.auditor?.email || "No contact"}
                                    </div>
                                  </div>
                                </div>
                              </td>
                            )}

                            {/* Status & Timing */}
                            <td className="px-4 py-3">
                              <div className="space-y-1">
                                <div>
                                  {isCompleted ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                                      <CheckCircleIcon className="w-3 h-3 text-emerald-600" />
                                      <span>Completed</span>
                                    </span>
                                  ) : isInProgress ? (
                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 text-blue-700 border border-blue-200">
                                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                                      <span>In Progress</span>
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                                      <ClockIcon className="w-3 h-3 text-amber-600" />
                                      <span>{audit.status?.toUpperCase() || "PENDING"}</span>
                                    </span>
                                  )}
                                </div>

                                <div className="text-[11px] text-slate-600">
                                  {audit.auditDate ? dayjs(audit.auditDate).format("DD MMM YYYY") : "—"}
                                </div>

                                {user?.role === "super-admin" && audit.inTime && (
                                  <div className="text-[10px] text-slate-400">
                                    <span>{formatTime(audit.inTime)}</span>
                                    {audit.outTime && <span> - {formatTime(audit.outTime)}</span>}
                                    {duration && (
                                      <span className="ml-1.5 font-medium text-blue-600">
                                        ({formatDuration(duration)})
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            </td>

                            {/* Score & Grade */}
                            <td className="px-4 py-3">
                              {isCompleted ? (
                                <div className="space-y-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="inline-flex items-center gap-1 text-amber-700 font-semibold bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200 text-[10px]">
                                      <FaStar className="text-amber-500" size={9} />
                                      {Number(rating || 0).toFixed(1)}
                                    </span>
                                    {audit.overallGrade && (
                                      <span
                                        className={`px-1.5 py-0.2 rounded text-[10px] font-semibold border ${
                                          audit.overallGrade === "A+" || audit.overallGrade === "A"
                                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                            : audit.overallGrade === "B"
                                            ? "bg-amber-50 text-amber-800 border-amber-200"
                                            : "bg-rose-50 text-rose-800 border-rose-200"
                                        }`}
                                      >
                                        Grade {audit.overallGrade}
                                      </span>
                                    )}
                                  </div>
                                  {audit.finalPercentage !== undefined && (
                                    <div className="text-[10px] text-slate-400">
                                      {Math.round(audit.finalPercentage)}% compliance
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-400 italic">Not evaluated</span>
                              )}
                            </td>

                            {/* Contact Details */}
                            <td className="px-4 py-3">
                              <div className="text-[11px] text-slate-700 font-medium">
                                {audit.shop?.phone ? (
                                  <a
                                    href={`tel:${audit.shop.phone}`}
                                    className="hover:text-red-600 flex items-center gap-1"
                                  >
                                    <PhoneIcon className="w-3 h-3 text-slate-400" />
                                    <span>{audit.shop.phone}</span>
                                  </a>
                                ) : (
                                  <span className="text-slate-400">N/A</span>
                                )}
                              </div>
                              {audit.shop?.email && (
                                <a
                                  href={`mailto:${audit.shop.email}`}
                                  className="text-[10px] text-slate-400 hover:text-red-600 truncate max-w-[130px] block mt-0.5"
                                  title={audit.shop.email}
                                >
                                  {audit.shop.email}
                                </a>
                              )}
                            </td>

                            {/* Action Button */}
                            <td className="px-4 py-3 text-right">
                              {audit.status !== "completed" && user?.role !== "super-admin" ? (
                                <Link to={showOldAudits ? `/add-audit/${audit._id}` : `/perform-audit/${audit._id}`}>
                                  <button className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded-md text-xs font-medium shadow-xs transition-colors">
                                    <span>Continue</span>
                                    <ArrowRightIcon className="w-3 h-3" />
                                  </button>
                                </Link>
                              ) : (
                                <Link to={showOldAudits ? `/report/${audit?._id}` : `/report-v2/${audit?._id}`}>
                                  <button className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 rounded-md text-xs font-medium transition-colors border border-slate-200 shadow-xs">
                                    <EyeIcon className="w-3.5 h-3.5 text-slate-500" />
                                    <span>View Report</span>
                                  </button>
                                </Link>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td
                          colSpan={user?.role === "super-admin" ? 7 : 6}
                          className="text-center py-12 text-slate-400 text-xs font-normal"
                        >
                          No audit records found matching your filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile / Tablet Cards View */}
            <div className="lg:hidden space-y-2.5">
              {filteredAudits.length > 0 ? (
                filteredAudits.map((audit, index) => {
                  const isCompleted = audit.status === "completed" || audit.status === "approved";
                  const isInProgress = audit.status === "in progress";
                  const duration = calculateDuration(audit.inTime, audit.outTime);
                  const rating = audit.overallRating || audit.rating;

                  return (
                    <div
                      key={audit._id || index}
                      className="bg-white rounded-lg p-3.5 border border-slate-200/80 shadow-xs space-y-2.5"
                    >
                      {/* Top: Store Name + Status */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          <div className="w-8 h-8 rounded-md bg-red-50 text-red-600 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 border border-red-100">
                            {audit.shop?.shopName?.charAt(0) || "S"}
                          </div>
                          <div>
                            <h4 className="text-xs font-semibold text-slate-800 leading-snug">
                              {audit.shop?.shopName || "Unnamed Outlet"}
                            </h4>
                            <div className="text-[11px] text-slate-400 font-normal mt-0.5 flex items-center gap-1.5 flex-wrap">
                              <span>{audit.shop?.ownerName || "Owner N/A"}</span>
                              {audit.shop?.district && (
                                <span className="px-1.5 py-0.2 rounded bg-slate-100 text-[9px] font-medium text-slate-600 border border-slate-200">
                                  {audit.shop.district}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Status Badge */}
                        <div>
                          {isCompleted ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircleIcon className="w-3 h-3 text-emerald-600" />
                              <span>Completed</span>
                            </span>
                          ) : isInProgress ? (
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 text-blue-700 border border-blue-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                              <span>In Progress</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                              <ClockIcon className="w-3 h-3 text-amber-600" />
                              <span>{audit.status || "PENDING"}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Details Box */}
                      <div className="bg-slate-50 rounded-md p-2.5 text-xs space-y-1.5 border border-slate-100">
                        <div className="flex items-start gap-1.5 text-slate-600 text-[11px]">
                          <MapPinIcon className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <div className="flex-1">
                            <p className="line-clamp-2">{audit.shop?.address || "Address not provided"}</p>
                            {audit.location && (
                              <a
                                href={audit.location}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-red-600 font-medium text-[10px] inline-flex items-center gap-1 mt-0.5 hover:underline"
                              >
                                View Map <FaExternalLinkAlt size={8} />
                              </a>
                            )}
                          </div>
                        </div>

                        <div className="pt-1.5 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-600">
                          <div>
                            {audit.auditDate ? dayjs(audit.auditDate).format("DD MMM YYYY") : "—"}
                          </div>
                          {user?.role === "super-admin" && audit.inTime && (
                            <div className="text-[10px] text-slate-500">
                              ⏱️ {formatTime(audit.inTime)}
                              {duration ? ` (${formatDuration(duration)})` : ""}
                            </div>
                          )}
                        </div>

                        {user?.role === "super-admin" && audit.auditor && (
                          <div className="pt-1.5 border-t border-slate-200/60 flex items-center justify-between text-[10px] text-slate-500">
                            <span className="font-medium text-slate-400">Auditor:</span>
                            <span className="font-semibold text-slate-700">
                              {audit.auditor.name} ({audit.auditor.phone || "No phone"})
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Bottom Row: Score & Action Button */}
                      <div className="flex items-center justify-between pt-1">
                        <div>
                          {isCompleted && (
                            <div className="flex items-center gap-1.5">
                              <span className="inline-flex items-center gap-1 text-amber-700 font-semibold bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200 text-[10px]">
                                <FaStar className="text-amber-500" size={9} />
                                {Number(rating || 0).toFixed(1)}
                              </span>
                              {audit.overallGrade && (
                                <span
                                  className={`px-1.5 py-0.2 rounded text-[10px] font-semibold border ${
                                    audit.overallGrade === "A+" || audit.overallGrade === "A"
                                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                      : audit.overallGrade === "B"
                                      ? "bg-amber-50 text-amber-800 border-amber-200"
                                      : "bg-rose-50 text-rose-800 border-rose-200"
                                  }`}
                                >
                                  Grade {audit.overallGrade}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <div>
                          {audit.status !== "completed" && user?.role !== "super-admin" ? (
                            <Link to={showOldAudits ? `/add-audit/${audit._id}` : `/perform-audit/${audit._id}`}>
                              <button className="inline-flex items-center gap-1 px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded-md text-xs font-medium shadow-xs transition-colors">
                                <span>Continue</span>
                                <ArrowRightIcon className="w-3 h-3" />
                              </button>
                            </Link>
                          ) : (
                            <Link to={showOldAudits ? `/report/${audit?._id}` : `/report-v2/${audit?._id}`}>
                              <button className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 rounded-md text-xs font-medium transition-colors border border-slate-200 shadow-xs">
                                <EyeIcon className="w-3.5 h-3.5 text-slate-500" />
                                <span>View Report</span>
                              </button>
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-12 text-slate-400 bg-white rounded-lg border border-slate-200 text-xs">
                  No audit records found matching your filters.
                </div>
              )}
            </div>
          </>
        )}

        {/* ── 5. Modern Pagination ── */}
        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <span className="text-xs text-slate-400 order-2 sm:order-1 font-normal">
              Page <strong className="text-slate-700">{currentPage}</strong> of <strong className="text-slate-700">{totalPages}</strong> ({totalItems} records)
            </span>

            <div className="flex items-center gap-1 order-1 sm:order-2">
              <button
                disabled={currentPage === 1}
                onClick={() => {
                  const newPage = currentPage - 1;
                  setCurrentPage(newPage);
                  applyBackendFilter({ page: newPage });
                }}
                className={`p-1.5 rounded-md text-xs font-medium transition-colors border ${
                  currentPage === 1
                    ? "bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-xs"
                }`}
                title="Previous Page"
              >
                <ChevronLeftIcon className="w-4 h-4" />
              </button>

              {/* First Page */}
              <button
                onClick={() => {
                  setCurrentPage(1);
                  applyBackendFilter({ page: 1 });
                }}
                className={`w-7 h-7 rounded-md text-xs font-semibold transition-all border ${
                  currentPage === 1
                    ? "bg-red-600 text-white border-red-600 shadow-xs"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                1
              </button>

              {currentPage > 3 && <span className="px-1 text-slate-400">...</span>}

              {[currentPage - 1, currentPage, currentPage + 1]
                .filter((p) => p > 1 && p < totalPages)
                .map((page) => (
                  <button
                    key={page}
                    onClick={() => {
                      setCurrentPage(page);
                      applyBackendFilter({ page });
                    }}
                    className={`w-7 h-7 rounded-md text-xs font-semibold transition-all border ${
                      currentPage === page
                        ? "bg-red-600 text-white border-red-600 shadow-xs"
                        : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {page}
                  </button>
                ))}

              {currentPage < totalPages - 2 && <span className="px-1 text-slate-400">...</span>}

              {/* Last Page */}
              {totalPages > 1 && (
                <button
                  onClick={() => {
                    setCurrentPage(totalPages);
                    applyBackendFilter({ page: totalPages });
                  }}
                  className={`w-7 h-7 rounded-md text-xs font-semibold transition-all border ${
                    currentPage === totalPages
                      ? "bg-red-600 text-white border-red-600 shadow-xs"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {totalPages}
                </button>
              )}

              <button
                disabled={currentPage === totalPages}
                onClick={() => {
                  const newPage = currentPage + 1;
                  setCurrentPage(newPage);
                  applyBackendFilter({ page: newPage });
                }}
                className={`p-1.5 rounded-md text-xs font-medium transition-colors border ${
                  currentPage === totalPages
                    ? "bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-xs"
                }`}
                title="Next Page"
              >
                <ChevronRightIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default Reports;
