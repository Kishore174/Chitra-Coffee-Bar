import React from "react";
import dayjs from "dayjs";
import {
  XMarkIcon,
  PrinterIcon,
  BanknotesIcon,
  PhoneIcon,
  EnvelopeIcon,
  MapPinIcon,
} from "@heroicons/react/24/outline";
import logo from "../../Assets/logo01.png";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const formatAmount = (val) => `₹${Number(val || 0).toLocaleString("en-IN")}`;

const PayslipModal = ({ payroll, onClose }) => {
  if (!payroll) return null;

  const staff = payroll.auditor || {};
  const monthLabel =
    payroll.isCustomRange && payroll.periodStart && payroll.periodEnd
      ? `${dayjs(payroll.periodStart).format("DD MMM YYYY")} – ${dayjs(payroll.periodEnd).format("DD MMM YYYY")}`
      : `${MONTH_NAMES[(payroll.month || 1) - 1]} ${payroll.year}`;
  const empCode = staff._id ? `CCB-${String(staff._id).slice(-5).toUpperCase()}` : "—";

  const extraAllowances = (payroll.customAllowances || []).filter(
    (a) => !["hra", "conveyanceAllowance", "otherAllowance"].includes(a.key)
  );
  const extraDeductions = (payroll.customDeductions || []).filter(
    (d) => !["pfDeduction", "esiDeduction"].includes(d.key)
  );

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 0;
          }
          body * {
            visibility: hidden !important;
          }
          .payslip-print-overlay,
          .payslip-print-overlay * {
            visibility: visible !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .payslip-print-overlay {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            height: auto !important;
            overflow: visible !important;
            background: #ffffff !important;
            padding: 0 !important;
            margin: 0 !important;
            display: block !important;
          }
          .payslip-print-card {
            width: 100% !important;
            max-width: 100% !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            margin: 0 !important;
            overflow: visible !important;
          }
          .payslip-no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="payslip-print-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto">
        <div className="payslip-print-card bg-white rounded-xl shadow-2xl w-full max-w-3xl border border-slate-200 overflow-hidden my-auto">
          {/* Top Modal Controls (hidden on print) */}
          <div className="payslip-no-print flex items-center justify-between px-5 py-3 bg-slate-50 border-b border-slate-200 text-slate-800">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-md bg-red-50 text-red-600 border border-red-100">
                <BanknotesIcon className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold tracking-wide uppercase text-slate-800">
                Employee Pay Slip — {monthLabel}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors shadow-xs"
              >
                <PrinterIcon className="w-3.5 h-3.5" />
                <span>Print / Save PDF</span>
              </button>
              <button
                onClick={onClose}
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Printable Payslip Sheet */}
          <div className="relative bg-white text-slate-800 overflow-hidden print:min-h-[296mm] flex flex-col justify-between">
            {/* Top-Left Diagonal Red SVG Corner Accent (prints reliably) */}
            <svg
              viewBox="0 0 120 120"
              className="absolute top-0 left-0 w-24 h-24 sm:w-28 sm:h-28 pointer-events-none"
            >
              <polygon points="0,0 120,0 0,120" fill="#da251d" />
            </svg>

            {/* Top-Right Decorative Dots */}
            <div className="absolute top-7 right-6 flex flex-col gap-2 pointer-events-none">
              {Array.from({ length: 10 }).map((_, idx) => (
                <span key={idx} className="w-1.5 h-1.5 rounded-full bg-slate-800" />
              ))}
            </div>

            {/* Main Content Container */}
            <div className="relative z-10 px-6 sm:px-10 pt-8 pb-6 space-y-4 text-xs">
              {/* Company Header */}
              <div className="flex items-center gap-4 pl-8 sm:pl-10">
                <img
                  src={logo}
                  alt="Ayngaran Foods Logo"
                  className="w-14 h-14 rounded-xl object-contain border border-red-100 bg-white p-1 shadow-xs shrink-0"
                />
                <div className="flex-1 min-w-0 pr-6">
                  <h2 className="text-base sm:text-xl font-extrabold text-slate-900 tracking-wide uppercase">
                    Ayngaran Foods Private Limited
                  </h2>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-1.5 text-[11px] text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-red-600 text-white inline-flex items-center justify-center shrink-0">
                        <MapPinIcon className="w-2.5 h-2.5" />
                      </span>
                      <span className="truncate">Tamil Nadu, India</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-red-600 text-white inline-flex items-center justify-center shrink-0">
                        <EnvelopeIcon className="w-2.5 h-2.5" />
                      </span>
                      <span className="truncate">{staff.email || "hr@ayngaranfoods.com"}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-red-600 text-white inline-flex items-center justify-center shrink-0">
                        <PhoneIcon className="w-2.5 h-2.5" />
                      </span>
                      <span>{staff.phone || "+91 9363 95 9787"}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Thick Divider Line */}
              <div className="border-t-2 border-slate-900" />

              {/* Centered Title */}
              <div className="text-center">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 uppercase tracking-[0.22em]">
                  EMPLOYEE PAY SLIP
                </h3>
              </div>

              {/* Employee Metadata Block (Always 2 columns) */}
              <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-[11px] sm:text-xs">
                <div className="space-y-1.5">
                  <div className="grid grid-cols-[105px_10px_1fr] items-center">
                    <span className="text-slate-600 font-medium">Period</span>
                    <span className="text-slate-500">:</span>
                    <span className="font-semibold text-slate-900">{monthLabel}</span>
                  </div>
                  <div className="grid grid-cols-[105px_10px_1fr] items-center">
                    <span className="text-slate-600 font-medium">Employee Name</span>
                    <span className="text-slate-500">:</span>
                    <span className="font-semibold text-slate-900">{staff.name || "—"}</span>
                  </div>
                  <div className="grid grid-cols-[105px_10px_1fr] items-center">
                    <span className="text-slate-600 font-medium">Position</span>
                    <span className="text-slate-500">:</span>
                    <span className="font-medium text-slate-800 capitalize">
                      {staff.designation || staff.role || "Staff"}
                    </span>
                  </div>
                  <div className="grid grid-cols-[105px_10px_1fr] items-center">
                    <span className="text-slate-600 font-medium">Employee ID</span>
                    <span className="text-slate-500">:</span>
                    <span className="font-mono font-medium text-slate-800">{empCode}</span>
                  </div>
                  <div className="grid grid-cols-[105px_10px_1fr] items-center">
                    <span className="text-slate-600 font-medium">Department</span>
                    <span className="text-slate-500">:</span>
                    <span className="font-medium text-slate-800 capitalize">
                      {staff.department || "Operations"}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="grid grid-cols-[105px_10px_1fr] items-center">
                    <span className="text-slate-600 font-medium">Working Days</span>
                    <span className="text-slate-500">:</span>
                    <span className="font-medium text-slate-800">{payroll.workingDaysInMonth || 30} Days</span>
                  </div>
                  <div className="grid grid-cols-[105px_10px_1fr] items-center">
                    <span className="text-slate-600 font-medium">Present Days</span>
                    <span className="text-slate-500">:</span>
                    <span className="font-semibold text-emerald-700">{payroll.presentDays || 0} Days</span>
                  </div>
                  <div className="grid grid-cols-[105px_10px_1fr] items-center">
                    <span className="text-slate-600 font-medium">Paid Leaves</span>
                    <span className="text-slate-500">:</span>
                    <span className="font-medium text-slate-800">{payroll.approvedLeaveDays || 0} Days</span>
                  </div>
                  <div className="grid grid-cols-[105px_10px_1fr] items-center">
                    <span className="text-slate-600 font-medium">Absent / LOP</span>
                    <span className="text-slate-500">:</span>
                    <span className="font-semibold text-red-600">{payroll.absentDays || 0} Days</span>
                  </div>
                  <div className="grid grid-cols-[105px_10px_1fr] items-center">
                    <span className="text-slate-600 font-medium">Overtime</span>
                    <span className="text-slate-500">:</span>
                    <span className="font-medium text-slate-800">{payroll.otHours || 0} Hours</span>
                  </div>
                </div>
              </div>

              {/* Side-by-Side Bordered Earnings & Deductions Tables (Always 2 columns on desktop & print) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-3 pt-1 items-start">
                {/* Left Table: Earnings */}
                <table className="w-full border-collapse border border-red-200 text-xs">
                  <thead>
                    <tr className="bg-red-50 text-slate-900">
                      <th className="border border-red-200 px-2.5 py-2 text-center font-bold">
                        Earning
                      </th>
                      <th className="border border-red-200 px-2.5 py-2 text-center font-bold w-28">
                        Amount<br />(INR)
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-red-200 px-2.5 py-1.5 text-slate-700">Basic Salary</td>
                      <td className="border border-red-200 px-2.5 py-1.5 text-right font-medium text-slate-800">
                        {formatAmount(payroll.baseSalary)}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-red-200 px-2.5 py-1.5 text-slate-700">HRA Allowance</td>
                      <td className="border border-red-200 px-2.5 py-1.5 text-right font-medium text-slate-800">
                        {formatAmount(payroll.hra)}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-red-200 px-2.5 py-1.5 text-slate-700">Conveyance Allowance</td>
                      <td className="border border-red-200 px-2.5 py-1.5 text-right font-medium text-slate-800">
                        {formatAmount(payroll.conveyanceAllowance)}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-red-200 px-2.5 py-1.5 text-slate-700">Other Allowances</td>
                      <td className="border border-red-200 px-2.5 py-1.5 text-right font-medium text-slate-800">
                        {formatAmount(payroll.otherAllowance)}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-red-200 px-2.5 py-1.5 text-slate-700">
                        Overtime Pay ({payroll.otHours || 0}h)
                      </td>
                      <td className="border border-red-200 px-2.5 py-1.5 text-right font-medium text-slate-800">
                        {formatAmount(payroll.otPay)}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-red-200 px-2.5 py-1.5 text-slate-700">Bonus / Incentive</td>
                      <td className="border border-red-200 px-2.5 py-1.5 text-right font-medium text-slate-800">
                        {formatAmount(payroll.bonus)}
                      </td>
                    </tr>
                    {extraAllowances.map((a, idx) => (
                      <tr key={a.key || idx}>
                        <td className="border border-red-200 px-2.5 py-1.5 text-slate-700">{a.label}</td>
                        <td className="border border-red-200 px-2.5 py-1.5 text-right font-medium text-slate-800">
                          {formatAmount(a.amount)}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-slate-50/80">
                      <td className="border border-red-200 px-2.5 py-2 font-bold text-slate-900">
                        Gross Income Total
                      </td>
                      <td className="border border-red-200 px-2.5 py-2 text-right font-bold text-slate-900">
                        {formatAmount(payroll.grossEarnings)}
                      </td>
                    </tr>
                  </tbody>
                </table>

                {/* Right Table: Deductions + Net Salary Box */}
                <div className="space-y-2.5">
                  <table className="w-full border-collapse border border-red-200 text-xs">
                    <thead>
                      <tr className="bg-red-50 text-slate-900">
                        <th className="border border-red-200 px-2.5 py-2 text-center font-bold">
                          Deductions
                        </th>
                        <th className="border border-red-200 px-2.5 py-2 text-center font-bold w-28">
                          Amount<br />(INR)
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border border-red-200 px-2.5 py-1.5 text-slate-700">
                          Loss of Pay ({payroll.absentDays || 0}d)
                        </td>
                        <td className="border border-red-200 px-2.5 py-1.5 text-right font-medium text-slate-800">
                          {formatAmount(payroll.lopDeduction)}
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-red-200 px-2.5 py-1.5 text-slate-700">
                          Provident Fund (PF)
                        </td>
                        <td className="border border-red-200 px-2.5 py-1.5 text-right font-medium text-slate-800">
                          {formatAmount(payroll.pfDeduction)}
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-red-200 px-2.5 py-1.5 text-slate-700">
                          ESI Deduction
                        </td>
                        <td className="border border-red-200 px-2.5 py-1.5 text-right font-medium text-slate-800">
                          {formatAmount(payroll.esiDeduction)}
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-red-200 px-2.5 py-1.5 text-slate-700">
                          Salary Advance / Other
                        </td>
                        <td className="border border-red-200 px-2.5 py-1.5 text-right font-medium text-slate-800">
                          {formatAmount(payroll.advanceDeduction)}
                        </td>
                      </tr>
                      {extraDeductions.map((d, idx) => (
                        <tr key={d.key || idx}>
                          <td className="border border-red-200 px-2.5 py-1.5 text-slate-700">{d.label}</td>
                          <td className="border border-red-200 px-2.5 py-1.5 text-right font-medium text-slate-800">
                            {formatAmount(d.amount)}
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-slate-50/80">
                        <td className="border border-red-200 px-2.5 py-2 font-bold text-slate-900">
                          Total Deductions
                        </td>
                        <td className="border border-red-200 px-2.5 py-2 text-right font-bold text-slate-900">
                          {formatAmount(payroll.totalDeductions)}
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Net Salary Highlight Box */}
                  <table className="w-full border-collapse border border-red-300 text-xs">
                    <tbody>
                      <tr className="bg-red-50">
                        <td className="border border-red-300 px-2.5 py-2 font-bold text-slate-900">
                          Net Salary
                        </td>
                        <td className="border border-red-300 px-2.5 py-2 text-right font-extrabold text-red-700 text-sm w-28">
                          {formatAmount(payroll.netSalary)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Payment Details & Signatures */}
              <div className="pt-2 space-y-2 text-xs">
                <div className="grid grid-cols-[120px_10px_1fr] items-start">
                  <span className="text-slate-600 font-medium">Payment Method</span>
                  <span className="text-slate-500">:</span>
                  <div className="text-slate-800">
                    <span className="font-semibold">
                      {staff.bankName
                        ? `${staff.bankName} — ${staff.name}`
                        : payroll.paymentMethod?.replace("_", " ").toUpperCase() || "Bank Transfer"}
                    </span>
                    {staff.accountNumber && (
                      <div className="text-[11px] text-slate-600 font-mono">
                        A/C No. {staff.accountNumber} {staff.ifscCode ? `(${staff.ifscCode})` : ""}
                      </div>
                    )}
                    {payroll.transactionRef && (
                      <div className="text-[11px] text-emerald-700 font-mono">
                        UTR / Ref: {payroll.transactionRef}
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-[120px_10px_1fr] items-center">
                  <span className="text-slate-600 font-medium">Payment Date</span>
                  <span className="text-slate-500">:</span>
                  <span className="font-medium text-slate-800">
                    {payroll.paidAt
                      ? dayjs(payroll.paidAt).format("MMMM D, YYYY")
                      : `Pending (${payroll.status?.toUpperCase() || "DRAFT"})`}
                  </span>
                </div>

                {payroll.remarks && (
                  <div className="grid grid-cols-[120px_10px_1fr] items-center">
                    <span className="text-slate-600 font-medium">Remarks</span>
                    <span className="text-slate-500">:</span>
                    <span className="text-slate-700">{payroll.remarks}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-6 pt-5">
                  <div className="grid grid-cols-[120px_10px_1fr] items-end">
                    <span className="text-slate-600 font-medium">HR Signature</span>
                    <span className="text-slate-500">:</span>
                    <div className="border-b border-slate-400 h-7 w-36" />
                  </div>
                  <div className="grid grid-cols-[120px_10px_1fr] items-end">
                    <span className="text-slate-600 font-medium">Employee Signature</span>
                    <span className="text-slate-500">:</span>
                    <div className="border-b border-slate-400 h-7 w-36" />
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Red Curved Wave Accent */}
            <div className="w-full overflow-hidden leading-none pointer-events-none">
              <svg
                viewBox="0 0 1200 120"
                preserveAspectRatio="none"
                className="w-full h-14 sm:h-16"
              >
                <path
                  d="M0,40 C300,110 800,-10 1200,55 L1200,120 L0,120 Z"
                  fill="#da251d"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default PayslipModal;
