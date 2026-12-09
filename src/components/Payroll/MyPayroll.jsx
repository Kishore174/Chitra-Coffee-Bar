import React, { useState, useEffect, useCallback, useMemo } from "react";
import dayjs from "dayjs";
import toast from "react-hot-toast";
import {
  BanknotesIcon,
  CurrencyRupeeIcon,
  CheckCircleIcon,
  ClockIcon,
  ArrowPathIcon,
  DocumentTextIcon,
  BuildingLibraryIcon,
  PrinterIcon,
} from "@heroicons/react/24/outline";
import { getMyPayslips } from "../../API/payroll";
import Loader from "../Loader";
import PayslipModal from "./PayslipModal";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const formatINR = (val) => `₹${Number(val || 0).toLocaleString("en-IN")}`;

const MyPayroll = () => {
  const [salaryStructure, setSalaryStructure] = useState(null);
  const [payslips, setPayslips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedPayslip, setSelectedPayslip] = useState(null);

  const fetchMyPayroll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getMyPayslips();
      setSalaryStructure(res.data?.salaryStructure || null);
      setPayslips(res.data?.payslips || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load payslips");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchMyPayroll();
  }, [fetchMyPayroll]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchMyPayroll();
  };

  const metrics = useMemo(() => {
    const base = Number(salaryStructure?.baseSalary) || 0;
    const allowances =
      (Number(salaryStructure?.hra) || 0) +
      (Number(salaryStructure?.conveyanceAllowance) || 0) +
      (Number(salaryStructure?.otherAllowance) || 0);
    const fixedGross = base + allowances;

    const latestPaid = payslips.find((p) => p.status === "paid") || payslips[0] || null;
    const totalEarnedYTD = payslips
      .filter((p) => p.status === "paid")
      .reduce((sum, p) => sum + (Number(p.netSalary) || 0), 0);

    return {
      fixedGross,
      base,
      allowances,
      latestNet: latestPaid ? latestPaid.netSalary : 0,
      latestLabel: latestPaid
        ? `${MONTH_NAMES[(latestPaid.month || 1) - 1]} ${latestPaid.year}`
        : "No payslip yet",
      totalEarnedYTD,
      paidCount: payslips.filter((p) => p.status === "paid").length,
    };
  }, [salaryStructure, payslips]);

  return (
    <div className="min-h-screen poppins-regular text-slate-700 text-xs pb-10 font-sans">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* ── 1. Header ── */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 bg-white p-3.5 rounded-lg border border-slate-200/80 shadow-xs">
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="h-2 w-2 rounded-full bg-red-600 animate-pulse"></span>
              <span className="text-[10px] font-medium uppercase tracking-wider text-red-600">
                EMPLOYEE COMPENSATION PORTAL
              </span>
              <span className="px-1.5 py-0.2 rounded bg-slate-100 text-[9px] font-medium text-slate-500 border border-slate-200">
                My Payslips
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-semibold text-slate-800 tracking-tight mt-0.5">
              My Salary & Monthly Payslips
            </h1>
            <p className="text-[11px] text-slate-400 mt-0.5 font-normal">
              View your configured compensation package, monthly attendance-linked salary breakdown, and downloadable payslips.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRefresh}
              title="Refresh Payslips"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-red-600 transition-colors bg-white shadow-xs text-xs font-medium"
            >
              <ArrowPathIcon className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-red-600" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* ── 2. KPI Ribbon (4 Cards) ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider truncate">
                Monthly Package
              </span>
              <span className="p-1.5 rounded-md bg-red-50 text-red-600 group-hover:bg-red-600 group-hover:text-white transition-colors">
                <CurrencyRupeeIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-xl font-semibold text-slate-800">{formatINR(metrics.fixedGross)}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                Base {formatINR(metrics.base)} + {formatINR(metrics.allowances)} allow.
              </p>
            </div>
          </div>

          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-emerald-600 uppercase tracking-wider truncate">
                Latest Net Pay
              </span>
              <span className="p-1.5 rounded-md bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <BanknotesIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-xl font-semibold text-emerald-700">{formatINR(metrics.latestNet)}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">{metrics.latestLabel}</p>
            </div>
          </div>

          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-blue-600 uppercase tracking-wider truncate">
                Total Disbursed
              </span>
              <span className="p-1.5 rounded-md bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <CheckCircleIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-xl font-semibold text-blue-700">{formatINR(metrics.totalEarnedYTD)}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                Across {metrics.paidCount} paid cycle(s)
              </p>
            </div>
          </div>

          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider truncate">
                Bank Account
              </span>
              <span className="p-1.5 rounded-md bg-slate-100 text-slate-600">
                <BuildingLibraryIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-sm font-semibold text-slate-800 truncate mt-1">
                {salaryStructure?.bankName || "Not Linked"}
              </h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate font-mono">
                {salaryStructure?.accountNumber || "Contact HR to update"}
              </p>
            </div>
          </div>
        </div>

        {/* ── 3. Payslips List ── */}
        {loading ? (
          <div className="bg-white rounded-lg p-12 border border-slate-200/80 shadow-xs flex items-center justify-center min-h-[260px]">
            <Loader />
          </div>
        ) : payslips.length === 0 ? (
          <div className="bg-white rounded-lg p-12 border border-slate-200/80 shadow-xs text-center">
            <DocumentTextIcon className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="text-sm font-semibold text-slate-700 mb-0.5">No Payslips Available Yet</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Your monthly payslips will appear here once payroll is generated and processed by finance.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200/80">
                <thead className="bg-slate-50/80 text-slate-500 font-semibold text-[11px] uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-left">Pay Period</th>
                    <th className="px-4 py-3 text-left">Attendance</th>
                    <th className="px-4 py-3 text-right">Gross Earnings</th>
                    <th className="px-4 py-3 text-right">Deductions</th>
                    <th className="px-4 py-3 text-right">Net Pay</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-right">Payslip</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {payslips.map((p) => {
                    const isPaid = p.status === "paid";
                    const period = `${MONTH_NAMES[(p.month || 1) - 1]} ${p.year}`;
                    return (
                      <tr key={p._id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-800">{period}</div>
                          {p.paidAt && (
                            <div className="text-[10px] text-slate-400">
                              Credited {dayjs(p.paidAt).format("DD MMM YYYY")}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-[11px] text-slate-600">
                            Present: <strong>{p.presentDays}</strong> • Leave:{" "}
                            <strong>{p.approvedLeaveDays}</strong> • OT:{" "}
                            <strong>{p.otHours || 0}h</strong>
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-emerald-700">
                          {formatINR(p.grossEarnings)}
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-rose-600">
                          -{formatINR(p.totalDeductions)}
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-slate-900 text-sm">
                          {formatINR(p.netSalary)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {isPaid ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircleIcon className="w-3 h-3" />
                              Paid
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                              <ClockIcon className="w-3 h-3" />
                              {p.status?.toUpperCase() || "DRAFT"}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => setSelectedPayslip(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold transition-colors shadow-2xs"
                          >
                            <PrinterIcon className="w-3.5 h-3.5" />
                            <span>View / Print</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {selectedPayslip && (
        <PayslipModal payroll={selectedPayslip} onClose={() => setSelectedPayslip(null)} />
      )}
    </div>
  );
};

export default MyPayroll;
