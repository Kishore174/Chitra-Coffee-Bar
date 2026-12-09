import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import dayjs from "dayjs";
import toast from "react-hot-toast";
import {
  CalendarDaysIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  PlusIcon,
  FunnelIcon,
  ArrowPathIcon,
  TrashIcon,
  XMarkIcon,
  UserIcon,
  BriefcaseIcon,
  ArrowRightOnRectangleIcon,
  DocumentTextIcon,
  ChatBubbleLeftEllipsisIcon,
  ExclamationTriangleIcon,
  CheckBadgeIcon,
} from "@heroicons/react/24/outline";
import {
  createStaffRequest,
  getMyStaffRequests,
  deleteStaffRequest,
} from "../../API/leaveRequest";
import Loader from "../Loader";
import { useAuth } from "../../context/AuthProvider";

const CATEGORIES = [
  { id: "all", label: "All Requests" },
  { id: "permission", label: "Permission", icon: ClockIcon, color: "text-blue-600 bg-blue-50 border-blue-200" },
  { id: "leave", label: "Leave", icon: CalendarDaysIcon, color: "text-purple-600 bg-purple-50 border-purple-200" },
  { id: "ot", label: "Overtime (OT)", icon: BriefcaseIcon, color: "text-amber-600 bg-amber-50 border-amber-200" },
  { id: "resignation", label: "Resignation", icon: ArrowRightOnRectangleIcon, color: "text-rose-600 bg-rose-50 border-rose-200" },
];

const MyRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeCategory, setActiveCategory] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modal State
  const [isCreateModalOpen, setCreateModalOpen] = useState(false);
  const [modalCategory, setModalCategory] = useState("permission");
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    // Common
    reason: "",
    // Permission
    permissionDate: dayjs().format("YYYY-MM-DD"),
    startTime: "09:00",
    endTime: "11:00",
    permissionHours: 2,
    // Leave
    leaveType: "casual",
    fromDate: dayjs().format("YYYY-MM-DD"),
    toDate: dayjs().format("YYYY-MM-DD"),
    totalDays: 1,
    // OT
    otDate: dayjs().format("YYYY-MM-DD"),
    otHours: 2,
    outletVisited: "",
    tasksCompleted: "",
    // Resignation
    noticeDate: dayjs().format("YYYY-MM-DD"),
    lastWorkingDate: dayjs().add(30, "day").format("YYYY-MM-DD"),
    handoverNotes: "",
  });

  // Cancel Confirmation Modal
  const [requestToCancel, setRequestToCancel] = useState(null);

  const { user } = useAuth();

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getMyStaffRequests(activeCategory !== "all" ? activeCategory : undefined);
      setRequests(res.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load requests");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [activeCategory]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchRequests();
  };

  // Form field change handler
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };

      // Calculate total leave days automatically
      if (name === "fromDate" || name === "toDate") {
        const from = dayjs(name === "fromDate" ? value : prev.fromDate);
        const to = dayjs(name === "toDate" ? value : prev.toDate);
        if (to.isAfter(from) || to.isSame(from, "day")) {
          updated.totalDays = to.diff(from, "day") + 1;
        }
      }

      // Calculate permission hours automatically
      if (name === "startTime" || name === "endTime") {
        const start = name === "startTime" ? value : prev.startTime;
        const end = name === "endTime" ? value : prev.endTime;
        if (start && end) {
          const [sh, sm] = start.split(":").map(Number);
          const [eh, em] = end.split(":").map(Number);
          const diffMinutes = eh * 60 + em - (sh * 60 + sm);
          if (diffMinutes > 0) {
            updated.permissionHours = +(diffMinutes / 60).toFixed(1);
          }
        }
      }

      return updated;
    });
  };

  // Submit request
  const handleSubmitRequest = async (e) => {
    e.preventDefault();
    if (!formData.reason || !formData.reason.trim()) {
      toast.error("Please provide a reason for the request");
      return;
    }

    if (modalCategory === "leave") {
      if (dayjs(formData.toDate).isBefore(dayjs(formData.fromDate))) {
        toast.error("To date cannot be earlier than from date");
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        category: modalCategory,
        reason: formData.reason,
        // Category specific
        ...(modalCategory === "permission" && {
          permissionDate: formData.permissionDate,
          startTime: formData.startTime,
          endTime: formData.endTime,
          permissionHours: formData.permissionHours,
        }),
        ...(modalCategory === "leave" && {
          leaveType: formData.leaveType,
          fromDate: formData.fromDate,
          toDate: formData.toDate,
          totalDays: formData.totalDays,
        }),
        ...(modalCategory === "ot" && {
          otDate: formData.otDate,
          otHours: Number(formData.otHours),
          outletVisited: formData.outletVisited,
          tasksCompleted: formData.tasksCompleted,
        }),
        ...(modalCategory === "resignation" && {
          noticeDate: formData.noticeDate,
          lastWorkingDate: formData.lastWorkingDate,
          handoverNotes: formData.handoverNotes,
        }),
      };

      await createStaffRequest(payload);
      toast.success(`${modalCategory.toUpperCase()} request submitted successfully`);
      setCreateModalOpen(false);
      setFormData((prev) => ({
        ...prev,
        reason: "",
        outletVisited: "",
        tasksCompleted: "",
        handoverNotes: "",
      }));
      fetchRequests();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to submit request");
    } finally {
      setSubmitting(false);
    }
  };

  // Cancel request
  const handleConfirmCancel = async () => {
    if (!requestToCancel) return;
    try {
      await deleteStaffRequest(requestToCancel._id);
      toast.success("Request cancelled successfully");
      setRequests((prev) => prev.filter((r) => r._id !== requestToCancel._id));
      setRequestToCancel(null);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to cancel request");
    }
  };

  // Filtered requests based on activeCategory and statusFilter
  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      const cat = r.category || "leave";
      if (activeCategory !== "all" && cat !== activeCategory) return false;
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      return true;
    });
  }, [requests, activeCategory, statusFilter]);

  // Executive KPI Metrics Calculation
  const metrics = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    let permissionCount = 0;
    let leaveCount = 0;
    let otCount = 0;

    requests.forEach((r) => {
      if (r.status === "pending") pending++;
      else if (r.status === "approved") approved++;
      else if (r.status === "rejected") rejected++;

      const c = r.category || "leave";
      if (c === "permission") permissionCount++;
      else if (c === "leave") leaveCount++;
      else if (c === "ot") otCount++;
    });

    return {
      total: requests.length,
      pending,
      approved,
      rejected,
      permissionCount,
      leaveCount,
      otCount,
    };
  }, [requests]);

  return (
    <div className="min-h-screen poppins-regular text-slate-700 text-xs pb-10 font-sans">
      <div className="max-w-7xl mx-auto space-y-4">

        {/* ── 1. Top Header & Operations Intelligence Bar (Exact Reports Pattern) ── */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 bg-white p-3.5 rounded-lg border border-slate-200/80 shadow-xs">
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="h-2 w-2 rounded-full bg-red-600 animate-pulse"></span>
              <span className="text-[10px] font-medium uppercase tracking-wider text-red-600">
                STAFF REQUEST PORTAL
              </span>
              <span className="px-1.5 py-0.2 rounded bg-slate-100 text-[9px] font-medium text-slate-500 border border-slate-200">
                Self Service Desk
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-semibold text-slate-800 tracking-tight mt-0.5">
              My Requests & Work Entitlements
            </h1>
            <p className="text-[11px] text-slate-400 mt-0.5 font-normal">
              Submit and track your requests for short permissions, planned leaves, overtime duty claims, and formal resignations.
            </p>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            <div className="flex items-center bg-slate-100 rounded-md px-2.5 py-1.5 border border-slate-200 text-xs">
              <FunnelIcon className="w-3.5 h-3.5 text-slate-500 mr-1.5" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent text-slate-700 outline-none cursor-pointer pr-1 font-medium text-xs"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>

            {/* Refresh */}
            <button
              onClick={handleRefresh}
              title="Refresh Requests"
              className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-red-600 transition-colors bg-white shadow-xs"
            >
              <ArrowPathIcon className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-red-600" : ""}`} />
            </button>

            {/* Primary New Request CTA */}
            <button
              onClick={() => setCreateModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors shadow-xs"
            >
              <PlusIcon className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>New Request</span>
            </button>
          </div>
        </div>

        {/* ── 2. Top Summary KPI Ribbon (Exact Reports 4-Card Pattern) ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
          {/* Total Submissions */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider truncate">
                Total Requests
              </span>
              <span className="p-1.5 rounded-md bg-red-50 text-red-600 group-hover:bg-red-600 group-hover:text-white transition-colors shrink-0">
                <DocumentTextIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-xl font-semibold text-slate-800">{metrics.total}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                Submitted by you
              </p>
            </div>
          </div>

          {/* Pending Reviews */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-amber-600 uppercase tracking-wider truncate">
                Pending Approval
              </span>
              <span className="p-1.5 rounded-md bg-amber-50 text-amber-600 group-hover:bg-amber-500 group-hover:text-white transition-colors shrink-0">
                <ClockIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-xl font-semibold text-amber-700">{metrics.pending}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                Awaiting manager decision
              </p>
            </div>
          </div>

          {/* Approved */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-emerald-600 uppercase tracking-wider truncate">
                Approved
              </span>
              <span className="p-1.5 rounded-md bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors shrink-0">
                <CheckCircleIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-xl font-semibold text-emerald-700">{metrics.approved}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                Sanctioned requests
              </p>
            </div>
          </div>

          {/* Permissions & OT */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-blue-600 uppercase tracking-wider truncate">
                Short Requests
              </span>
              <span className="p-1.5 rounded-md bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors shrink-0">
                <CheckBadgeIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <div className="flex items-baseline gap-1">
                <h3 className="text-xl font-semibold text-blue-700">{metrics.permissionCount}</h3>
                <span className="text-[10px] text-slate-400">Perm</span>
                <span className="text-slate-300">•</span>
                <span className="text-base font-semibold text-amber-700">{metrics.otCount}</span>
                <span className="text-[10px] text-slate-400">OT</span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                Work adjustments logged
              </p>
            </div>
          </div>
        </div>

        {/* ── 3. Interactive Category Segment Strip ── */}
        <div className="bg-white p-2 rounded-lg border border-slate-200/80 shadow-xs flex items-center gap-1.5 overflow-x-auto">
          {CATEGORIES.map((cat) => {
            const isSelected = activeCategory === cat.id;
            const Icon = cat.icon || DocumentTextIcon;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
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

        {/* ── 4. Main Requests Table (Desktop) & Cards (Mobile) ── */}
        {loading ? (
          <div className="bg-white rounded-lg p-12 border border-slate-200/80 shadow-xs flex items-center justify-center min-h-[300px]">
            <Loader />
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="bg-white rounded-lg p-12 border border-slate-200/80 shadow-xs text-center">
            <DocumentTextIcon className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="text-sm font-semibold text-slate-700 mb-0.5">No Requests Found</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mb-4">
              {activeCategory !== "all" || statusFilter !== "all"
                ? "No entries match your category or status filter."
                : "You haven't submitted any requests yet. Click below to submit your first request."}
            </p>
            <button
              onClick={() => setCreateModalOpen(true)}
              className="px-3.5 py-1.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors shadow-xs"
            >
              + Create Request
            </button>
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
                      <th className="px-4 py-3 text-left">Category</th>
                      <th className="px-4 py-3 text-left">Timing / Dates</th>
                      <th className="px-4 py-3 text-left">Reason & Scope</th>
                      <th className="px-4 py-3 text-left">Status</th>
                      <th className="px-4 py-3 text-left">Reviewed By</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {filteredRequests.map((req, index) => {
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

                          {/* Timing / Dates */}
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
                                  ⚡ {req.otHours} Hours Overtime
                                </div>
                                {req.outletVisited && (
                                  <div className="text-[10px] text-slate-400 truncate max-w-xs">
                                    Outlet: {req.outletVisited}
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

                          {/* Reason & Scope */}
                          <td className="px-4 py-3">
                            <p className="text-xs text-slate-700 font-normal line-clamp-2 max-w-xs" title={req.reason}>
                              {req.reason}
                            </p>
                            {req.adminRemarks && (
                              <div className="mt-1 flex items-start gap-1 text-[10px] text-slate-500 bg-slate-50 p-1.5 rounded border border-slate-200">
                                <ChatBubbleLeftEllipsisIcon className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                                <span>
                                  <strong className="text-slate-600">Admin Remarks:</strong> {req.adminRemarks}
                                </span>
                              </div>
                            )}
                          </td>

                          {/* Status Badge */}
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
                                <span>Pending</span>
                              </span>
                            )}
                          </td>

                          {/* Reviewed By */}
                          <td className="px-4 py-3">
                            {req.reviewedBy ? (
                              <div className="text-[11px] text-slate-600">
                                <span className="font-semibold text-slate-700">{req.reviewedBy.name || "Manager"}</span>
                                {req.reviewedAt && (
                                  <div className="text-[10px] text-slate-400">
                                    {dayjs(req.reviewedAt).format("DD MMM, HH:mm")}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400 text-[11px]">—</span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="px-4 py-3 text-right">
                            {isPending ? (
                              <button
                                onClick={() => setRequestToCancel(req)}
                                className="px-2.5 py-1 rounded-md text-[11px] font-medium text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors shadow-2xs"
                                title="Cancel this pending request"
                              >
                                Cancel
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-400">Resolved</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile / Tablet Cards View */}
            <div className="lg:hidden space-y-2.5">
              {filteredRequests.map((req, index) => {
                const category = req.category || "leave";
                const isPending = req.status === "pending";
                const isApproved = req.status === "approved";
                const isRejected = req.status === "rejected";

                return (
                  <div
                    key={req._id || index}
                    className="bg-white rounded-lg p-3.5 border border-slate-200/80 shadow-xs space-y-2.5"
                  >
                    {/* Header: Category Badge + Status */}
                    <div className="flex items-center justify-between gap-2">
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
                        {category}
                      </span>

                      <div>
                        {isApproved ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircleIcon className="w-3 h-3 text-emerald-600" />
                            <span>Approved</span>
                          </span>
                        ) : isRejected ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-rose-50 text-rose-700 border border-rose-200">
                            <XCircleIcon className="w-3 h-3 text-rose-600" />
                            <span>Rejected</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                            <ClockIcon className="w-3 h-3 text-amber-600" />
                            <span>Pending</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Timing & Dates Box */}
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
                            📅 {dayjs(req.otDate).format("DD MMM YYYY")} • ⚡ {req.otHours}h Overtime
                          </div>
                          {req.outletVisited && (
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              Outlet: {req.outletVisited}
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
                            Notice Date: {dayjs(req.noticeDate).format("DD MMM YYYY")}
                          </div>
                        </div>
                      )}

                      <div className="pt-1.5 border-t border-slate-200/60 text-[11px] text-slate-700">
                        <strong>Reason:</strong> {req.reason}
                      </div>

                      {req.adminRemarks && (
                        <div className="text-[10px] text-slate-500 bg-white p-1.5 rounded border border-slate-200 mt-1">
                          <strong>Manager Remarks:</strong> {req.adminRemarks}
                        </div>
                      )}
                    </div>

                    {/* Bottom Action */}
                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                      <span>Submitted {dayjs(req.createdAt).format("DD MMM YYYY")}</span>
                      {isPending && (
                        <button
                          onClick={() => setRequestToCancel(req)}
                          className="px-2.5 py-1 text-xs text-rose-600 hover:bg-rose-50 font-semibold rounded border border-rose-200"
                        >
                          Cancel Request
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ── 5. New Request Modal ── */}
        {isCreateModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs px-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-5 border border-slate-200 animate-in fade-in duration-150 max-h-[90vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Submit New Staff Request</h3>
                  <p className="text-[11px] text-slate-400">Choose request category and fill in the details below</p>
                </div>
                <button
                  onClick={() => setCreateModalOpen(false)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                >
                  <XMarkIcon className="w-5 h-5" />
                </button>
              </div>

              {/* Category Tab Selector */}
              <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-lg my-4">
                {[
                  { id: "permission", label: "Permission", icon: ClockIcon },
                  { id: "leave", label: "Leave", icon: CalendarDaysIcon },
                  { id: "ot", label: "OT Claim", icon: BriefcaseIcon },
                  { id: "resignation", label: "Resignation", icon: ArrowRightOnRectangleIcon },
                ].map((cat) => {
                  const Icon = cat.icon;
                  const isSelected = modalCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setModalCategory(cat.id)}
                      className={`flex flex-col items-center justify-center py-2 px-1 rounded-md text-[11px] font-medium transition-all ${
                        isSelected
                          ? "bg-white text-red-600 shadow-xs font-semibold"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      <Icon className="w-4 h-4 mb-0.5" />
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Form Formats */}
              <form onSubmit={handleSubmitRequest} className="space-y-3.5">
                {/* ── PERMISSION FIELDS ── */}
                {modalCategory === "permission" && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                        Permission Date
                      </label>
                      <input
                        type="date"
                        name="permissionDate"
                        value={formData.permissionDate}
                        onChange={handleInputChange}
                        className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                          Start Time
                        </label>
                        <input
                          type="time"
                          name="startTime"
                          value={formData.startTime}
                          onChange={handleInputChange}
                          className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                          End Time
                        </label>
                        <input
                          type="time"
                          name="endTime"
                          value={formData.endTime}
                          onChange={handleInputChange}
                          className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                          required
                        />
                      </div>
                    </div>

                    <div className="text-[11px] text-blue-600 bg-blue-50 p-2 rounded border border-blue-100 flex items-center justify-between">
                      <span>Calculated Duration:</span>
                      <strong className="font-semibold">{formData.permissionHours} Hour(s)</strong>
                    </div>
                  </div>
                )}

                {/* ── LEAVE FIELDS ── */}
                {modalCategory === "leave" && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                        Leave Type
                      </label>
                      <select
                        name="leaveType"
                        value={formData.leaveType}
                        onChange={handleInputChange}
                        className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                      >
                        <option value="casual">Casual Leave (CL)</option>
                        <option value="sick">Sick Leave (SL)</option>
                        <option value="personal">Personal Leave</option>
                        <option value="emergency">Emergency Leave</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                          From Date
                        </label>
                        <input
                          type="date"
                          name="fromDate"
                          value={formData.fromDate}
                          onChange={handleInputChange}
                          className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                          To Date
                        </label>
                        <input
                          type="date"
                          name="toDate"
                          value={formData.toDate}
                          onChange={handleInputChange}
                          className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                          required
                        />
                      </div>
                    </div>

                    <div className="text-[11px] text-purple-600 bg-purple-50 p-2 rounded border border-purple-100 flex items-center justify-between">
                      <span>Total Leave Count:</span>
                      <strong className="font-semibold">{formData.totalDays} Day(s)</strong>
                    </div>
                  </div>
                )}

                {/* ── OT (OVERTIME) FIELDS ── */}
                {modalCategory === "ot" && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                          OT Date
                        </label>
                        <input
                          type="date"
                          name="otDate"
                          value={formData.otDate}
                          onChange={handleInputChange}
                          className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                          OT Hours
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          min="0.5"
                          max="12"
                          name="otHours"
                          value={formData.otHours}
                          onChange={handleInputChange}
                          className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                        Outlet Visited / Duty Station
                      </label>
                      <input
                        type="text"
                        name="outletVisited"
                        placeholder="e.g. CCB Trichy Main Branch"
                        value={formData.outletVisited}
                        onChange={handleInputChange}
                        className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                      />
                    </div>
                  </div>
                )}

                {/* ── RESIGNATION FIELDS ── */}
                {modalCategory === "resignation" && (
                  <div className="space-y-3">
                    <div className="p-2.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[11px] leading-relaxed">
                      ⚠️ <strong>Formal Notice:</strong> Resignation submissions are reviewed directly by senior management. Standard notice period policies apply.
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                          Notice Submission Date
                        </label>
                        <input
                          type="date"
                          name="noticeDate"
                          value={formData.noticeDate}
                          onChange={handleInputChange}
                          className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                          Proposed Last Working Day
                        </label>
                        <input
                          type="date"
                          name="lastWorkingDate"
                          value={formData.lastWorkingDate}
                          onChange={handleInputChange}
                          className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                        Handover Plan / Responsibilities Note
                      </label>
                      <textarea
                        rows={2}
                        name="handoverNotes"
                        placeholder="Details of route handover, pending audits, or asset return schedule..."
                        value={formData.handoverNotes}
                        onChange={handleInputChange}
                        className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                      />
                    </div>
                  </div>
                )}

                {/* ── COMMON REASON ── */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                    Reason / Explanation <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    name="reason"
                    placeholder="Provide a clear, detailed reason for this request..."
                    value={formData.reason}
                    onChange={handleInputChange}
                    className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                    required
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setCreateModalOpen(false)}
                    className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-md text-xs font-medium transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-1.5 bg-red-600 hover:bg-red-700 disabled:bg-slate-300 text-white rounded-md text-xs font-semibold shadow-xs transition-colors"
                  >
                    {submitting ? "Submitting..." : `Submit ${modalCategory.toUpperCase()}`}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── 6. Cancel Confirmation Modal ── */}
        {requestToCancel && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs px-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-sm p-5 border border-slate-200 animate-in fade-in duration-150">
              <div className="flex items-center justify-center w-11 h-11 bg-rose-50 text-rose-600 rounded-full mx-auto mb-3 border border-rose-100">
                <ExclamationTriangleIcon className="w-5 h-5" />
              </div>
              <h2 className="text-sm font-bold text-slate-900 text-center mb-1">
                Cancel Pending Request?
              </h2>
              <p className="text-xs text-slate-500 text-center mb-5 leading-relaxed">
                Are you sure you want to cancel this pending{" "}
                <strong className="text-slate-700 capitalize">
                  {requestToCancel.category || "leave"}
                </strong>{" "}
                request? This action cannot be reversed.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setRequestToCancel(null)}
                  className="flex-1 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors"
                >
                  Keep Request
                </button>
                <button
                  onClick={handleConfirmCancel}
                  className="flex-1 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-md transition-colors shadow-xs"
                >
                  Yes, Cancel
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default MyRequests;
