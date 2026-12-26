import React, { useEffect, useState, useMemo, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import toast from "react-hot-toast";
import {
  BuildingStorefrontIcon,
  MapPinIcon,
  PhoneIcon,
  EnvelopeIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  ArrowDownTrayIcon,
  ArrowPathIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  XMarkIcon,
  ClipboardDocumentCheckIcon,
  HomeModernIcon,
  BuildingOffice2Icon,
  ArrowTopRightOnSquareIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";
import { deleteShop, getAllShops, getShopByAuditor } from "../../API/shop";
import Loader from "../Loader";
import { useAuth } from "../../context/AuthProvider";

const MyShop = () => {
  const [shops, setShops] = useState([]);
  const [allShopsSummary, setAllShopsSummary] = useState([]);
  const [shopToDelete, setShopToDelete] = useState(null);
  const [isConfirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [propertyFilter, setPropertyFilter] = useState(""); // '' | 'own' | 'rent'
  const [districtFilter, setDistrictFilter] = useState("");
  const [franchiseFilter, setFranchiseFilter] = useState("");

  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const navigate = useNavigate();
  const { user } = useAuth();

  // Active filters count badge
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (searchTerm) count++;
    if (propertyFilter) count++;
    if (districtFilter) count++;
    if (franchiseFilter) count++;
    return count;
  }, [searchTerm, propertyFilter, districtFilter, franchiseFilter]);

  const hasFullShopAccess =
    user?.role === "super-admin" ||
    user?.role === "admin" ||
    (Array.isArray(user?.permissions) && user.permissions.includes("/myshop"));

  // Fetch paginated shops
  const fetchShops = useCallback((pageToFetch = currentPage) => {
    setLoading(true);
    const getApi = hasFullShopAccess ? getAllShops : getShopByAuditor;
    getApi({ page: pageToFetch, limit: itemsPerPage, search: searchTerm })
      .then((res) => {
        if (res.data?.pagination) {
          setShops(res.data.shops || []);
          setTotalPages(res.data.pagination.totalPages || 1);
          setTotalItems(res.data.pagination.totalItems || 0);
        } else if (Array.isArray(res.data)) {
          setShops(res.data);
          setTotalPages(1);
          setTotalItems(res.data.length);
        } else {
          setShops([]);
          setTotalPages(1);
          setTotalItems(0);
        }
      })
      .catch((err) => {
        toast.error(`Failed to load shops: ${err.message}`);
      })
      .finally(() => {
        setLoading(false);
        setIsRefreshing(false);
      });
  }, [hasFullShopAccess, currentPage, itemsPerPage, searchTerm]);

  // Fetch all shops for global metrics & CSV export
  const fetchGlobalSummary = useCallback(() => {
    const getApi = hasFullShopAccess ? getAllShops : getShopByAuditor;
    getApi()
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : res.data?.shops || [];
        setAllShopsSummary(list);
      })
      .catch((err) => {
        console.warn("Global summary fallback:", err.message);
      });
  }, [hasFullShopAccess]);

  useEffect(() => {
    fetchShops(currentPage);
  }, [fetchShops, currentPage]);

  useEffect(() => {
    fetchGlobalSummary();
  }, [fetchGlobalSummary]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchShops(currentPage);
    fetchGlobalSummary();
  };

  // Distinct districts list
  const districtList = useMemo(() => {
    const source = allShopsSummary.length > 0 ? allShopsSummary : shops;
    const set = new Set();
    source.forEach((s) => {
      const d = (s.district || s.taluk || "").trim();
      if (d) set.add(d);
    });
    return Array.from(set).sort();
  }, [allShopsSummary, shops]);

  // Client-side filtering on active records for property & district
  const filteredShops = useMemo(() => {
    return shops.filter((s) => {
      if (propertyFilter) {
        const prop = (s.propertyType || "").toLowerCase();
        if (prop !== propertyFilter.toLowerCase()) return false;
      }
      if (districtFilter) {
        const d = (s.district || s.taluk || "").trim().toLowerCase();
        if (d !== districtFilter.toLowerCase()) return false;
      }
      if (franchiseFilter) {
        const f = (s.franchiseType || "").toLowerCase();
        if (!f.includes(franchiseFilter.toLowerCase())) return false;
      }
      return true;
    });
  }, [shops, propertyFilter, districtFilter, franchiseFilter]);

  // Executive KPI Metrics Calculation (Matching Reports Pattern)
  const metrics = useMemo(() => {
    const source = allShopsSummary.length > 0 ? allShopsSummary : shops;
    const total = totalItems || source.length;
    let owned = 0;
    let rented = 0;
    const districtsSet = new Set();

    source.forEach((s) => {
      const p = (s.propertyType || "").toLowerCase();
      if (p === "own") owned++;
      else if (p === "rent") rented++;

      const d = (s.district || s.taluk || "").trim().toLowerCase();
      if (d) districtsSet.add(d);
    });

    const ownedPct = source.length > 0 ? Math.round((owned / source.length) * 100) : 0;
    const rentedPct = source.length > 0 ? Math.round((rented / source.length) * 100) : 0;

    return {
      total,
      owned,
      rented,
      ownedPct,
      rentedPct,
      districtsCount: districtsSet.size || districtList.length,
    };
  }, [allShopsSummary, shops, totalItems, districtList]);

  // Reset all filters
  const resetFilters = () => {
    setSearchTerm("");
    setPropertyFilter("");
    setDistrictFilter("");
    setFranchiseFilter("");
    setCurrentPage(1);
    fetchShops(1);
  };

  // Handlers
  const handleEdit = (shop) => {
    navigate("/addshop", { state: { shop, isEdit: true } });
  };

  const handleView = (shop) => {
    navigate("/addshop", { state: { shop, isView: true } });
  };

  const handleDeleteClick = (shop) => {
    setShopToDelete(shop);
    setConfirmDialogOpen(true);
  };

  const confirmDelete = () => {
    if (shopToDelete) {
      deleteShop(shopToDelete._id)
        .then(() => {
          toast.success(`${shopToDelete.shopName} has been deleted.`);
          setShops((prev) => prev.filter((s) => s._id !== shopToDelete._id));
          fetchShops(currentPage);
          fetchGlobalSummary();
          setShopToDelete(null);
          setConfirmDialogOpen(false);
        })
        .catch((err) => {
          toast.error(`Error: ${err.message}`);
          setConfirmDialogOpen(false);
        });
    }
  };

  // Export Outlets to CSV
  const handleExportCSV = () => {
    const sourceList = allShopsSummary.length > 0 ? allShopsSummary : shops;
    if (sourceList.length === 0) {
      toast.error("No outlet records available to export");
      return;
    }

    const headers = [
      "S.NO",
      "OUTLET NAME",
      "OWNER NAME",
      "CONTACT NUMBER",
      "EMAIL ADDRESS",
      "PROPERTY TYPE",
      "FRANCHISE TYPE",
      "TALUK",
      "DISTRICT",
      "STATE",
      "PINCODE",
      "ADDRESS",
      "ONBOARDING DATE",
      "RENEWAL DATE",
      "MAPS LOCATION",
    ];

    const rows = sourceList.map((s, idx) => [
      idx + 1,
      `"${(s.shopName || "—").replace(/"/g, '""')}"`,
      `"${(s.ownerName || "—").replace(/"/g, '""')}"`,
      `"${(s.phone || "—").toString().replace(/"/g, '""')}"`,
      `"${(s.email || "—").replace(/"/g, '""')}"`,
      (s.propertyType || "—").toUpperCase(),
      (s.franchiseType || "—").toUpperCase(),
      `"${(s.taluk || "—").replace(/"/g, '""')}"`,
      `"${(s.district || "—").replace(/"/g, '""')}"`,
      `"${(s.state || "—").replace(/"/g, '""')}"`,
      `"${(s.pincode || "—").replace(/"/g, '""')}"`,
      `"${(s.address || "—").replace(/"/g, '""')}"`,
      s.onBoardingDate || "—",
      s.renewalDate || "—",
      `"${(s.location || "—").replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [
        "CHITRA COFFEE BAR - FRANCHISE OUTLET DIRECTORY",
        `Exported On: ${dayjs().format("YYYY-MM-DD HH:mm:ss")}`,
        `Total Registered Outlets: ${sourceList.length}`,
        "",
      ]
        .concat([headers.join(",")])
        .concat(rows.map((r) => r.join(",")))
        .join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `CCB_Outlets_Directory_${dayjs().format("YYYYMMDD_HHmm")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Exported ${sourceList.length} outlets to CSV`);
  };

  return (
    <div className="min-h-screen poppins-regular text-slate-700 text-xs pb-10 font-sans">
      <div className="max-w-7xl mx-auto space-y-4">

        {/* ── 1. Top Header & Operations Intelligence Bar (Exact Reports Pattern) ── */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 bg-white p-3.5 rounded-lg border border-slate-200/80 shadow-xs">
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="h-2 w-2 rounded-full bg-red-600 animate-pulse"></span>
              <span className="text-[10px] font-medium uppercase tracking-wider text-red-600">
                FRANCHISE OUTLETS & DIRECTORY
              </span>
              <span className="px-1.5 py-0.2 rounded bg-slate-100 text-[9px] font-medium text-slate-500 border border-slate-200">
                Master Registry
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-semibold text-slate-800 tracking-tight mt-0.5">
              Franchise Outlets & Store Registry
            </h1>
            <p className="text-[11px] text-slate-400 mt-0.5 font-normal">
              Manage franchise branch profiles, owner credentials, regional coverage, and real-time audit performance records.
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

            {/* Export CSV Button */}
            <button
              onClick={handleExportCSV}
              disabled={shops.length === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-medium transition-colors shadow-xs"
            >
              <ArrowDownTrayIcon className="w-3.5 h-3.5 text-emerald-200" />
              <span>Export CSV</span>
            </button>

            {/* Refresh */}
            <button
              onClick={handleRefresh}
              title="Refresh Directory"
              className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-red-600 transition-colors bg-white shadow-xs"
            >
              <ArrowPathIcon className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-red-600" : ""}`} />
            </button>

            {/* Add Outlet CTA */}
            <Link to="/addshop">
              <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors shadow-xs">
                <PlusIcon className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Add Outlet</span>
              </button>
            </Link>
          </div>
        </div>

        {/* ── 2. Top Summary KPI Ribbon (Exact Reports 4-Card Pattern) ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
          {/* Total Outlets */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider truncate">
                Total Outlets
              </span>
              <span className="p-1.5 rounded-md bg-red-50 text-red-600 group-hover:bg-red-600 group-hover:text-white transition-colors shrink-0">
                <BuildingStorefrontIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-xl font-semibold text-slate-800">{metrics.total}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                Active franchise branches
              </p>
            </div>
          </div>

          {/* Owned Outlets */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-emerald-600 uppercase tracking-wider truncate">
                Owned Stores
              </span>
              <span className="p-1.5 rounded-md bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors shrink-0">
                <HomeModernIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <div className="flex items-baseline gap-1">
                <h3 className="text-xl font-semibold text-emerald-700">{metrics.owned}</h3>
                {metrics.ownedPct > 0 && (
                  <span className="ml-1 text-[10px] font-medium text-emerald-700 bg-emerald-50 px-1 py-0.2 rounded border border-emerald-200">
                    {metrics.ownedPct}%
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                Proprietary properties
              </p>
            </div>
          </div>

          {/* Rented Outlets */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-amber-600 uppercase tracking-wider truncate">
                Rented Outlets
              </span>
              <span className="p-1.5 rounded-md bg-amber-50 text-amber-600 group-hover:bg-amber-500 group-hover:text-white transition-colors shrink-0">
                <BuildingOffice2Icon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <div className="flex items-baseline gap-1">
                <h3 className="text-xl font-semibold text-amber-700">{metrics.rented}</h3>
                {metrics.rentedPct > 0 && (
                  <span className="ml-1 text-[10px] font-medium text-amber-700 bg-amber-50 px-1 py-0.2 rounded border border-amber-200">
                    {metrics.rentedPct}%
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                Leased franchise units
              </p>
            </div>
          </div>

          {/* Territory Footprint */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-blue-600 uppercase tracking-wider truncate">
                Coverage
              </span>
              <span className="p-1.5 rounded-md bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors shrink-0">
                <MapPinIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-xl font-semibold text-blue-700">{metrics.districtsCount}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                Districts & regions
              </p>
            </div>
          </div>
        </div>

        {/* ── 3. Advanced Collapsible Filter & Search Console (Exact Reports Pattern) ── */}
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
                {activeFilterCount > 0
                  ? `${activeFilterCount} active filters applied`
                  : "No filters applied"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Search Query */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Search Query
                </label>
                <div className="relative">
                  <MagnifyingGlassIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search name, owner, taluk..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-md pl-8 pr-7 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500 transition-colors"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <XMarkIcon className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Property Type */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Property Type
                </label>
                <select
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500 transition-colors"
                  value={propertyFilter}
                  onChange={(e) => setPropertyFilter(e.target.value)}
                >
                  <option value="">All Property Types</option>
                  <option value="own">Owned</option>
                  <option value="rent">Rented</option>
                </select>
              </div>

              {/* District Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  District / Taluk
                </label>
                <select
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500 transition-colors"
                  value={districtFilter}
                  onChange={(e) => setDistrictFilter(e.target.value)}
                >
                  <option value="">All Districts</option>
                  {districtList.map((d, index) => (
                    <option key={index} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              {/* Rows Per Page */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Rows Per Page
                </label>
                <select
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500 transition-colors"
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                >
                  <option value={10}>10 Outlets</option>
                  <option value={20}>20 Outlets</option>
                  <option value={50}>50 Outlets</option>
                </select>
              </div>
            </div>

            {/* Filter Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setCurrentPage(1);
                    fetchShops(1);
                  }}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md text-xs font-semibold shadow-xs transition-colors"
                >
                  Apply Filters
                </button>
                <button
                  onClick={resetFilters}
                  className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-md text-xs font-medium transition-colors"
                >
                  Reset
                </button>
              </div>

              <span className="text-[11px] text-slate-400">
                {totalItems > 0 && `Showing ${filteredShops.length} of ${totalItems} outlets`}
              </span>
            </div>
          </div>
        )}

        {/* ── 4. Main Outlets Table & Mobile Cards (Exact Reports Pattern) ── */}
        {loading ? (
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
                      <th className="px-4 py-3 text-left">Location & Address</th>
                      <th className="px-4 py-3 text-left">Contact Info</th>
                      <th className="px-4 py-3 text-left">Property & Model</th>
                      <th className="px-4 py-3 text-center">Audit Track</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {filteredShops.length > 0 ? (
                      filteredShops.map((shop, index) => {
                        const isOwn = (shop.propertyType || "").toLowerCase() === "own";
                        const district = shop.district || shop.taluk || "—";
                        const sNo = index + 1 + (currentPage - 1) * itemsPerPage;

                        return (
                          <tr
                            key={shop._id || index}
                            className="hover:bg-slate-50/70 transition-colors duration-150"
                          >
                            {/* S.No */}
                            <td className="px-4 py-3 text-[11px] font-normal text-slate-400">
                              {sNo}
                            </td>

                            {/* Outlet Info */}
                            <td className="px-4 py-3">
                              <div className="flex items-start gap-2.5">
                                {shop.shopPhoto ? (
                                  <img
                                    src={shop.shopPhoto}
                                    alt={shop.shopName}
                                    className="w-8 h-8 rounded-md object-cover border border-slate-200 shrink-0 mt-0.5"
                                  />
                                ) : (
                                  <div className="w-8 h-8 rounded-md bg-red-50 text-red-600 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 border border-red-100">
                                    {shop.shopName?.charAt(0) || "S"}
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <Link
                                    to={`/myshop/${shop._id}`}
                                    className="text-xs font-semibold text-slate-800 truncate hover:text-red-600 transition-colors block"
                                    title="View outlet audit history"
                                  >
                                    {shop.shopName || "Unnamed Outlet"}
                                  </Link>
                                  <div className="text-[11px] text-slate-400 font-normal flex items-center gap-1.5 mt-0.5">
                                    <span>👤 {shop.ownerName || "Owner N/A"}</span>
                                    {district !== "—" && (
                                      <span className="px-1.5 py-0.2 rounded bg-slate-100 text-[9px] font-medium text-slate-600 border border-slate-200">
                                        {district}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Location & Address */}
                            <td className="px-4 py-3">
                              <div className="space-y-1 max-w-xs">
                                <div className="flex items-center gap-1 text-[11px] text-slate-600">
                                  <MapPinIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  <span className="truncate" title={shop.address}>
                                    {shop.address || "Address not provided"}
                                  </span>
                                </div>
                                {shop.location && (
                                  <a
                                    href={shop.location}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[10px] font-medium text-red-600 hover:underline"
                                  >
                                    <span>Google Maps</span>
                                    <ArrowTopRightOnSquareIcon className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            </td>

                            {/* Contact Details */}
                            <td className="px-4 py-3">
                              <div className="space-y-1 text-[11px]">
                                {shop.phone ? (
                                  <a
                                    href={`tel:${shop.phone}`}
                                    className="flex items-center gap-1.5 text-slate-700 hover:text-red-600 font-medium transition-colors"
                                  >
                                    <PhoneIcon className="w-3 h-3 text-slate-400 shrink-0" />
                                    <span>{shop.phone}</span>
                                  </a>
                                ) : (
                                  <span className="text-slate-400 flex items-center gap-1.5">
                                    <PhoneIcon className="w-3 h-3 text-slate-300" />
                                    <span>—</span>
                                  </span>
                                )}

                                {shop.email ? (
                                  <a
                                    href={`mailto:${shop.email}`}
                                    className="flex items-center gap-1.5 text-slate-400 hover:text-red-600 truncate transition-colors max-w-[160px]"
                                    title={shop.email}
                                  >
                                    <EnvelopeIcon className="w-3 h-3 text-slate-400 shrink-0" />
                                    <span className="truncate">{shop.email}</span>
                                  </a>
                                ) : null}
                              </div>
                            </td>

                            {/* Property & Model */}
                            <td className="px-4 py-3">
                              <div className="space-y-1">
                                {isOwn ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <CheckCircleIcon className="w-3 h-3 text-emerald-600" />
                                    <span>Owned</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                                    <span>Rented</span>
                                  </span>
                                )}
                                <div className="text-[10px] text-slate-400 capitalize">
                                  {shop.franchiseType === "own"
                                    ? "Proprietary"
                                    : shop.franchiseType || "Franchise"}
                                </div>
                              </div>
                            </td>

                            {/* Audit Track Shortcut */}
                            <td className="px-4 py-3 text-center">
                              <Link
                                to={`/myshop/${shop._id}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-50 hover:bg-red-50 text-slate-600 hover:text-red-600 border border-slate-200 font-medium text-[11px] transition-colors shadow-2xs"
                                title="View outlet audit logs"
                              >
                                <ClipboardDocumentCheckIcon className="w-3.5 h-3.5 text-red-600" />
                                <span>Audits</span>
                              </Link>
                            </td>

                            {/* Actions */}
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => handleView(shop)}
                                  className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-slate-100 transition-colors"
                                  title="View Details"
                                >
                                  <EyeIcon className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleEdit(shop)}
                                  className="p-1 rounded text-slate-400 hover:text-emerald-600 hover:bg-slate-100 transition-colors"
                                  title="Edit Outlet"
                                >
                                  <PencilSquareIcon className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteClick(shop)}
                                  className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-slate-100 transition-colors"
                                  title="Delete Outlet"
                                >
                                  <TrashIcon className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td
                          colSpan={7}
                          className="text-center py-12 text-slate-400 text-xs font-normal"
                        >
                          No outlets found matching your criteria.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile / Tablet Cards View (Exact Reports Pattern) */}
            <div className="lg:hidden space-y-2.5">
              {filteredShops.length > 0 ? (
                filteredShops.map((shop, index) => {
                  const isOwn = (shop.propertyType || "").toLowerCase() === "own";
                  const district = shop.district || shop.taluk || "—";

                  return (
                    <div
                      key={shop._id || index}
                      className="bg-white rounded-lg p-3.5 border border-slate-200/80 shadow-xs space-y-2.5"
                    >
                      {/* Top: Store Name + Property Pill */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          {shop.shopPhoto ? (
                            <img
                              src={shop.shopPhoto}
                              alt={shop.shopName}
                              className="w-8 h-8 rounded-md object-cover border border-slate-200 shrink-0 mt-0.5"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-md bg-red-50 text-red-600 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 border border-red-100">
                              {shop.shopName?.charAt(0) || "S"}
                            </div>
                          )}
                          <div>
                            <Link
                              to={`/myshop/${shop._id}`}
                              className="text-xs font-semibold text-slate-800 leading-snug hover:text-red-600 block"
                            >
                              {shop.shopName || "Unnamed Outlet"}
                            </Link>
                            <div className="text-[11px] text-slate-400 font-normal mt-0.5 flex items-center gap-1.5 flex-wrap">
                              <span>👤 {shop.ownerName || "Owner N/A"}</span>
                              {district !== "—" && (
                                <span className="px-1.5 py-0.2 rounded bg-slate-100 text-[9px] font-medium text-slate-600 border border-slate-200">
                                  {district}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Property Badge */}
                        <div>
                          {isOwn ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircleIcon className="w-3 h-3 text-emerald-600" />
                              <span>Owned</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                              <span>Rented</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Details Box */}
                      <div className="bg-slate-50 rounded-md p-2.5 text-xs space-y-1.5 border border-slate-100">
                        <div className="flex items-start gap-1.5 text-slate-600 text-[11px]">
                          <MapPinIcon className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <div className="flex-1">
                            <p className="line-clamp-2">{shop.address || "Address not provided"}</p>
                            {shop.location && (
                              <a
                                href={shop.location}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-red-600 hover:underline font-medium inline-flex items-center gap-0.5 text-[10px] mt-0.5"
                              >
                                <span>Google Maps</span>
                                <ArrowTopRightOnSquareIcon className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>

                        {/* Contacts */}
                        <div className="pt-1.5 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-600">
                          {shop.phone ? (
                            <a href={`tel:${shop.phone}`} className="hover:text-red-600 font-medium">
                              📞 {shop.phone}
                            </a>
                          ) : (
                            <span className="text-slate-400">No phone</span>
                          )}
                          {shop.email && (
                            <a href={`mailto:${shop.email}`} className="text-slate-400 hover:text-red-600 truncate max-w-[140px]">
                              ✉️ {shop.email}
                            </a>
                          )}
                        </div>
                      </div>

                      {/* Footer Actions */}
                      <div className="flex items-center justify-between pt-1">
                        <Link
                          to={`/myshop/${shop._id}`}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:underline"
                        >
                          <ClipboardDocumentCheckIcon className="w-3.5 h-3.5" />
                          <span>Audit History →</span>
                        </Link>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleView(shop)}
                            className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-slate-100"
                            title="View"
                          >
                            <EyeIcon className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(shop)}
                            className="p-1 rounded text-slate-400 hover:text-emerald-600 hover:bg-slate-100"
                            title="Edit"
                          >
                            <PencilSquareIcon className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteClick(shop)}
                            className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-slate-100"
                            title="Delete"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="bg-white rounded-lg p-8 border border-slate-200/80 text-center text-slate-400 text-xs">
                  No outlets found matching your filters.
                </div>
              )}
            </div>
          </>
        )}

        {/* ── 5. Pagination Footer (Exact Reports Pattern) ── */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between bg-white px-4 py-3 rounded-lg border border-slate-200/80 shadow-xs flex-wrap gap-2">
            <span className="text-[11px] text-slate-500">
              Showing Page <strong className="text-slate-800">{currentPage}</strong> of{" "}
              <strong className="text-slate-800">{totalPages}</strong> ({totalItems} total outlets)
            </span>

            <div className="flex items-center gap-1">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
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
                onClick={() => setCurrentPage(1)}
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
                    onClick={() => setCurrentPage(page)}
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
                  onClick={() => setCurrentPage(totalPages)}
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
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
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

        {/* ── 6. Delete Confirmation Modal ── */}
        {isConfirmDialogOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs px-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-sm p-5 border border-slate-200 animate-in fade-in duration-150">
              <div className="flex items-center justify-center w-11 h-11 bg-red-50 text-red-600 rounded-full mx-auto mb-3 border border-red-100">
                <ExclamationTriangleIcon className="w-5 h-5" />
              </div>
              <h2 className="text-sm font-bold text-slate-900 text-center mb-1">
                Delete Franchise Outlet?
              </h2>
              <p className="text-xs text-slate-500 text-center mb-5 leading-relaxed">
                <span className="font-semibold text-slate-700">{shopToDelete?.shopName}</span> will be
                permanently removed. This cannot be undone.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setShopToDelete(null);
                    setConfirmDialogOpen(false);
                  }}
                  className="flex-1 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  className="flex-1 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors shadow-xs"
                >
                  Yes, Delete
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default MyShop;
