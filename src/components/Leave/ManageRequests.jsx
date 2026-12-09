import React, { useState, useEffect, useCallback, useMemo } from "react";
import dayjs from "dayjs";
import toast from "react-hot-toast";
import {
  CalendarDaysIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  FunnelIcon,
  ArrowPathIcon,
  XMarkIcon,
  UserIcon,
  BriefcaseIcon,
  ArrowRightOnRectangleIcon,
  DocumentTextIcon,
  ArrowDownTrayIcon,
  ChatBubbleLeftEllipsisIcon,
  CheckIcon,
  HandThumbDownIcon,
  HandThumbUpIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";
import {
  getAllStaffRequests,
  updateStaffRequestStatus,
} from "../../API/leaveRequest";
import Loader from "../Loader";
import { useAuth } from "../../context/AuthProvider";

const CATEGORIES = [
  { id: "all", label: "All Categories" },
  { id: "permission", label: "Permissions", icon: ClockIcon },
  { id: "leave", label: "Leaves", icon: CalendarDaysIcon },
  { id: "ot", label: "Overtime (OT)", icon: BriefcaseIcon },
  { id: "resignation", label: "Resignations", icon: ArrowRightOnRectangleIcon },
];

const ManageRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // Filters
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("");
  const [searchEmployee, setSearchEmployee] = useState("");
  const [startDate, setStartDate] = useState(dayjs().startOf("month").format("YYYY-MM-DD"));
  const [endDate, setEndDate] = useState(dayjs().add(1, "month").format("YYYY-MM-DD"));

  // Decision Modal
  const [activeDecisionRequest, setActiveDecisionRequest] = useState(null);
  const [decisionAction, setDecisionAction] = useState("approved"); // 'approved' | 'rejected'
  const [adminRemarks, setAdminRemarks] = useState("");
  const [updating, setUpdating] = useState(false);

  const { user } = useAuth();

  // Active filters count
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (categoryFilter !== "all") count++;
    if (statusFilter && statusFilter !== "all") count++;
    if (searchEmployee) count++;
    if (startDate) count++;
    if (endDate) count++;
    return count;
  }, [categoryFilter, statusFilter, searchEmployee, startDate, endDate]);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAllStaffRequests(
        statusFilter || undefined,
        startDate || undefined,
        endDate || undefined,
        categoryFilter !== "all" ? categoryFilter : undefined
      );
      setRequests(res.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to fetch staff requests");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [categoryFilter, statusFilter, startDate, endDate]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchRequests();
  };

  const resetFilters = () => {
    setCategoryFilter("all");
    setStatusFilter("");
    setSearchEmployee("");
    setStartDate(dayjs().startOf("month").format("YYYY-MM-DD"));
    setEndDate(dayjs().add(1, "month").format("YYYY-MM-DD"));
  };

  // Open Decision Dialog
  const handleOpenDecision = (req, action) => {
    setActiveDecisionRequest(req);
    setDecisionAction(action);
    setAdminRemarks("");
  };

  // Submit Decision
  const handleConfirmDecision = async () => {
    if (!activeDecisionRequest) return;
    setUpdating(true);
    try {
      await updateStaffRequestStatus(activeDecisionRequest._id, {
        status: decisionAction,
        adminRemarks: adminRemarks.trim(),
      });
      toast.success(
        `Request ${decisionAction === "approved" ? "Approved" : "Rejected"} successfully`
      );
      setActiveDecisionRequest(null);
      fetchRequests();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update request");
    } finally {
      setUpdating(false);
    }
  };

  // Client-side search for employee
  const displayedRequests = useMemo(() => {
    if (!searchEmployee.trim()) return requests;
    const q = searchEmployee.toLowerCase();
    return requests.filter((r) => {
      const name = (r.auditor?.name || "").toLowerCase();
      const email = (r.auditor?.email || "").toLowerCase();
      const phone = (r.auditor?.phone || "").toString();
      return name.includes(q) || email.includes(q) || phone.includes(q);
    });
  }, [requests, searchEmployee]);

  // Executive KPI Metrics Calculation
  const metrics = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    let permissionCount = 0;
    let otCount = 0;

    requests.forEach((r) => {
      if (r.status === "pending") pending++;
      else if (r.status === "approved") approved++;
      else if (r.status === "rejected") rejected++;

      const c = r.category || "leave";
      if (c === "permission") permissionCount++;
      else if (c === "ot") otCount++;
    });

    return {
      total: requests.length,
      pending,
      approved,
      rejected,
      permissionCount,
      otCount,
    };
  }, [requests]);

  // Export CSV
  const handleExportCSV = () => {
    if (displayedRequests.length === 0) {
      toast.error("No request records to export");
      return;
    }

    const headers = [
      "S.NO",
      "EMPLOYEE NAME",
      "EMAIL",
      "PHONE",
      "CATEGORY",
      "TIMING / DATES",
      "DURATION / HOURS",
      "REASON",
      "STATUS",
      "ADMIN REMARKS",
      "SUBMITTED ON",
    ];

    const rows = displayedRequests.map((r, idx) => {
      const cat = r.category || "leave";
      let timingStr = "";
      let durationStr = "";

      if (cat === "permission") {
        timingStr = `${r.permissionDate || "—"} (${r.startTime || "—"} - ${r.endTime || "—"})`;
        durationStr = `${r.permissionHours || 0} Hours`;
      } else if (cat === "leave") {
        timingStr = `${r.fromDate || "—"} to ${r.toDate || "—"}`;
        durationStr = `${r.totalDays || 1} Days (${r.leaveType || "casual"})`;
      } else if (cat === "ot") {
        timingStr = `${r.otDate || "—"}`;
        durationStr = `${r.otHours || 0} Hours OT`;
      } else if (cat === "resignation") {
        timingStr = `Notice: ${r.noticeDate || "—"}, Last Day: ${r.lastWorkingDate || "—"}`;
        durationStr = "Separation";
      }

      return [
        idx + 1,
        `"${(r.auditor?.name || "Staff").replace(/"/g, '""')}"`,
        `"${(r.auditor?.email || "—").replace(/"/g, '""')}"`,
        `"${(r.auditor?.phone || "—").toString().replace(/"/g, '""')}"`,
        cat.toUpperCase(),
        `"${timingStr.replace(/"/g, '""')}"`,
        `"${durationStr.replace(/"/g, '""')}"`,
        `"${(r.reason || "—").replace(/"/g, '""')}"`,
        r.status.toUpperCase(),
        `"${(r.adminRemarks || "—").replace(/"/g, '""')}"`,
        dayjs(r.createdAt).format("YYYY-MM-DD HH:mm"),
      ];
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [
        "CHITRA COFFEE BAR - STAFF REQUESTS & ENTITLEMENTS REPORT",
        `Generated On: ${dayjs().format("YYYY-MM-DD HH:mm")}`,
        `Total Records: ${displayedRequests.length}`,
        "",
      ]
        .concat([headers.join(",")])
        .concat(rows.map((r) => r.join(",")))
        .join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Staff_Requests_${dayjs().format("YYYYMMDD_HHmm")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Exported ${displayedRequests.length} staff requests`);
  };

  return (
    <div className="min-h-screen poppins-regular text-slate-700 text-xs pb-10 font-sans">
      <div className="max-w-7xl mx-auto space-y-4">

        {/* ── 1. Top Operations Intelligence Header (Exact Reports Pattern) ── */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 bg-white p-3.5 rounded-lg border border-slate-200/80 shadow-xs">
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="h-2 w-2 rounded-full bg-red-600 animate-pulse"></span>
              <span className="text-[10px] font-medium uppercase tracking-wider text-red-600">
                OPERATIONS HR & APPROVALS
              </span>
              <span className="px-1.5 py-0.2 rounded bg-slate-100 text-[9px] font-medium text-slate-500 border border-slate-200">
                Management Console
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-semibold text-slate-800 tracking-tight mt-0.5">
              Staff Request Management Console
            </h1>
            <p className="text-[11px] text-slate-400 mt-0.5 font-normal">
              Review, sanction, or decline field auditor submissions for permissions, planned leaves, overtime duty, and resignations.
            </p>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Filters Toggle */}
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

            {/* Export CSV */}
            <button
              onClick={handleExportCSV}
              disabled={displayedRequests.length === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-medium transition-colors shadow-xs"
            >
              <ArrowDownTrayIcon className="w-3.5 h-3.5 text-emerald-200" />
              <span>Export CSV</span>
            </button>

            {/* Refresh */}
            <button
              onClick={handleRefresh}
              title="Refresh Requests"
              className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-red-600 transition-colors bg-white shadow-xs"
            >
              <ArrowPathIcon className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-red-600" : ""}`} />
            </button>
          </div>
        </div>

        {/* ── 2. Top Summary KPI Ribbon (Exact Reports 4-Card Pattern) ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
          {/* Pending Reviews */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-amber-600 uppercase tracking-wider truncate">
                Pending Action
              </span>
              <span className="p-1.5 rounded-md bg-amber-50 text-amber-600 group-hover:bg-amber-500 group-hover:text-white transition-colors shrink-0">
                <ClockIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-xl font-semibold text-amber-700">{metrics.pending}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                Awaiting your sign-off
              </p>
            </div>
          </div>

          {/* Approved */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-emerald-600 uppercase tracking-wider truncate">
                Approved Total
              </span>
              <span className="p-1.5 rounded-md bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors shrink-0">
                <CheckCircleIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-xl font-semibold text-emerald-700">{metrics.approved}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                Granted requests
              </p>
            </div>
          </div>

          {/* Rejected */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-rose-600 uppercase tracking-wider truncate">
                Declined
              </span>
              <span className="p-1.5 rounded-md bg-rose-50 text-rose-600 group-hover:bg-rose-600 group-hover:text-white transition-colors shrink-0">
                <XCircleIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-xl font-semibold text-rose-600">{metrics.rejected}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                Turned down with remarks
              </p>
            </div>
          </div>

          {/* Submissions Count */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider truncate">
                Total Submissions
              </span>
              <span className="p-1.5 rounded-md bg-red-50 text-red-600 group-hover:bg-red-600 group-hover:text-white transition-colors shrink-0">
                <DocumentTextIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-xl font-semibold text-slate-800">{metrics.total}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                Across all categories
              </p>
            </div>
          </div>
        </div>

        {/* ── 3. Advanced Collapsible Filter Console (Exact Reports Pattern) ── */}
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
                {activeFilterCount > 0 ? `${activeFilterCount} active filters applied` : "No filters applied"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {/* Category */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Category
                </label>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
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
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                >
                  <option value="">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              {/* Start Date */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                />
              </div>

              {/* End Date */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                />
              </div>

              {/* Search Employee */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Employee Search
                </label>
                <input
                  type="text"
                  placeholder="Search staff name..."
                  value={searchEmployee}
                  onChange={(e) => setSearchEmployee(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            {/* Filter Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <button
                  onClick={fetchRequests}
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
                {displayedRequests.length > 0 && `Showing ${displayedRequests.length} requests`}
              </span>
            </div>
          </div>
        )}

        {/* ── 4. Quick Category Segment Strip ── */}
        <div className="bg-white p-2 rounded-lg border border-slate-200/80 shadow-xs flex items-center gap-1.5 overflow-x-auto">
          {CATEGORIES.map((cat) => {
            const isSelected = categoryFilter === cat.id;
            const Icon = cat.icon || DocumentTextIcon;
            return (
              <button
                key={cat.id}
                onClick={() => setCategoryFilter(cat.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all whitespace-nowrap ${
                  isSelected
                    ? "bg-red-600 text-white shadow-xs font-semibold"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                {cat.id !== "all" && <Icon className="w-3.5 h-3.5" />}
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* ── 5. Main Requests Management Table (Desktop) & Cards (Mobile) ── */}
        {loading ? (
          <div className="bg-white rounded-lg p-12 border border-slate-200/80 shadow-xs flex items-center justify-center min-h-[300px]">
            <Loader />
          </div>
        ) : displayedRequests.length === 0 ? (
          <div className="bg-white rounded-lg p-12 border border-slate-200/80 shadow-xs text-center">
            <DocumentTextIcon className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="text-sm font-semibold text-slate-700 mb-0.5">No Requests Pending Review</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              All staff requests matching your filter criteria have been addressed.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block bg-white rounded-lg border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200/80">
                  <thead className="bg-slate-50/80 text-slate-500 font-semibold text-[11px] uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 text-left w-12">#</th>
                      <th className="px-4 py-3 text-left">Staff Member</th>
                      <th className="px-4 py-3 text-left">Category</th>
                      <th className="px-4 py-3 text-left">Timing / Schedule</th>
                      <th className="px-4 py-3 text-left">Reason & Scope</th>
                      <th className="px-4 py-3 text-left">Status</th>
                      <th className="px-4 py-3 text-right">Review Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {displayedRequests.map((req, index) => {
                      const category = req.category || "leave";
                      const isPending = req.status === "pending";
                      const isApproved = req.status === "approved";
                      const isRejected = req.status === "rejected";

                      return (
                        <tr
                          key={req._id || index}
                          className="hover:bg-slate-50/70 transition-colors duration-150"
                        >
                          {/* S.No */}
                          <td className="px-4 py-3 text-[11px] font-normal text-slate-400">
                            {index + 1}
                          </td>

                          {/* Staff Member */}
                          <td className="px-4 py-3">
                            <div className="flex items-start gap-2.5">
                              <div className="w-8 h-8 rounded-md bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 border border-slate-200">
                                {req.auditor?.name ? req.auditor.name.charAt(0) : "S"}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-slate-800 truncate">
                                  {req.auditor?.name || "Staff Member"}
                                </div>
                                <div className="text-[11px] text-slate-400 font-normal truncate mt-0.5">
                                  {req.auditor?.phone || req.auditor?.email || "No contact"}
                                </div>
                                {req.auditor?.role && (
                                  <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded bg-slate-100 text-[9px] font-medium text-slate-500 border border-slate-200 capitalize">
                                    {req.auditor.role}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Category Badge */}
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${
                                category === "permission"
                                  ? "bg-blue-50 text-blue-700 border-blue-200"
                                  : category === "leave"
                                  ? "bg-purple-50 text-purple-700 border-purple-200"
                                  : category === "ot"
                                  ? "bg-amber-50 text-amber-700 border-amber-200"
                                  : "bg-rose-50 text-rose-700 border-rose-200"
                              }`}
                            >
                              {category === "permission" && <ClockIcon className="w-3 h-3" />}
                              {category === "leave" && <CalendarDaysIcon className="w-3 h-3" />}
                              {category === "ot" && <BriefcaseIcon className="w-3 h-3" />}
                              {category === "resignation" && <ArrowRightOnRectangleIcon className="w-3 h-3" />}
                              <span>{category}</span>
                            </span>
                            {category === "leave" && req.leaveType && (
                              <div className="text-[10px] text-slate-400 capitalize mt-0.5">
                                Type: {req.leaveType}
                              </div>
                            )}
                          </td>

                          {/* Timing / Schedule */}
                          <td className="px-4 py-3">
                            {category === "permission" && (
                              <div className="space-y-0.5">
                                <div className="text-xs font-semibold text-slate-800">
                                  {req.permissionDate ? dayjs(req.permissionDate).format("DD MMM YYYY") : "—"}
                                </div>
                                <div className="text-[11px] text-slate-500 font-medium">
                                  ⏱️ {req.startTime || "—"} to {req.endTime || "—"} ({req.permissionHours || 0} hrs)
                                </div>
                              </div>
                            )}
                            {category === "leave" && (
                              <div className="space-y-0.5">
                                <div className="text-xs font-semibold text-slate-800">
                                  {req.fromDate ? dayjs(req.fromDate).format("DD MMM YYYY") : "—"}
                                  {" → "}
                                  {req.toDate ? dayjs(req.toDate).format("DD MMM YYYY") : "—"}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  Duration: <strong className="text-slate-700 font-semibold">{req.totalDays || 1} day(s)</strong>
                                </div>
                              </div>
                            )}
                            {category === "ot" && (
                              <div className="space-y-0.5">
                                <div className="text-xs font-semibold text-slate-800">
                                  {req.otDate ? dayjs(req.otDate).format("DD MMM YYYY") : "—"}
                                </div>
                                <div className="text-[11px] text-amber-700 font-medium">
                                  ⚡ {req.otHours} Hours OT Claim
                                </div>
                                {req.outletVisited && (
                                  <div className="text-[10px] text-slate-400 truncate max-w-xs">
                                    Duty Station: {req.outletVisited}
                                  </div>
                                )}
                              </div>
                            )}
                            {category === "resignation" && (
                              <div className="space-y-0.5">
                                <div className="text-[11px] text-slate-500">
                                  Notice: {req.noticeDate ? dayjs(req.noticeDate).format("DD MMM YYYY") : "—"}
                                </div>
                                <div className="text-xs font-semibold text-rose-600">
                                  Last Day: {req.lastWorkingDate ? dayjs(req.lastWorkingDate).format("DD MMM YYYY") : "—"}
                                </div>
                              </div>
                            )}
                          </td>

                          {/* Reason & Remarks */}
                          <td className="px-4 py-3">
                            <p className="text-xs text-slate-700 font-normal line-clamp-2 max-w-xs" title={req.reason}>
                              {req.reason}
                            </p>
                            {req.handoverNotes && (
                              <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-1 italic">
                                Handover: {req.handoverNotes}
                              </div>
                            )}
                            {req.adminRemarks && (
                              <div className="mt-1 text-[10px] text-slate-500 bg-slate-50 p-1.5 rounded border border-slate-200">
                                <strong>Remarks:</strong> {req.adminRemarks}
                              </div>
                            )}
                          </td>

                          {/* Status */}
                          <td className="px-4 py-3">
                            {isApproved ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircleIcon className="w-3 h-3 text-emerald-600" />
                                <span>Approved</span>
                              </span>
                            ) : isRejected ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-rose-50 text-rose-700 border border-rose-200">
                                <XCircleIcon className="w-3 h-3 text-rose-600" />
                                <span>Rejected</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                                <ClockIcon className="w-3 h-3 text-amber-600" />
                                <span>Pending Review</span>
                              </span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="px-4 py-3 text-right">
                            {isPending ? (
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => handleOpenDecision(req, "approved")}
                                  className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-medium shadow-2xs transition-colors flex items-center gap-1"
                                  title="Approve request"
                                >
                                  <CheckIcon className="w-3 h-3 stroke-[2.5]" />
                                  <span>Approve</span>
                                </button>
                                <button
                                  onClick={() => handleOpenDecision(req, "rejected")}
                                  className="px-2.5 py-1 rounded-md bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-[11px] font-medium shadow-2xs transition-colors flex items-center gap-1"
                                  title="Reject request"
                                >
                                  <XMarkIcon className="w-3 h-3 stroke-[2.5]" />
                                  <span>Reject</span>
                                </button>
                              </div>
                            ) : (
                              <div className="text-[10px] text-slate-400">
                                Reviewed by {req.reviewedBy?.name || "Manager"}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Cards View */}
            <div className="lg:hidden space-y-2.5">
              {displayedRequests.map((req, index) => {
                const category = req.category || "leave";
                const isPending = req.status === "pending";
                const isApproved = req.status === "approved";
                const isRejected = req.status === "rejected";

                return (
                  <div
                    key={req._id || index}
                    className="bg-white rounded-lg p-3.5 border border-slate-200/80 shadow-xs space-y-2.5"
                  >
                    {/* Header: Staff name + Category badge */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        <div className="w-8 h-8 rounded-md bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 border border-slate-200">
                          {req.auditor?.name ? req.auditor.name.charAt(0) : "S"}
                        </div>
                        <div>
                          <h4 className="text-xs font-semibold text-slate-800">
                            {req.auditor?.name || "Staff Member"}
                          </h4>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {req.auditor?.phone || req.auditor?.email}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border shrink-0 ${
                          category === "permission"
                            ? "bg-blue-50 text-blue-700 border-blue-200"
                            : category === "leave"
                            ? "bg-purple-50 text-purple-700 border-purple-200"
                            : category === "ot"
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}
                      >
                        {category}
                      </span>
                    </div>

                    {/* Details Box */}
                    <div className="bg-slate-50 rounded-md p-2.5 text-xs space-y-1 border border-slate-100">
                      {category === "permission" && (
                        <div>
                          <div className="font-semibold text-slate-800">
                            📅 {req.permissionDate ? dayjs(req.permissionDate).format("DD MMM YYYY") : "—"}
                          </div>
                          <div className="text-[11px] text-slate-600 mt-0.5">
                            ⏱️ {req.startTime} to {req.endTime} ({req.permissionHours || 0} hrs)
                          </div>
                        </div>
                      )}
                      {category === "leave" && (
                        <div>
                          <div className="font-semibold text-slate-800">
                            📅 {dayjs(req.fromDate).format("DD MMM YYYY")} → {dayjs(req.toDate).format("DD MMM YYYY")}
                          </div>
                          <div className="text-[11px] text-slate-600 mt-0.5 capitalize">
                            Type: {req.leaveType} • {req.totalDays || 1} day(s)
                          </div>
                        </div>
                      )}
                      {category === "ot" && (
                        <div>
                          <div className="font-semibold text-slate-800">
                            📅 {dayjs(req.otDate).format("DD MMM YYYY")} • ⚡ {req.otHours}h OT
                          </div>
                          {req.outletVisited && (
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              Station: {req.outletVisited}
                            </div>
                          )}
                        </div>
                      )}
                      {category === "resignation" && (
                        <div>
                          <div className="font-semibold text-rose-700">
                            Last Day: {dayjs(req.lastWorkingDate).format("DD MMM YYYY")}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Notice: {dayjs(req.noticeDate).format("DD MMM YYYY")}
                          </div>
                        </div>
                      )}

                      <div className="pt-1.5 border-t border-slate-200/60 text-[11px] text-slate-700">
                        <strong>Reason:</strong> {req.reason}
                      </div>

                      {req.adminRemarks && (
                        <div className="text-[10px] text-slate-500 bg-white p-1.5 rounded border border-slate-200 mt-1">
                          <strong>Remarks:</strong> {req.adminRemarks}
                        </div>
                      )}
                    </div>

                    {/* Status & Review Action */}
                    <div className="flex items-center justify-between pt-1">
                      <div>
                        {isApproved ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Approved
                          </span>
                        ) : isRejected ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-rose-50 text-rose-700 border border-rose-200">
                            Rejected
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                            Pending Review
                          </span>
                        )}
                      </div>

                      {isPending && (
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleOpenDecision(req, "approved")}
                            className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold text-xs"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleOpenDecision(req, "rejected")}
                            className="px-2.5 py-1 rounded bg-white text-rose-600 border border-rose-200 font-semibold text-xs"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ── 6. Decision & Remarks Modal ── */}
        {activeDecisionRequest && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs px-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5 border border-slate-200 animate-in fade-in duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      decisionAction === "approved"
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-rose-50 text-rose-600"
                    }`}
                  >
                    {decisionAction === "approved" ? (
                      <CheckIcon className="w-4 h-4 stroke-[2.5]" />
                    ) : (
                      <XMarkIcon className="w-4 h-4 stroke-[2.5]" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">
                      {decisionAction === "approved" ? "Approve Request" : "Reject Request"}
                    </h3>
                    <p className="text-[11px] text-slate-400 capitalize">
                      Staff: {activeDecisionRequest.auditor?.name || "Employee"} • Category:{" "}
                      {activeDecisionRequest.category || "Leave"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveDecisionRequest(null)}
                  className="p-1 rounded text-slate-400 hover:text-slate-600"
                >
                  <XMarkIcon className="w-5 h-5" />
                </button>
              </div>

              {/* Request Details Preview */}
              <div className="my-3.5 bg-slate-50 rounded-lg p-3 border border-slate-200 text-xs space-y-1.5">
                <div className="text-slate-600">
                  <strong>Employee:</strong> {activeDecisionRequest.auditor?.name || "Staff Member"} (
                  {activeDecisionRequest.auditor?.phone || activeDecisionRequest.auditor?.email})
                </div>
                <div className="text-slate-600">
                  <strong>Reason Stated:</strong> {activeDecisionRequest.reason}
                </div>
              </div>

              {/* Admin Remarks Input */}
              <div className="space-y-1 mb-4">
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                  Admin Remarks / Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={adminRemarks}
                  onChange={(e) => setAdminRemarks(e.target.value)}
                  placeholder={`Add review notes or reason for ${decisionAction}...`}
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                />
              </div>

              {/* Modal Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveDecisionRequest(null)}
                  className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-md text-xs font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={updating}
                  onClick={handleConfirmDecision}
                  className={`px-4 py-1.5 text-white rounded-md text-xs font-semibold shadow-xs transition-colors ${
                    decisionAction === "approved"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-rose-600 hover:bg-rose-700"
                  }`}
                >
                  {updating
                    ? "Updating..."
                    : `Confirm ${decisionAction === "approved" ? "Approval" : "Rejection"}`}
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default ManageRequests;
