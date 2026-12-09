import React, { useState, useEffect, useCallback, useMemo } from "react";
import dayjs from "dayjs";
import toast from "react-hot-toast";
import {
  BanknotesIcon,
  CalculatorIcon,
  CheckCircleIcon,
  ClockIcon,
  ArrowDownTrayIcon,
  ArrowPathIcon,
  MagnifyingGlassIcon,
  PencilSquareIcon,
  TrashIcon,
  DocumentTextIcon,
  Cog6ToothIcon,
  CurrencyRupeeIcon,
  XMarkIcon,
  CheckBadgeIcon,
  BuildingLibraryIcon,
  CalendarDaysIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import {
  getPayrolls,
  generateMonthlyPayroll,
  updatePayrollItem,
  markPayrollPaid,
  deletePayroll,
  getSalaryStructures,
  updateSalaryStructure,
} from "../../API/payroll";
import { getHolidays, saveHoliday, deleteHoliday } from "../../API/holiday";
import Loader from "../Loader";
import PayslipModal from "./PayslipModal";

const MONTHS = [
  { value: 1, label: "January" },
  { value: 2, label: "February" },
  { value: 3, label: "March" },
  { value: 4, label: "April" },
  { value: 5, label: "May" },
  { value: 6, label: "June" },
  { value: 7, label: "July" },
  { value: 8, label: "August" },
  { value: 9, label: "September" },
  { value: 10, label: "October" },
  { value: 11, label: "November" },
  { value: 12, label: "December" },
];

const formatINR = (val) => `₹${Number(val || 0).toLocaleString("en-IN")}`;

const PayrollManagement = () => {
  const now = dayjs();
  const [activeTab, setActiveTab] = useState("sheet"); // 'sheet' | 'structures'
  const [selectedMonth, setSelectedMonth] = useState(now.month() + 1);
  const [selectedYear, setSelectedYear] = useState(now.year());
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [payrolls, setPayrolls] = useState([]);
  const [structures, setStructures] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Selection for bulk payout
  const [selectedIds, setSelectedIds] = useState([]);

  // Modals
  const [payslipRecord, setPayslipRecord] = useState(null);
  const [editingPayroll, setEditingPayroll] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [savingPayroll, setSavingPayroll] = useState(false);

  const [payoutModal, setPayoutModal] = useState(null); // { ids: [], label: '' }
  const [payoutForm, setPayoutForm] = useState({
    paymentMethod: "bank_transfer",
    transactionRef: "",
    remarks: "",
  });
  const [processingPayout, setProcessingPayout] = useState(false);

  const [editingStructure, setEditingStructure] = useState(null);
  const [structureForm, setStructureForm] = useState({});
  const [savingStructure, setSavingStructure] = useState(false);

  // Holiday Review & Confirmation
  const [monthHolidays, setMonthHolidays] = useState([]);
  const [holidaysConfirmedKey, setHolidaysConfirmedKey] = useState("");
  const [isHolidayModalOpen, setHolidayModalOpen] = useState(false);
  const [generateAfterConfirm, setGenerateAfterConfirm] = useState(false);
  const [savingHoliday, setSavingHoliday] = useState(false);
  const [newHolidayForm, setNewHolidayForm] = useState({
    date: now.format("YYYY-MM-DD"),
    title: "",
    type: "public",
  });

  const activeMonthKey = `${selectedYear}-${String(selectedMonth).padStart(2, "0")}`;
  const isHolidaysConfirmed = holidaysConfirmedKey === activeMonthKey;

  const years = useMemo(() => {
    const cur = now.year();
    return [cur - 2, cur - 1, cur, cur + 1];
  }, [now]);

  const fetchPayrolls = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getPayrolls({
        month: selectedMonth,
        year: selectedYear,
        status: statusFilter,
      });
      setPayrolls(res.data || []);
      setSelectedIds([]);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load payroll sheet");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [selectedMonth, selectedYear, statusFilter]);

  const fetchStructures = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getSalaryStructures();
      setStructures(res.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load salary structures");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  const fetchMonthHolidays = useCallback(async () => {
    try {
      const mStart = dayjs(`${selectedYear}-${String(selectedMonth).padStart(2, "0")}-01`);
      const res = await getHolidays(
        mStart.startOf("month").format("YYYY-MM-DD"),
        mStart.endOf("month").format("YYYY-MM-DD")
      );
      setMonthHolidays(res.data || []);
    } catch (err) {
      console.error("Failed to fetch holidays:", err);
    }
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    fetchMonthHolidays();
    const defaultDate = dayjs(`${selectedYear}-${String(selectedMonth).padStart(2, "0")}-01`).format("YYYY-MM-DD");
    setNewHolidayForm((prev) => ({ ...prev, date: defaultDate }));
  }, [fetchMonthHolidays, selectedMonth, selectedYear]);

  useEffect(() => {
    if (activeTab === "sheet") {
      fetchPayrolls();
    } else {
      fetchStructures();
    }
  }, [activeTab, fetchPayrolls, fetchStructures]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchMonthHolidays();
    if (activeTab === "sheet") fetchPayrolls();
    else fetchStructures();
  };

  const executeGeneratePayroll = async () => {
    setGenerating(true);
    try {
      const res = await generateMonthlyPayroll({
        month: selectedMonth,
        year: selectedYear,
      });
      toast.success(res.message || "Monthly payroll generated");
      setActiveTab("sheet");
      fetchPayrolls();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to generate payroll");
    } finally {
      setGenerating(false);
    }
  };

  const handleGeneratePayrollClick = () => {
    if (!isHolidaysConfirmed) {
      setGenerateAfterConfirm(true);
      setHolidayModalOpen(true);
      return;
    }
    executeGeneratePayroll();
  };

  const handleAddOrUpdateHoliday = async (e) => {
    e.preventDefault();
    if (!newHolidayForm.date || !newHolidayForm.title.trim()) {
      toast.error("Please select a date and enter holiday title");
      return;
    }
    setSavingHoliday(true);
    try {
      const res = await saveHoliday({
        date: newHolidayForm.date,
        title: newHolidayForm.title,
        type: newHolidayForm.type,
      });
      toast.success(res.message || "Holiday updated");
      setNewHolidayForm((prev) => ({ ...prev, title: "" }));
      setHolidaysConfirmedKey(""); // Require re-confirm after edit
      fetchMonthHolidays();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save holiday");
    } finally {
      setSavingHoliday(false);
    }
  };

  const handleDeleteHoliday = async (id) => {
    setSavingHoliday(true);
    try {
      await deleteHoliday(id);
      toast.success("Holiday removed");
      setHolidaysConfirmedKey("");
      fetchMonthHolidays();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete holiday");
    } finally {
      setSavingHoliday(false);
    }
  };

  const handleMarkMonthSundays = async () => {
    const mStart = dayjs(`${selectedYear}-${String(selectedMonth).padStart(2, "0")}-01`);
    const daysCount = mStart.daysInMonth();
    const sundays = [];
    for (let d = 1; d <= daysCount; d++) {
      const cur = mStart.date(d);
      if (cur.day() === 0) sundays.push(cur.format("YYYY-MM-DD"));
    }
    if (sundays.length === 0) return;
    setSavingHoliday(true);
    try {
      const res = await saveHoliday({
        dates: sundays,
        title: "Sunday Weekly Off",
        type: "weekly_off",
      });
      toast.success(res.message || `Marked ${sundays.length} Sundays Off`);
      setHolidaysConfirmedKey("");
      fetchMonthHolidays();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to mark Sundays");
    } finally {
      setSavingHoliday(false);
    }
  };

  const handleConfirmHolidays = async (shouldGenerate = false) => {
    setHolidaysConfirmedKey(activeMonthKey);
    setHolidayModalOpen(false);
    toast.success(
      `Confirmed ${monthHolidays.length} holiday(s) for ${MONTHS[selectedMonth - 1]?.label} ${selectedYear}`
    );
    if (shouldGenerate || generateAfterConfirm) {
      setGenerateAfterConfirm(false);
      await executeGeneratePayroll();
    }
  };

  // Filter records by search query
  const displayedPayrolls = useMemo(() => {
    if (!searchQuery.trim()) return payrolls;
    const q = searchQuery.toLowerCase();
    return payrolls.filter((p) => {
      const name = (p.auditor?.name || "").toLowerCase();
      const email = (p.auditor?.email || "").toLowerCase();
      const phone = (p.auditor?.phone || "").toString();
      const role = (p.auditor?.designation || p.auditor?.role || "").toLowerCase();
      return name.includes(q) || email.includes(q) || phone.includes(q) || role.includes(q);
    });
  }, [payrolls, searchQuery]);

  const displayedStructures = useMemo(() => {
    if (!searchQuery.trim()) return structures;
    const q = searchQuery.toLowerCase();
    return structures.filter((s) => {
      const name = (s.name || "").toLowerCase();
      const email = (s.email || "").toLowerCase();
      const phone = (s.phone || "").toString();
      const role = (s.designation || s.role || "").toLowerCase();
      return name.includes(q) || email.includes(q) || phone.includes(q) || role.includes(q);
    });
  }, [structures, searchQuery]);

  // Executive KPIs
  const metrics = useMemo(() => {
    let totalGross = 0;
    let totalDeductions = 0;
    let totalNet = 0;
    let paidCount = 0;
    let pendingCount = 0;

    payrolls.forEach((p) => {
      totalGross += Number(p.grossEarnings) || 0;
      totalDeductions += Number(p.totalDeductions) || 0;
      totalNet += Number(p.netSalary) || 0;
      if (p.status === "paid") paidCount++;
      else pendingCount++;
    });

    return {
      totalEmployees: payrolls.length,
      totalGross,
      totalDeductions,
      totalNet,
      paidCount,
      pendingCount,
    };
  }, [payrolls]);

  // Selection handlers
  const unpaidVisibleIds = useMemo(
    () => displayedPayrolls.filter((p) => p.status !== "paid").map((p) => p._id),
    [displayedPayrolls]
  );

  const toggleSelectAll = () => {
    if (selectedIds.length === unpaidVisibleIds.length && unpaidVisibleIds.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(unpaidVisibleIds);
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Edit Payroll Item
  const openEditPayroll = (p) => {
    setEditingPayroll(p);
    setEditForm({
      baseSalary: p.baseSalary || 0,
      hra: p.hra || 0,
      conveyanceAllowance: p.conveyanceAllowance || 0,
      otherAllowance: p.otherAllowance || 0,
      otPay: p.otPay || 0,
      bonus: p.bonus || 0,
      lopDeduction: p.lopDeduction || 0,
      pfDeduction: p.pfDeduction || 0,
      esiDeduction: p.esiDeduction || 0,
      advanceDeduction: p.advanceDeduction || 0,
      status: p.status || "draft",
      remarks: p.remarks || "",
    });
  };

  const handleSavePayrollEdit = async (e) => {
    e.preventDefault();
    if (!editingPayroll) return;
    setSavingPayroll(true);
    try {
      await updatePayrollItem(editingPayroll._id, editForm);
      toast.success("Payroll adjustment saved");
      setEditingPayroll(null);
      fetchPayrolls();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update payroll");
    } finally {
      setSavingPayroll(false);
    }
  };

  // Mark Paid Modal
  const openPayoutModal = (ids, label) => {
    setPayoutModal({ ids, label });
    setPayoutForm({
      paymentMethod: "bank_transfer",
      transactionRef: "",
      remarks: "",
    });
  };

  const handleConfirmPayout = async (e) => {
    e.preventDefault();
    if (!payoutModal?.ids?.length) return;
    setProcessingPayout(true);
    try {
      const res = await markPayrollPaid({
        ids: payoutModal.ids,
        ...payoutForm,
      });
      toast.success(res.message || "Marked as Paid");
      setPayoutModal(null);
      fetchPayrolls();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to process payout");
    } finally {
      setProcessingPayout(false);
    }
  };

  const handleDeleteDraft = async (p) => {
    if (!window.confirm(`Delete draft payroll for ${p.auditor?.name}?`)) return;
    try {
      await deletePayroll(p._id);
      toast.success("Draft payroll deleted");
      fetchPayrolls();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete");
    }
  };

  // Edit Salary Structure
  const openEditStructure = (s) => {
    setEditingStructure(s);
    setStructureForm({
      baseSalary: s.baseSalary || 0,
      hra: s.hra || 0,
      conveyanceAllowance: s.conveyanceAllowance || 0,
      otherAllowance: s.otherAllowance || 0,
      pfDeduction: s.pfDeduction || 0,
      esiDeduction: s.esiDeduction || 0,
      otHourlyRate: s.otHourlyRate || 0,
      bankName: s.bankName || "",
      accountNumber: s.accountNumber || "",
      ifscCode: s.ifscCode || "",
    });
  };

  const handleSaveStructure = async (e) => {
    e.preventDefault();
    if (!editingStructure) return;
    setSavingStructure(true);
    try {
      await updateSalaryStructure(editingStructure._id, structureForm);
      toast.success(`Salary structure saved for ${editingStructure.name}`);
      setEditingStructure(null);
      fetchStructures();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update structure");
    } finally {
      setSavingStructure(false);
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    if (displayedPayrolls.length === 0) {
      toast.error("No payroll records to export");
      return;
    }
    const monthLabel = `${MONTH_NAMES_SHORT(selectedMonth)}_${selectedYear}`;
    const headers = [
      "S.NO",
      "EMPLOYEE",
      "ROLE",
      "PRESENT DAYS",
      "PAID LEAVES",
      "ABSENT DAYS",
      "OT HOURS",
      "BASE SALARY",
      "ALLOWANCES",
      "OT PAY",
      "BONUS",
      "GROSS EARNINGS",
      "LOP DEDUCTION",
      "PF + ESI",
      "ADVANCE",
      "TOTAL DEDUCTIONS",
      "NET SALARY",
      "STATUS",
      "BANK ACCOUNT",
      "IFSC",
    ];

    const rows = displayedPayrolls.map((p, idx) => {
      const allowances =
        (Number(p.hra) || 0) +
        (Number(p.conveyanceAllowance) || 0) +
        (Number(p.otherAllowance) || 0);
      const statutory = (Number(p.pfDeduction) || 0) + (Number(p.esiDeduction) || 0);
      return [
        idx + 1,
        `"${(p.auditor?.name || "—").replace(/"/g, '""')}"`,
        `"${(p.auditor?.designation || p.auditor?.role || "—").replace(/"/g, '""')}"`,
        p.presentDays || 0,
        p.approvedLeaveDays || 0,
        p.absentDays || 0,
        p.otHours || 0,
        p.baseSalary || 0,
        allowances,
        p.otPay || 0,
        p.bonus || 0,
        p.grossEarnings || 0,
        p.lopDeduction || 0,
        statutory,
        p.advanceDeduction || 0,
        p.totalDeductions || 0,
        p.netSalary || 0,
        (p.status || "draft").toUpperCase(),
        `"${(p.auditor?.accountNumber || "—").replace(/"/g, '""')}"`,
        `"${(p.auditor?.ifscCode || "—").replace(/"/g, '""')}"`,
      ];
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [
        `AYNGARAN FOODS PRIVATE LIMITED - PAYROLL SHEET (${monthLabel})`,
        `Total Net Payable: ${formatINR(metrics.totalNet)}`,
        "",
      ]
        .concat([headers.join(",")])
        .concat(rows.map((r) => r.join(",")))
        .join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `CCB_Payroll_${monthLabel}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Payroll CSV exported");
  };

  return (
    <div className="min-h-screen poppins-regular text-slate-700 text-xs pb-10 font-sans">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* ── 1. Top Operations Intelligence Header ── */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 bg-white p-3.5 rounded-lg border border-slate-200/80 shadow-xs">
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="h-2 w-2 rounded-full bg-red-600 animate-pulse"></span>
              <span className="text-[10px] font-medium uppercase tracking-wider text-red-600">
                FINANCE & WORKFORCE PAYROLL
              </span>
              <span className="px-1.5 py-0.2 rounded bg-slate-100 text-[9px] font-medium text-slate-500 border border-slate-200">
                Salary Management
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-semibold text-slate-800 tracking-tight mt-0.5">
              Salary & Payroll Management
            </h1>
            <p className="text-[11px] text-slate-400 mt-0.5 font-normal">
              Configure employee salary structures, auto-calculate monthly pay from attendance & approved OT, and disburse payslips.
            </p>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Month & Year Picker */}
            <div className="flex items-center bg-slate-100 rounded-md px-2 py-1 border border-slate-200 gap-1">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="bg-transparent text-slate-700 outline-none cursor-pointer font-semibold text-xs"
              >
                {MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="bg-transparent text-slate-700 outline-none cursor-pointer font-semibold text-xs border-l border-slate-300 pl-1.5"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            {/* Review & Confirm Holidays Button */}
            <button
              onClick={() => {
                setGenerateAfterConfirm(false);
                setHolidayModalOpen(true);
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-semibold transition-colors shadow-xs ${
                isHolidaysConfirmed
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                  : "bg-sky-50 border-sky-200 text-sky-700 hover:bg-sky-100"
              }`}
              title="Update and confirm holidays for this month"
            >
              <CalendarDaysIcon className="w-3.5 h-3.5" />
              <span>
                Holidays ({monthHolidays.length}) {isHolidaysConfirmed ? "✓" : ""}
              </span>
            </button>

            {/* Generate / Sync Payroll */}
            <button
              onClick={handleGeneratePayrollClick}
              disabled={generating}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-red-600 hover:bg-red-700 disabled:bg-slate-300 text-white text-xs font-semibold transition-colors shadow-xs"
            >
              <CalculatorIcon className={`w-3.5 h-3.5 ${generating ? "animate-spin" : ""}`} />
              <span>{generating ? "Calculating..." : "Generate Payroll"}</span>
            </button>

            {/* Export CSV */}
            {activeTab === "sheet" && (
              <button
                onClick={handleExportCSV}
                disabled={displayedPayrolls.length === 0}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-xs font-medium transition-colors shadow-xs"
              >
                <ArrowDownTrayIcon className="w-3.5 h-3.5 text-emerald-200" />
                <span className="hidden sm:inline">Export CSV</span>
              </button>
            )}

            {/* Refresh */}
            <button
              onClick={handleRefresh}
              title="Refresh Data"
              className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-red-600 transition-colors bg-white shadow-xs"
            >
              <ArrowPathIcon className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-red-600" : ""}`} />
            </button>
          </div>
        </div>

        {/* ── 2. Top Summary KPI Ribbon (4 Cards) ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
          {/* Total Net Payroll */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider truncate">
                Net Payroll
              </span>
              <span className="p-1.5 rounded-md bg-red-50 text-red-600 group-hover:bg-red-600 group-hover:text-white transition-colors shrink-0">
                <BanknotesIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-xl font-semibold text-slate-800">{formatINR(metrics.totalNet)}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                {metrics.totalEmployees} staff in cycle
              </p>
            </div>
          </div>

          {/* Gross Earnings */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-emerald-600 uppercase tracking-wider truncate">
                Gross Earnings
              </span>
              <span className="p-1.5 rounded-md bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors shrink-0">
                <CurrencyRupeeIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-xl font-semibold text-emerald-700">{formatINR(metrics.totalGross)}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                Base + allowances + OT
              </p>
            </div>
          </div>

          {/* Total Deductions */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-rose-600 uppercase tracking-wider truncate">
                Deductions
              </span>
              <span className="p-1.5 rounded-md bg-rose-50 text-rose-600 group-hover:bg-rose-600 group-hover:text-white transition-colors shrink-0">
                <CalculatorIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-xl font-semibold text-rose-600">{formatINR(metrics.totalDeductions)}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                LOP + PF + ESI + advances
              </p>
            </div>
          </div>

          {/* Disbursement Status */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-blue-600 uppercase tracking-wider truncate">
                Disbursement
              </span>
              <span className="p-1.5 rounded-md bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors shrink-0">
                <CheckBadgeIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <div className="flex items-baseline gap-1.5">
                <h3 className="text-xl font-semibold text-emerald-700">{metrics.paidCount}</h3>
                <span className="text-[10px] text-slate-400">Paid</span>
                <span className="text-slate-300">/</span>
                <span className="text-base font-semibold text-amber-600">{metrics.pendingCount}</span>
                <span className="text-[10px] text-slate-400">Pending</span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                Payout completion tracker
              </p>
            </div>
          </div>
        </div>

        {/* ── 3. Interactive Mode Tabs & Search Console ── */}
        <div className="bg-white p-2.5 rounded-lg border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          {/* Tabs */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setActiveTab("sheet")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                activeTab === "sheet"
                  ? "bg-red-600 text-white shadow-xs font-semibold"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <DocumentTextIcon className="w-3.5 h-3.5" />
              <span>Monthly Payroll Sheet</span>
            </button>
            <button
              onClick={() => setActiveTab("structures")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                activeTab === "structures"
                  ? "bg-red-600 text-white shadow-xs font-semibold"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Cog6ToothIcon className="w-3.5 h-3.5" />
              <span>Salary Structures</span>
            </button>
          </div>

          {/* Search & Bulk Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {activeTab === "sheet" && selectedIds.length > 0 && (
              <button
                onClick={() =>
                  openPayoutModal(selectedIds, `${selectedIds.length} selected employees`)
                }
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors"
              >
                <CheckCircleIcon className="w-3.5 h-3.5" />
                <span>Mark {selectedIds.length} Paid</span>
              </button>
            )}

            {activeTab === "sheet" && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-red-500"
              >
                <option value="all">All Statuses</option>
                <option value="draft">Draft</option>
                <option value="processed">Processed</option>
                <option value="paid">Paid</option>
              </select>
            )}

            <div className="relative min-w-[200px]">
              <MagnifyingGlassIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search employee or role..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-md pl-8 pr-7 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <XMarkIcon className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ── 4. Tab Content ── */}
        {loading ? (
          <div className="bg-white rounded-lg p-12 border border-slate-200/80 shadow-xs flex items-center justify-center min-h-[300px]">
            <Loader />
          </div>
        ) : activeTab === "sheet" ? (
          displayedPayrolls.length === 0 ? (
            <div className="bg-white rounded-lg p-12 border border-slate-200/80 shadow-xs text-center">
              <BanknotesIcon className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <h3 className="text-sm font-semibold text-slate-700 mb-1">
                No Payroll Generated for {MONTHS[selectedMonth - 1]?.label} {selectedYear}
              </h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto mb-4">
                Ensure employee salary structures are configured, then click "Generate Payroll" to compute attendance, leaves, and approved OT automatically.
              </p>
              <div className="flex items-center justify-center gap-2">
                <button
                  onClick={() => setActiveTab("structures")}
                  className="px-3.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors"
                >
                  Configure Salary Structures
                </button>
                <button
                  onClick={handleGeneratePayrollClick}
                  disabled={generating}
                  className="px-3.5 py-1.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors shadow-xs"
                >
                  {generating ? "Generating..." : "Generate Payroll Now"}
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Desktop Payroll Sheet Table */}
              <div className="hidden lg:block bg-white rounded-lg border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200/80">
                    <thead className="bg-slate-50/80 text-slate-500 font-semibold text-[11px] uppercase tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-3 text-center w-10">
                          <input
                            type="checkbox"
                            checked={
                              unpaidVisibleIds.length > 0 &&
                              selectedIds.length === unpaidVisibleIds.length
                            }
                            onChange={toggleSelectAll}
                            className="rounded border-slate-300 text-red-600 focus:ring-red-500 cursor-pointer"
                            title="Select all unpaid"
                          />
                        </th>
                        <th className="px-3 py-3 text-left">Employee</th>
                        <th className="px-3 py-3 text-left">Attendance & OT</th>
                        <th className="px-3 py-3 text-right">Base + Allow.</th>
                        <th className="px-3 py-3 text-right">OT + Bonus</th>
                        <th className="px-3 py-3 text-right">Deductions</th>
                        <th className="px-3 py-3 text-right">Net Pay</th>
                        <th className="px-3 py-3 text-center">Status</th>
                        <th className="px-3 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {displayedPayrolls.map((p) => {
                        const allowances =
                          (Number(p.hra) || 0) +
                          (Number(p.conveyanceAllowance) || 0) +
                          (Number(p.otherAllowance) || 0);
                        const extraPay = (Number(p.otPay) || 0) + (Number(p.bonus) || 0);
                        const isPaid = p.status === "paid";

                        return (
                          <tr key={p._id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="px-3 py-3 text-center">
                              {!isPaid && (
                                <input
                                  type="checkbox"
                                  checked={selectedIds.includes(p._id)}
                                  onChange={() => toggleSelectOne(p._id)}
                                  className="rounded border-slate-300 text-red-600 focus:ring-red-500 cursor-pointer"
                                />
                              )}
                            </td>

                            {/* Employee */}
                            <td className="px-3 py-3">
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-md bg-red-50 text-red-600 flex items-center justify-center font-bold text-xs shrink-0 border border-red-100">
                                  {p.auditor?.name?.charAt(0) || "E"}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-slate-800 truncate">
                                    {p.auditor?.name || "Employee"}
                                  </div>
                                  <div className="text-[10px] text-slate-400 capitalize">
                                    {p.auditor?.designation || p.auditor?.role || "Staff"}
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Attendance & OT */}
                            <td className="px-3 py-3">
                              <div className="flex flex-wrap gap-1 text-[10px]">
                                <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                                  P: {p.presentDays}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-medium">
                                  L: {p.approvedLeaveDays}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-medium">
                                  A: {p.absentDays}
                                </span>
                                {p.otHours > 0 && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-medium">
                                    OT: {p.otHours}h
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Base + Allowances */}
                            <td className="px-3 py-3 text-right">
                              <div className="font-semibold text-slate-800">{formatINR(p.baseSalary)}</div>
                              <div className="text-[10px] text-slate-400">+{formatINR(allowances)} allow.</div>
                            </td>

                            {/* OT + Bonus */}
                            <td className="px-3 py-3 text-right">
                              <div className="font-medium text-emerald-700">+{formatINR(extraPay)}</div>
                              <div className="text-[10px] text-slate-400">
                                OT {formatINR(p.otPay)} • B {formatINR(p.bonus)}
                              </div>
                            </td>

                            {/* Deductions */}
                            <td className="px-3 py-3 text-right">
                              <div className="font-medium text-rose-600">-{formatINR(p.totalDeductions)}</div>
                              <div className="text-[10px] text-slate-400">
                                LOP {formatINR(p.lopDeduction)}
                              </div>
                            </td>

                            {/* Net Pay */}
                            <td className="px-3 py-3 text-right">
                              <span className="text-sm font-bold text-slate-900">
                                {formatINR(p.netSalary)}
                              </span>
                            </td>

                            {/* Status */}
                            <td className="px-3 py-3 text-center">
                              {isPaid ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <CheckCircleIcon className="w-3 h-3" />
                                  Paid
                                </span>
                              ) : p.status === "processed" ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 text-blue-700 border border-blue-200">
                                  Processed
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                                  <ClockIcon className="w-3 h-3" />
                                  Draft
                                </span>
                              )}
                            </td>

                            {/* Actions */}
                            <td className="px-3 py-3 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => setPayslipRecord(p)}
                                  className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-semibold transition-colors"
                                  title="View / Print Payslip"
                                >
                                  Payslip
                                </button>
                                {!isPaid && (
                                  <>
                                    <button
                                      onClick={() =>
                                        openPayoutModal([p._id], p.auditor?.name || "Employee")
                                      }
                                      className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-semibold transition-colors"
                                      title="Mark as Paid"
                                    >
                                      Pay
                                    </button>
                                    <button
                                      onClick={() => openEditPayroll(p)}
                                      className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                                      title="Adjust Bonus / Deductions"
                                    >
                                      <PencilSquareIcon className="w-4 h-4" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteDraft(p)}
                                      className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                      title="Delete Draft"
                                    >
                                      <TrashIcon className="w-4 h-4" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile Payroll Cards */}
              <div className="lg:hidden space-y-2.5">
                {displayedPayrolls.map((p) => {
                  const isPaid = p.status === "paid";
                  return (
                    <div
                      key={p._id}
                      className="bg-white rounded-lg p-3.5 border border-slate-200/80 shadow-xs space-y-2.5"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="text-xs font-semibold text-slate-800">
                            {p.auditor?.name || "Employee"}
                          </h4>
                          <p className="text-[10px] text-slate-400 capitalize">
                            {p.auditor?.designation || p.auditor?.role}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-bold text-slate-900">
                            {formatINR(p.netSalary)}
                          </div>
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-semibold uppercase ${
                              isPaid
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {p.status}
                          </span>
                        </div>
                      </div>

                      <div className="bg-slate-50 rounded p-2 text-[11px] flex justify-between border border-slate-100">
                        <span>Gross: <strong>{formatINR(p.grossEarnings)}</strong></span>
                        <span className="text-rose-600">Ded: <strong>-{formatINR(p.totalDeductions)}</strong></span>
                        <span>P:{p.presentDays} L:{p.approvedLeaveDays} A:{p.absentDays}</span>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          onClick={() => setPayslipRecord(p)}
                          className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 font-semibold text-xs"
                        >
                          Payslip
                        </button>
                        {!isPaid && (
                          <>
                            <button
                              onClick={() => openEditPayroll(p)}
                              className="px-2.5 py-1 rounded border border-slate-200 text-slate-700 font-medium text-xs"
                            >
                              Adjust
                            </button>
                            <button
                              onClick={() => openPayoutModal([p._id], p.auditor?.name)}
                              className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold text-xs"
                            >
                              Mark Paid
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )
        ) : (
          /* ── Salary Structures Tab ── */
          <div className="bg-white rounded-lg border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200/80">
                <thead className="bg-slate-50/80 text-slate-500 font-semibold text-[11px] uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-left">#</th>
                    <th className="px-4 py-3 text-left">Staff Member</th>
                    <th className="px-4 py-3 text-right">Base Salary</th>
                    <th className="px-4 py-3 text-right">Allowances (HRA/Conv/Other)</th>
                    <th className="px-4 py-3 text-right">PF / ESI</th>
                    <th className="px-4 py-3 text-right">OT Rate / Hr</th>
                    <th className="px-4 py-3 text-left">Bank Details</th>
                    <th className="px-4 py-3 text-right">Configure</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {displayedStructures.map((s, idx) => {
                    const totalAllow =
                      (Number(s.hra) || 0) +
                      (Number(s.conveyanceAllowance) || 0) +
                      (Number(s.otherAllowance) || 0);
                    const totalStat = (Number(s.pfDeduction) || 0) + (Number(s.esiDeduction) || 0);
                    return (
                      <tr key={s._id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 py-3 text-slate-400">{idx + 1}</td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-800">{s.name}</div>
                          <div className="text-[10px] text-slate-400 capitalize">
                            {s.designation || s.role} • {s.phone}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-800">
                          {formatINR(s.baseSalary)}
                        </td>
                        <td className="px-4 py-3 text-right text-emerald-700 font-medium">
                          +{formatINR(totalAllow)}
                        </td>
                        <td className="px-4 py-3 text-right text-rose-600 font-medium">
                          -{formatINR(totalStat)}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-600">
                          {s.otHourlyRate > 0 ? `${formatINR(s.otHourlyRate)}/hr` : "Auto"}
                        </td>
                        <td className="px-4 py-3">
                          {s.accountNumber ? (
                            <div className="text-[11px]">
                              <div className="font-medium text-slate-700">{s.bankName || "Bank"}</div>
                              <div className="text-[10px] text-slate-400 font-mono">
                                {s.accountNumber} ({s.ifscCode || "—"})
                              </div>
                            </div>
                          ) : (
                            <span className="text-[10px] text-slate-400 italic">Not set</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => openEditStructure(s)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-50 hover:bg-red-50 text-slate-700 hover:text-red-600 border border-slate-200 font-medium text-[11px] transition-colors"
                          >
                            <PencilSquareIcon className="w-3.5 h-3.5" />
                            <span>Edit Pay</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {displayedStructures.length === 0 && (
                    <tr>
                      <td colSpan={8} className="text-center py-10 text-slate-400">
                        No employees found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ── Printable Payslip Modal ── */}
      {payslipRecord && (
        <PayslipModal payroll={payslipRecord} onClose={() => setPayslipRecord(null)} />
      )}

      {/* ── Adjust Payroll Modal ── */}
      {editingPayroll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs px-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-5 border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-800">
                  Adjust Payroll — {editingPayroll.auditor?.name}
                </h3>
                <p className="text-[11px] text-slate-400">
                  Override earnings, bonuses, or deductions for this pay cycle
                </p>
              </div>
              <button
                onClick={() => setEditingPayroll(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePayrollEdit} className="space-y-3 mt-4">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: "baseSalary", label: "Base Salary (₹)" },
                  { key: "hra", label: "HRA (₹)" },
                  { key: "conveyanceAllowance", label: "Conveyance (₹)" },
                  { key: "otherAllowance", label: "Other Allowance (₹)" },
                  { key: "otPay", label: "Overtime Pay (₹)" },
                  { key: "bonus", label: "Bonus / Incentive (₹)" },
                  { key: "lopDeduction", label: "LOP Deduction (₹)" },
                  { key: "pfDeduction", label: "PF Deduction (₹)" },
                  { key: "esiDeduction", label: "ESI Deduction (₹)" },
                  { key: "advanceDeduction", label: "Advance Deduction (₹)" },
                ].map((f) => (
                  <div key={f.key}>
                    <label className="block text-[10px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                      {f.label}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={editForm[f.key] ?? 0}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, [f.key]: Number(e.target.value) }))
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                    Status
                  </label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, status: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                  >
                    <option value="draft">Draft</option>
                    <option value="processed">Processed (Ready)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                    Remarks
                  </label>
                  <input
                    type="text"
                    value={editForm.remarks || ""}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, remarks: e.target.value }))}
                    placeholder="Optional note..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingPayroll(null)}
                  className="px-3 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPayroll}
                  className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-md text-xs font-semibold"
                >
                  {savingPayroll ? "Saving..." : "Save Adjustments"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Mark Paid Modal ── */}
      {payoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs px-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Confirm Salary Disbursement</h3>
                <p className="text-[11px] text-slate-400">Marking paid for: {payoutModal.label}</p>
              </div>
              <button
                onClick={() => setPayoutModal(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmPayout} className="space-y-3 mt-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Payment Method
                </label>
                <select
                  value={payoutForm.paymentMethod}
                  onChange={(e) =>
                    setPayoutForm((prev) => ({ ...prev, paymentMethod: e.target.value }))
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800"
                >
                  <option value="bank_transfer">Bank Transfer (NEFT / IMPS)</option>
                  <option value="upi">UPI Transfer</option>
                  <option value="cash">Cash</option>
                  <option value="cheque">Cheque</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Transaction Reference / UTR (Optional)
                </label>
                <input
                  type="text"
                  value={payoutForm.transactionRef}
                  onChange={(e) =>
                    setPayoutForm((prev) => ({ ...prev, transactionRef: e.target.value }))
                  }
                  placeholder="e.g. UTR123456789"
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Remarks (Optional)
                </label>
                <input
                  type="text"
                  value={payoutForm.remarks}
                  onChange={(e) => setPayoutForm((prev) => ({ ...prev, remarks: e.target.value }))}
                  placeholder="e.g. Monthly salary credited"
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPayoutModal(null)}
                  className="px-3 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processingPayout}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold"
                >
                  {processingPayout ? "Processing..." : "Confirm Paid"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Edit Salary Structure Modal ── */}
      {editingStructure && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs px-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-5 border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-800">
                  Salary Structure — {editingStructure.name}
                </h3>
                <p className="text-[11px] text-slate-400">
                  Configure recurring monthly earnings, statutory deductions, and bank account
                </p>
              </div>
              <button
                onClick={() => setEditingStructure(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStructure} className="space-y-3.5 mt-4">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: "baseSalary", label: "Monthly Basic Salary (₹)" },
                  { key: "hra", label: "HRA Allowance (₹)" },
                  { key: "conveyanceAllowance", label: "Conveyance Allowance (₹)" },
                  { key: "otherAllowance", label: "Other Allowance (₹)" },
                  { key: "pfDeduction", label: "PF Deduction (₹)" },
                  { key: "esiDeduction", label: "ESI Deduction (₹)" },
                  { key: "otHourlyRate", label: "OT Rate / Hour (0 = Auto)" },
                ].map((f) => (
                  <div key={f.key}>
                    <label className="block text-[10px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                      {f.label}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={structureForm[f.key] ?? 0}
                      onChange={(e) =>
                        setStructureForm((prev) => ({
                          ...prev,
                          [f.key]: Number(e.target.value),
                        }))
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                    />
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-100">
                <div className="text-[11px] font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                  <BuildingLibraryIcon className="w-3.5 h-3.5 text-red-600" />
                  <span>Bank Account Details</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">
                      Bank Name
                    </label>
                    <input
                      type="text"
                      value={structureForm.bankName || ""}
                      onChange={(e) =>
                        setStructureForm((prev) => ({ ...prev, bankName: e.target.value }))
                      }
                      placeholder="e.g. SBI"
                      className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">
                      Account No
                    </label>
                    <input
                      type="text"
                      value={structureForm.accountNumber || ""}
                      onChange={(e) =>
                        setStructureForm((prev) => ({ ...prev, accountNumber: e.target.value }))
                      }
                      placeholder="Account number"
                      className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">
                      IFSC Code
                    </label>
                    <input
                      type="text"
                      value={structureForm.ifscCode || ""}
                      onChange={(e) =>
                        setStructureForm((prev) => ({
                          ...prev,
                          ifscCode: e.target.value.toUpperCase(),
                        }))
                      }
                      placeholder="SBIN0001234"
                      className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs text-slate-800 font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingStructure(null)}
                  className="px-3 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingStructure}
                  className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-md text-xs font-semibold"
                >
                  {savingStructure ? "Saving..." : "Save Salary Structure"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Holiday Review & Confirmation Modal ── */}
      {isHolidayModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs px-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl p-5 border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <SparklesIcon className="w-4 h-4 text-sky-600" />
                  <span>
                    Update & Confirm Holidays — {MONTHS[selectedMonth - 1]?.label} {selectedYear}
                  </span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Confirmed holidays are treated as paid off-days and excluded from Absent/LOP deductions.
                </p>
              </div>
              <button
                onClick={() => {
                  setHolidayModalOpen(false);
                  setGenerateAfterConfirm(false);
                }}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Add / Update Holiday Form */}
            <form
              onSubmit={handleAddOrUpdateHoliday}
              className="mt-4 p-3 rounded-lg bg-slate-50 border border-slate-200/80 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  Add / Update Holiday
                </span>
                <button
                  type="button"
                  onClick={handleMarkMonthSundays}
                  disabled={savingHoliday}
                  className="px-2.5 py-1 rounded bg-sky-100 hover:bg-sky-200 text-sky-700 font-semibold text-[10px] transition"
                >
                  + Mark All Sundays Off
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="date"
                  value={newHolidayForm.date}
                  onChange={(e) =>
                    setNewHolidayForm((prev) => ({ ...prev, date: e.target.value }))
                  }
                  className="bg-white border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800"
                  required
                />
                <input
                  type="text"
                  placeholder="Holiday title (e.g. Pongal)"
                  value={newHolidayForm.title}
                  onChange={(e) =>
                    setNewHolidayForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                  className="bg-white border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800"
                  required
                />
                <div className="flex gap-1.5">
                  <select
                    value={newHolidayForm.type}
                    onChange={(e) =>
                      setNewHolidayForm((prev) => ({ ...prev, type: e.target.value }))
                    }
                    className="flex-1 bg-white border border-slate-200 rounded-md px-2 py-1.5 text-xs font-medium text-slate-800"
                  >
                    <option value="public">Public</option>
                    <option value="company">Company</option>
                    <option value="weekly_off">Weekly Off</option>
                  </select>
                  <button
                    type="submit"
                    disabled={savingHoliday}
                    className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold shrink-0"
                  >
                    Save
                  </button>
                </div>
              </div>
            </form>

            {/* Existing Holidays List */}
            <div className="mt-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Marked Holidays in {MONTHS[selectedMonth - 1]?.label} ({monthHolidays.length})
              </div>

              {monthHolidays.length === 0 ? (
                <div className="p-6 text-center rounded-lg border border-dashed border-slate-200 text-slate-400 text-xs">
                  No holidays marked for this month yet. Add one above or click &ldquo;Mark All Sundays Off&rdquo;.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg max-h-52 overflow-y-auto">
                  {monthHolidays.map((h) => (
                    <div
                      key={h._id}
                      className="px-3 py-2 flex items-center justify-between gap-2 bg-white hover:bg-slate-50"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 font-semibold text-[10px] shrink-0">
                          {dayjs(h.date).format("DD MMM (ddd)")}
                        </span>
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-800 truncate">{h.title}</div>
                          <div className="text-[10px] text-slate-400 capitalize">
                            {h.type?.replace("_", " ")}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={savingHoliday}
                        onClick={() => handleDeleteHoliday(h._id)}
                        className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                        title="Remove holiday"
                      >
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Confirmation Footer */}
            <div className="flex flex-wrap items-center justify-end gap-2 pt-4 mt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setHolidayModalOpen(false);
                  setGenerateAfterConfirm(false);
                }}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleConfirmHolidays(false)}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-xs"
              >
                Confirm Holidays
              </button>
              <button
                type="button"
                disabled={generating}
                onClick={() => handleConfirmHolidays(true)}
                className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-md text-xs font-semibold shadow-xs"
              >
                {generating ? "Generating..." : "Confirm & Generate Payroll"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function MONTHS_NAMES_HELPER(m) {
  return MONTHS[(m || 1) - 1]?.label || "";
}
const MONTH_NAMES_SHORT = (m) => MONTHS_NAMES_HELPER(m).slice(0, 3);

export default PayrollManagement;
