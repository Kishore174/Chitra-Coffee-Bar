import React, { useState, useEffect, useCallback, useMemo } from "react";
import { getAllAttendance } from "../../API/attendance";
import { getAllEmployees } from "../../API/employee";
import { getLeavesByDate } from "../../API/leaveRequest";
import { getHolidays, saveHoliday, deleteHoliday } from "../../API/holiday";
import dayjs from "dayjs";
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import toast from "react-hot-toast";
import {
  CheckIcon,
  ClockIcon,
  XMarkIcon,
  CalendarDaysIcon,
  MagnifyingGlassIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ArrowDownTrayIcon,
  UsersIcon,
  MapPinIcon,
  ArrowRightOnRectangleIcon,
  ArrowLeftOnRectangleIcon,
  TableCellsIcon,
  Squares2X2Icon,
  SparklesIcon,
  TrashIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";
import { FaFingerprint, FaUsersSlash } from "react-icons/fa";

const AttendanceManagement = () => {
  const [attendance, setAttendance] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(false);

  // Default to full current month so days 1..30/31 render in the matrix
  const [startDate, setStartDate] = useState(dayjs().startOf("month").format("YYYY-MM-DD"));
  const [endDate, setEndDate] = useState(dayjs().endOf("month").format("YYYY-MM-DD"));
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("matrix"); // 'matrix' | 'calendar' | 'cards'

  // Modals
  const [previewImage, setPreviewImage] = useState(null);
  const [showAbsents, setShowAbsents] = useState(false);
  const [selectedCell, setSelectedCell] = useState(null); // { employee, dateStr, record, leave, holiday }

  // Holiday Modal
  const [holidayModal, setHolidayModal] = useState(null); // { date, title, type, description, _id? }
  const [savingHoliday, setSavingHoliday] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [attRes, audRes, leaveRes, holRes] = await Promise.allSettled([
        getAllAttendance(null, startDate, endDate),
        getAllEmployees(),
        getLeavesByDate(null, startDate, endDate),
        getHolidays(startDate, endDate),
      ]);
      if (attRes.status === "rejected") console.error("Attendance API failed:", attRes.reason);
      if (audRes.status === "rejected") console.error("Employees API failed:", audRes.reason);
      if (leaveRes.status === "rejected") console.error("Leaves API failed:", leaveRes.reason);
      if (holRes.status === "rejected") console.error("Holidays API failed:", holRes.reason);

      setAttendance(attRes.status === "fulfilled" ? attRes.value.data || [] : []);
      setEmployees(audRes.status === "fulfilled" ? audRes.value.data || [] : []);
      setLeaves(leaveRes.status === "fulfilled" ? leaveRes.value.data || [] : []);
      setHolidays(holRes.status === "fulfilled" ? holRes.value.data || [] : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Month navigation
  const shiftMonth = (offset) => {
    const nextMonth = dayjs(startDate).add(offset, "month");
    setStartDate(nextMonth.startOf("month").format("YYYY-MM-DD"));
    setEndDate(nextMonth.endOf("month").format("YYYY-MM-DD"));
  };

  const setCurrentMonth = () => {
    setStartDate(dayjs().startOf("month").format("YYYY-MM-DD"));
    setEndDate(dayjs().endOf("month").format("YYYY-MM-DD"));
  };

  const setTodayOnly = () => {
    const t = dayjs().format("YYYY-MM-DD");
    setStartDate(t);
    setEndDate(t);
  };

  const todayStr = dayjs().format("YYYY-MM-DD");
  const isSingleDay = startDate === endDate;

  const datesInRange = useMemo(() => {
    const list = [];
    let curr = dayjs(startDate);
    const last = dayjs(endDate);
    while (curr.isBefore(last) || curr.isSame(last, "day")) {
      list.push(curr.format("YYYY-MM-DD"));
      curr = curr.add(1, "day");
      if (list.length > 62) break;
    }
    return list;
  }, [startDate, endDate]);

  const totalDays = datesInRange.length;

  // Lookup maps
  const attendanceMap = useMemo(() => {
    const map = {};
    attendance.forEach((record) => {
      const id = String(record.auditor?._id || record.auditor || "");
      if (id) {
        if (!map[id]) map[id] = {};
        const dStr = dayjs(record.date).format("YYYY-MM-DD");
        map[id][dStr] = record;
      }
    });
    return map;
  }, [attendance]);

  const leaveMap = useMemo(() => {
    const map = {};
    leaves.forEach((leave) => {
      const id = String(leave.auditor?._id || leave.auditor || "");
      if (id) {
        if (!map[id]) map[id] = [];
        map[id].push(leave);
      }
    });
    return map;
  }, [leaves]);

  const holidayMap = useMemo(() => {
    const map = {};
    holidays.forEach((h) => {
      if (h.date) map[h.date] = h;
    });
    return map;
  }, [holidays]);

  // Filtered employees
  const filteredEmployees = useMemo(() => {
    if (!searchQuery.trim()) return employees;
    const q = searchQuery.toLowerCase();
    return employees.filter((e) => {
      const name = (e.name || "").toLowerCase();
      const phone = (e.phone || "").toString();
      const role = (e.designation || e.role || "").toLowerCase();
      return name.includes(q) || phone.includes(q) || role.includes(q);
    });
  }, [employees, searchQuery]);

  // Merged summary per employee
  const mergedData = useMemo(() => {
    return filteredEmployees.map((employee) => {
      const empId = String(employee._id);
      const empAttByDate = attendanceMap[empId] || {};
      const empLeaves = leaveMap[empId] || [];

      let presentDays = 0;
      let checkedInDays = 0;
      let totalHours = 0;
      let onLeaveDays = 0;
      let absentDays = 0;

      const dayCells = datesInRange.map((dStr) => {
        const record = empAttByDate[dStr] || null;
        const leave =
          empLeaves.find(
            (l) =>
              dayjs(l.fromDate).format("YYYY-MM-DD") <= dStr &&
              dayjs(l.toDate).format("YYYY-MM-DD") >= dStr
          ) || null;
        const holiday = holidayMap[dStr] || null;
        const isFuture = dStr > todayStr;

        if (record) {
          if (record.status === "checked-out") {
            presentDays++;
            totalHours += record.totalHours || 0;
          } else {
            checkedInDays++;
          }
        } else if (holiday) {
          // Holiday does not count as absent
        } else if (leave) {
          onLeaveDays++;
        } else if (!isFuture) {
          absentDays++;
        }

        return { dateStr: dStr, record, leave, holiday, isFuture };
      });

      return {
        employee,
        presentDays,
        checkedInDays,
        onLeaveDays,
        absentDays,
        totalHours,
        dayCells,
      };
    });
  }, [filteredEmployees, attendanceMap, leaveMap, holidayMap, datesInRange, todayStr]);

  // KPI totals
  const totalPresent = mergedData.reduce((acc, curr) => acc + curr.presentDays, 0);
  const totalCheckedIn = mergedData.reduce((acc, curr) => acc + curr.checkedInDays, 0);
  const totalOnLeave = mergedData.reduce((acc, curr) => acc + curr.onLeaveDays, 0);
  const totalAbsent = mergedData.reduce((acc, curr) => acc + curr.absentDays, 0);

  // Calendar Grid Data for the active month (Mon-Sun)
  const activeMonthRef = dayjs(startDate);
  const calendarDays = useMemo(() => {
    const monthStart = activeMonthRef.startOf("month");
    const monthEnd = activeMonthRef.endOf("month");
    // Monday = 0 ... Sunday = 6
    const startWeekday = (monthStart.day() + 6) % 7;
    const days = [];
    for (let i = 0; i < startWeekday; i++) {
      days.push(null);
    }
    let cur = monthStart;
    while (cur.isBefore(monthEnd) || cur.isSame(monthEnd, "day")) {
      days.push(cur.format("YYYY-MM-DD"));
      cur = cur.add(1, "day");
    }
    return days;
  }, [activeMonthRef]);

  // Holiday Handlers
  const openHolidayModal = (dateStr) => {
    const existing = holidayMap[dateStr];
    setHolidayModal({
      _id: existing?._id || null,
      date: dateStr,
      title: existing?.title || "",
      type: existing?.type || "public",
      description: existing?.description || "",
    });
  };

  const handleSaveHoliday = async (e) => {
    e.preventDefault();
    if (!holidayModal?.title?.trim()) {
      toast.error("Please enter a holiday title");
      return;
    }
    setSavingHoliday(true);
    try {
      const res = await saveHoliday({
        date: holidayModal.date,
        title: holidayModal.title,
        type: holidayModal.type,
        description: holidayModal.description,
      });
      toast.success(res.message || "Holiday saved");
      setHolidayModal(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save holiday");
    } finally {
      setSavingHoliday(false);
    }
  };

  const handleRemoveHoliday = async () => {
    if (!holidayModal?._id) return;
    setSavingHoliday(true);
    try {
      await deleteHoliday(holidayModal._id);
      toast.success("Holiday removed");
      setHolidayModal(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to remove holiday");
    } finally {
      setSavingHoliday(false);
    }
  };

  const handleMarkAllSundays = async () => {
    const sundays = calendarDays.filter((d) => d && dayjs(d).day() === 0);
    if (sundays.length === 0) return;
    setSavingHoliday(true);
    try {
      const res = await saveHoliday({
        dates: sundays,
        title: "Sunday Weekly Off",
        type: "weekly_off",
        description: "Weekly Sunday holiday",
      });
      toast.success(res.message || `Marked ${sundays.length} Sundays as Weekly Off`);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to mark Sundays");
    } finally {
      setSavingHoliday(false);
    }
  };

  // Absents list (excluding holidays & future dates)
  const getAbsentsList = () => {
    const absents = [];
    datesInRange
      .filter((d) => d <= todayStr && !holidayMap[d])
      .forEach((dStr) => {
        const absentEmployees = [];
        filteredEmployees.forEach((emp) => {
          const empId = String(emp._id);
          const record = attendanceMap[empId]?.[dStr];
          const empLeaves = leaveMap[empId] || [];
          const leave = empLeaves.find(
            (l) =>
              dayjs(l.fromDate).format("YYYY-MM-DD") <= dStr &&
              dayjs(l.toDate).format("YYYY-MM-DD") >= dStr
          );
          if (!record && !leave) {
            absentEmployees.push(emp.name);
          }
        });
        if (absentEmployees.length > 0) {
          absents.push({ date: dStr, names: absentEmployees });
        }
      });
    return absents;
  };

  // Excel Export
  const handleExportExcel = async () => {
    const workbook = new ExcelJS.Workbook();

    const summarySheet = workbook.addWorksheet("Summary");
    summarySheet.columns = [
      { header: "Employee Name", key: "name", width: 25 },
      { header: "Role / Designation", key: "role", width: 20 },
      { header: "Phone", key: "phone", width: 15 },
      { header: "Total Days in Range", key: "totalDays", width: 20 },
      { header: "Present Days", key: "presentDays", width: 15 },
      { header: "Checked In (Pending Out)", key: "checkedInDays", width: 25 },
      { header: "Leave Days", key: "leaveDays", width: 15 },
      { header: "Absent Days", key: "absentDays", width: 15 },
      { header: "Total Hours Worked", key: "totalHours", width: 20 },
    ];
    summarySheet.getRow(1).font = { bold: true };

    mergedData.forEach((d) => {
      summarySheet.addRow({
        name: d.employee.name,
        role: d.employee.designation || d.employee.role || "Staff",
        phone: d.employee.phone,
        totalDays,
        presentDays: d.presentDays,
        checkedInDays: d.checkedInDays,
        leaveDays: d.onLeaveDays,
        absentDays: d.absentDays,
        totalHours: d.totalHours.toFixed(2),
      });
    });

    const dateWiseSheet = workbook.addWorksheet("Date-wise");
    const dateColumns = datesInRange.map((d) => ({
      header: dayjs(d).format("DD MMM YYYY"),
      key: d,
      width: 20,
    }));

    dateWiseSheet.columns = [
      { header: "Employee Name", key: "name", width: 25 },
      { header: "Phone", key: "phone", width: 15 },
      ...dateColumns,
    ];
    dateWiseSheet.getRow(1).font = { bold: true };

    mergedData.forEach(({ employee, dayCells }) => {
      const rowData = {
        name: employee.name,
        phone: employee.phone,
      };

      dayCells.forEach(({ dateStr, record, leave, holiday, isFuture }) => {
        let text = holiday
          ? `Holiday: ${holiday.title}`
          : isFuture
          ? "-"
          : "Absent";
        if (record) {
          const inTime = record.checkIn?.time ? dayjs(record.checkIn.time).format("hh:mm A") : "-";
          const outTime = record.checkOut?.time
            ? dayjs(record.checkOut.time).format("hh:mm A")
            : "-";
          const hours = record.totalHours ? record.totalHours.toFixed(1) + " hrs" : "-";
          if (record.status === "checked-out") {
            text = `Present\nIn: ${inTime}\nOut: ${outTime}\nWork: ${hours}`;
          } else {
            text = `Checked In\nIn: ${inTime}`;
          }
        } else if (leave && !holiday) {
          text = "On Leave";
        }
        rowData[dateStr] = text;
      });

      const row = dateWiseSheet.addRow(rowData);
      dayCells.forEach((_, index) => {
        const cell = row.getCell(3 + index);
        const val = String(cell.value || "");
        cell.alignment = { wrapText: true, vertical: "top" };
        if (val.startsWith("Present")) cell.font = { color: { argb: "FF008000" } };
        else if (val.startsWith("Absent")) cell.font = { color: { argb: "FFFF0000" } };
        else if (val.startsWith("On Leave")) cell.font = { color: { argb: "FF800080" } };
        else if (val.startsWith("Checked In")) cell.font = { color: { argb: "FFFFA500" } };
        else if (val.startsWith("Holiday")) cell.font = { color: { argb: "FF0284C7" } };
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    saveAs(blob, `Attendance_Export_${startDate}_to_${endDate}.xlsx`);
  };

  // Render Matrix Cell Icon
  const renderMatrixCell = (employee, cell) => {
    const { dateStr, record, leave, holiday, isFuture } = cell;

    // 1. Present (Checked Out) -> Green circle with checkmark
    if (record && record.status === "checked-out") {
      return (
        <button
          onClick={() => setSelectedCell({ employee, dateStr, record, leave, holiday })}
          title={`${employee.name} • ${dayjs(dateStr).format("DD MMM")}: Present (${
            record.totalHours ? record.totalHours.toFixed(1) + "h" : "Checked out"
          })`}
          className="w-6 h-6 rounded-full border-[1.5px] border-emerald-500 text-emerald-600 bg-emerald-50/40 hover:bg-emerald-100 inline-flex items-center justify-center transition-transform hover:scale-110"
        >
          <CheckIcon className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>
      );
    }

    // 2. Checked In -> Amber circle with clock
    if (record && record.status === "checked-in") {
      return (
        <button
          onClick={() => setSelectedCell({ employee, dateStr, record, leave, holiday })}
          title={`${employee.name} • ${dayjs(dateStr).format("DD MMM")}: Checked In`}
          className="w-6 h-6 rounded-full border-[1.5px] border-amber-400 text-amber-500 bg-amber-50/40 hover:bg-amber-100 inline-flex items-center justify-center transition-transform hover:scale-110"
        >
          <ClockIcon className="w-3.5 h-3.5 stroke-[2.2]" />
        </button>
      );
    }

    // 3. Holiday -> Sky blue circle with star
    if (holiday) {
      return (
        <button
          onClick={() => setSelectedCell({ employee, dateStr, record, leave, holiday })}
          title={`${dayjs(dateStr).format("DD MMM")}: Holiday — ${holiday.title}`}
          className="w-6 h-6 rounded-full border-[1.5px] border-sky-400 text-sky-600 bg-sky-50 hover:bg-sky-100 inline-flex items-center justify-center transition-transform hover:scale-110"
        >
          <SparklesIcon className="w-3.5 h-3.5 stroke-[2]" />
        </button>
      );
    }

    // 4. Approved Leave -> Purple circle with calendar icon
    if (leave) {
      return (
        <button
          onClick={() => setSelectedCell({ employee, dateStr, record, leave, holiday })}
          title={`${employee.name} • ${dayjs(dateStr).format("DD MMM")}: On Leave (${
            leave.leaveType || "Leave"
          })`}
          className="w-6 h-6 rounded-full border-[1.5px] border-purple-400 text-purple-600 bg-purple-50/50 hover:bg-purple-100 inline-flex items-center justify-center transition-transform hover:scale-110"
        >
          <CalendarDaysIcon className="w-3.5 h-3.5 stroke-[2]" />
        </button>
      );
    }

    // 5. Future date -> Light gray empty circle
    if (isFuture) {
      return (
        <span
          title={`${employee.name} • ${dayjs(dateStr).format("DD MMM")}: Upcoming`}
          className="w-6 h-6 rounded-full border border-slate-200 inline-block align-middle"
        />
      );
    }

    // 6. Absent -> Red circle with X
    return (
      <button
        onClick={() => setSelectedCell({ employee, dateStr, record: null, leave: null, holiday: null })}
        title={`${employee.name} • ${dayjs(dateStr).format("DD MMM")}: Absent`}
        className="w-6 h-6 rounded-full border-[1.5px] border-rose-400 text-rose-500 bg-rose-50/40 hover:bg-rose-100 inline-flex items-center justify-center transition-transform hover:scale-110"
      >
        <XMarkIcon className="w-3.5 h-3.5 stroke-[2.5]" />
      </button>
    );
  };

  return (
    <div className="min-h-screen poppins-regular text-slate-700 text-xs pb-10 font-sans">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* ── 1. Header ── */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-red-50 text-red-600 border border-red-100">
              <FaFingerprint className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-800 tracking-tight">
                Attendance Management
              </h1>
              <p className="text-[11px] text-slate-400 font-normal">
                Monthly attendance matrix, holiday calendar management, leave tracking, and Excel reporting.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* View Mode Toggle: Matrix | Calendar | Summary */}
            <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
              <button
                onClick={() => setViewMode("matrix")}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all ${
                  viewMode === "matrix"
                    ? "bg-white text-red-600 shadow-xs font-semibold"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <TableCellsIcon className="w-3.5 h-3.5" />
                <span>Matrix</span>
              </button>
              <button
                onClick={() => setViewMode("calendar")}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all ${
                  viewMode === "calendar"
                    ? "bg-white text-red-600 shadow-xs font-semibold"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <CalendarDaysIcon className="w-3.5 h-3.5" />
                <span>Holiday Calendar</span>
              </button>
              <button
                onClick={() => setViewMode("cards")}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all ${
                  viewMode === "cards"
                    ? "bg-white text-red-600 shadow-xs font-semibold"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Squares2X2Icon className="w-3.5 h-3.5" />
                <span>Summary</span>
              </button>
            </div>

            <button
              onClick={() => setShowAbsents(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold hover:bg-slate-50 text-slate-700 transition shadow-xs"
            >
              <FaUsersSlash className="text-red-500 w-3.5 h-3.5" />
              <span>View Absents</span>
            </button>

            <button
              onClick={handleExportExcel}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 transition shadow-xs"
            >
              <ArrowDownTrayIcon className="w-3.5 h-3.5" />
              <span>Export Excel</span>
            </button>
          </div>
        </div>

        {/* ── 2. Date Range & Search Bar ── */}
        <div className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => shiftMonth(-1)}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition"
              title="Previous Month"
            >
              <ChevronLeftIcon className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1">
              <CalendarDaysIcon className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none"
              />
            </div>

            <span className="text-slate-400 font-medium">to</span>

            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1">
              <CalendarDaysIcon className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none"
              />
            </div>

            <button
              onClick={() => shiftMonth(1)}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition"
              title="Next Month"
            >
              <ChevronRightIcon className="w-4 h-4" />
            </button>

            <button
              onClick={setCurrentMonth}
              className="px-2.5 py-1 rounded-md bg-red-50 text-red-600 hover:bg-red-100 text-[11px] font-semibold transition"
            >
              This Month
            </button>

            <button
              onClick={setTodayOnly}
              className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 hover:bg-slate-200 text-[11px] font-semibold transition"
            >
              Today
            </button>
          </div>

          <div className="flex items-center justify-between lg:justify-end gap-3">
            <div className="relative min-w-[200px]">
              <MagnifyingGlassIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search employee..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-7 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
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

            <div className="text-right shrink-0">
              <p className="text-xs font-bold text-slate-800">
                {isSingleDay
                  ? dayjs(startDate).format("DD MMM YYYY")
                  : `${dayjs(startDate).format("DD MMM")} – ${dayjs(endDate).format("DD MMM YYYY")}`}
              </p>
              <p className="text-[10px] text-slate-400">
                {totalDays} Day{totalDays !== 1 ? "s" : ""} • {holidays.length} Holiday
                {holidays.length !== 1 ? "s" : ""}
              </p>
            </div>
          </div>
        </div>

        {/* ── 3. KPI Summary Cards ── */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          <div className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-3 text-center">
            <p className="text-xl font-bold text-slate-800">{filteredEmployees.length}</p>
            <p className="text-[11px] text-slate-500 font-medium">Total Employees</p>
          </div>
          <div className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-3 text-center">
            <p className="text-xl font-bold text-emerald-600">{totalPresent}</p>
            <p className="text-[11px] text-slate-500 font-medium">Present Days</p>
          </div>
          <div className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-3 text-center">
            <p className="text-xl font-bold text-amber-500">{totalCheckedIn}</p>
            <p className="text-[11px] text-slate-500 font-medium">Checked In</p>
          </div>
          <div className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-3 text-center">
            <p className="text-xl font-bold text-purple-600">{totalOnLeave}</p>
            <p className="text-[11px] text-slate-500 font-medium">Leave Days</p>
          </div>
          <div className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-3 text-center col-span-2 sm:col-span-1">
            <p className="text-xl font-bold text-rose-600">{totalAbsent}</p>
            <p className="text-[11px] text-slate-500 font-medium">Absent Days</p>
          </div>
        </div>

        {/* ── 4. Main View: Holiday Calendar OR Matrix OR Summary Cards ── */}
        {viewMode === "calendar" ? (
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
            {/* Calendar Toolbar */}
            <div className="p-4 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/60">
              <div>
                <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <CalendarDaysIcon className="w-4 h-4 text-red-600" />
                  <span>{activeMonthRef.format("MMMM YYYY")} — Holiday Calendar</span>
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Click any date cell to mark or remove a holiday. Marked holidays are automatically excluded from Absent counts & Payroll LOP.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleMarkAllSundays}
                  disabled={savingHoliday}
                  className="px-3 py-1.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 font-semibold text-xs transition"
                >
                  Mark All Sundays Off
                </button>
                <button
                  onClick={() => openHolidayModal(todayStr)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold text-xs transition shadow-xs"
                >
                  <PlusIcon className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Mark Holiday</span>
                </button>
              </div>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, idx) => (
                <div
                  key={day}
                  className={`py-2.5 ${idx === 6 ? "text-red-500" : ""}`}
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Days Grid */}
            <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
              {calendarDays.map((dStr, idx) => {
                if (!dStr) {
                  return <div key={`empty-${idx}`} className="min-h-[84px] sm:min-h-[100px] bg-slate-50/40" />;
                }
                const d = dayjs(dStr);
                const holiday = holidayMap[dStr];
                const isTodayCell = dStr === todayStr;
                const isSunday = d.day() === 0;

                return (
                  <button
                    key={dStr}
                    type="button"
                    onClick={() => openHolidayModal(dStr)}
                    className={`min-h-[84px] sm:min-h-[100px] p-2 text-left flex flex-col justify-between transition-colors hover:bg-slate-50 ${
                      holiday
                        ? "bg-sky-50/50 hover:bg-sky-50"
                        : isTodayCell
                        ? "bg-red-50/30"
                        : "bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${
                          isTodayCell
                            ? "bg-red-600 text-white"
                            : isSunday
                            ? "text-red-500"
                            : "text-slate-700"
                        }`}
                      >
                        {d.format("D")}
                      </span>
                      {holiday && (
                        <SparklesIcon className="w-4 h-4 text-sky-600 shrink-0" />
                      )}
                    </div>

                    {holiday ? (
                      <div className="mt-1.5 w-full">
                        <div className="px-2 py-1 rounded-md bg-sky-100 border border-sky-200 text-sky-800 font-semibold text-[10px] leading-tight line-clamp-2">
                          {holiday.title}
                        </div>
                        <div className="text-[9px] text-sky-600 uppercase font-medium mt-0.5 px-0.5">
                          {holiday.type?.replace("_", " ")}
                        </div>
                      </div>
                    ) : (
                      <span className="text-[10px] text-slate-300 font-normal">
                        Click to mark
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ) : loading ? (
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-12 text-center text-slate-400">
            Loading attendance records...
          </div>
        ) : mergedData.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-12 text-center text-slate-400">
            <UsersIcon className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            No employees found matching your search.
          </div>
        ) : viewMode === "matrix" ? (
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
            {/* Legend Bar */}
            <div className="px-4 py-2.5 bg-slate-50/70 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-slate-600">
                Click any date header to mark holiday, or click any icon for daily details
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <span className="w-4 h-4 rounded-full border-[1.5px] border-emerald-500 text-emerald-600 inline-flex items-center justify-center">
                    <CheckIcon className="w-2.5 h-2.5 stroke-[2.5]" />
                  </span>
                  Present
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <span className="w-4 h-4 rounded-full border-[1.5px] border-amber-400 text-amber-500 inline-flex items-center justify-center">
                    <ClockIcon className="w-2.5 h-2.5 stroke-[2.2]" />
                  </span>
                  Checked In
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <span className="w-4 h-4 rounded-full border-[1.5px] border-purple-400 text-purple-600 inline-flex items-center justify-center">
                    <CalendarDaysIcon className="w-2.5 h-2.5" />
                  </span>
                  On Leave
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <span className="w-4 h-4 rounded-full border-[1.5px] border-sky-400 text-sky-600 inline-flex items-center justify-center">
                    <SparklesIcon className="w-2.5 h-2.5" />
                  </span>
                  Holiday
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <span className="w-4 h-4 rounded-full border-[1.5px] border-rose-400 text-rose-500 inline-flex items-center justify-center">
                    <XMarkIcon className="w-2.5 h-2.5 stroke-[2.5]" />
                  </span>
                  Absent
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <span className="w-4 h-4 rounded-full border border-slate-200 inline-block" />
                  Upcoming
                </span>
              </div>
            </div>

            {/* Matrix Grid Table */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-white">
                    <th className="sticky left-0 z-20 bg-white px-4 py-3.5 text-xs font-semibold text-slate-700 min-w-[200px] sm:min-w-[230px] border-r border-slate-100 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.04)]">
                      Employee
                    </th>
                    {datesInRange.map((dStr) => {
                      const d = dayjs(dStr);
                      const isTodayCol = dStr === todayStr;
                      const isSunday = d.day() === 0;
                      const holiday = holidayMap[dStr];
                      return (
                        <th
                          key={dStr}
                          onClick={() => openHolidayModal(dStr)}
                          className={`px-2 py-3 text-center min-w-[40px] font-semibold text-xs cursor-pointer transition-colors hover:bg-sky-50 ${
                            holiday
                              ? "text-sky-700 bg-sky-50/70"
                              : isTodayCol
                              ? "text-red-600 bg-red-50/40"
                              : isSunday
                              ? "text-slate-400 bg-slate-50/50"
                              : "text-slate-700"
                          }`}
                          title={
                            holiday
                              ? `${d.format("DD MMM YYYY")} — Holiday: ${holiday.title} (Click to edit)`
                              : `${d.format("dddd, DD MMM YYYY")} (Click to mark holiday)`
                          }
                        >
                          <div>{d.format("D")}</div>
                          <div className="text-[9px] font-normal uppercase">
                            {holiday ? (
                              <span className="text-sky-600 font-bold">HOL</span>
                            ) : (
                              <span className="text-slate-400">{d.format("ddd")}</span>
                            )}
                          </div>
                        </th>
                      );
                    })}
                    <th className="px-3 py-3 text-right text-[11px] font-semibold text-slate-500 uppercase tracking-wider min-w-[80px] border-l border-slate-100">
                      Hours
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {mergedData.map(({ employee, dayCells, totalHours }) => {
                    const roleText = (
                      employee.designation ||
                      employee.role ||
                      "STAFF"
                    ).toUpperCase();
                    return (
                      <tr
                        key={employee._id}
                        className="hover:bg-slate-50/60 transition-colors group"
                      >
                        <td className="sticky left-0 z-10 bg-white group-hover:bg-slate-50/95 px-4 py-3 border-r border-slate-100 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.04)]">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-semibold text-xs shrink-0 overflow-hidden border border-slate-200/80">
                              {employee.profile ? (
                                <img
                                  src={employee.profile}
                                  alt={employee.name}
                                  className="w-9 h-9 rounded-full object-cover"
                                  onError={(e) => {
                                    e.target.style.display = "none";
                                    e.target.parentElement.textContent =
                                      employee.name?.charAt(0)?.toUpperCase() || "?";
                                  }}
                                />
                              ) : (
                                employee.name?.charAt(0)?.toUpperCase() || "?"
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-slate-800 text-xs uppercase tracking-wide truncate max-w-[150px]">
                                {employee.name}
                              </div>
                              <div className="text-[10px] text-slate-400 uppercase tracking-wider truncate max-w-[150px] mt-0.5">
                                {roleText}
                              </div>
                            </div>
                          </div>
                        </td>

                        {dayCells.map((cell) => {
                          const isTodayCol = cell.dateStr === todayStr;
                          const isSunday = dayjs(cell.dateStr).day() === 0;
                          return (
                            <td
                              key={cell.dateStr}
                              className={`px-2 py-3 text-center ${
                                cell.holiday
                                  ? "bg-sky-50/35"
                                  : isTodayCol
                                  ? "bg-red-50/25"
                                  : isSunday
                                  ? "bg-slate-50/40"
                                  : ""
                              }`}
                            >
                              {renderMatrixCell(employee, cell)}
                            </td>
                          );
                        })}

                        <td className="px-3 py-3 text-right font-semibold text-slate-700 text-xs border-l border-slate-100 whitespace-nowrap">
                          {totalHours.toFixed(1)} hrs
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* ── Summary Cards View ── */
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs divide-y divide-slate-100">
            {mergedData.map(({ employee, presentDays, absentDays, onLeaveDays, totalHours }) => (
              <div
                key={employee._id}
                className="p-4 hover:bg-slate-50/60 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden border border-red-100">
                    {employee.profile ? (
                      <img
                        src={employee.profile}
                        alt=""
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      employee.name?.charAt(0)?.toUpperCase() || "?"
                    )}
                  </div>
                  <div>
                    <p className="font-bold text-slate-800 text-xs uppercase">{employee.name}</p>
                    <p className="text-[11px] text-slate-400">
                      {employee.designation || employee.role} • {employee.phone}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 font-semibold text-[11px]">
                    {presentDays} Present
                  </span>
                  <span className="px-2.5 py-1 rounded-md bg-rose-50 text-rose-600 font-semibold text-[11px]">
                    {absentDays} Absent
                  </span>
                  <span className="px-2.5 py-1 rounded-md bg-purple-50 text-purple-600 font-semibold text-[11px]">
                    {onLeaveDays} Leave
                  </span>
                  <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-bold text-[11px]">
                    {totalHours.toFixed(1)} hrs
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Mark / Edit Holiday Modal ── */}
      {holidayModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setHolidayModal(null)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl w-full max-w-md border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-red-50 text-red-600 border border-red-100">
                  <SparklesIcon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">
                    {holidayModal._id ? "Edit Holiday" : "Mark Holiday"}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {dayjs(holidayModal.date).format("dddd, DD MMM YYYY")}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setHolidayModal(null)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveHoliday} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Date
                </label>
                <input
                  type="date"
                  value={holidayModal.date}
                  onChange={(e) =>
                    setHolidayModal((prev) => ({ ...prev, date: e.target.value }))
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Holiday Name / Occasion <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={holidayModal.title}
                  onChange={(e) =>
                    setHolidayModal((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="e.g. Pongal, Republic Day, Company Off..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Holiday Type
                </label>
                <select
                  value={holidayModal.type}
                  onChange={(e) =>
                    setHolidayModal((prev) => ({ ...prev, type: e.target.value }))
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800"
                >
                  <option value="public">Public / National Holiday</option>
                  <option value="company">Company Holiday</option>
                  <option value="weekly_off">Weekly Off</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={holidayModal.description}
                  onChange={(e) =>
                    setHolidayModal((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Optional details..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-800"
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                {holidayModal._id ? (
                  <button
                    type="button"
                    disabled={savingHoliday}
                    onClick={handleRemoveHoliday}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-semibold text-xs"
                  >
                    <TrashIcon className="w-3.5 h-3.5" />
                    <span>Remove Holiday</span>
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setHolidayModal(null)}
                    className="px-3 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingHoliday}
                    className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-md text-xs font-semibold shadow-xs"
                  >
                    {savingHoliday ? "Saving..." : "Save Holiday"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Day Detail Modal ── */}
      {selectedCell && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedCell(null)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl w-full max-w-md border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold uppercase text-slate-800">
                  {selectedCell.employee.name}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {dayjs(selectedCell.dateStr).format("dddd, DD MMM YYYY")}
                </p>
              </div>
              <button
                onClick={() => setSelectedCell(null)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              {selectedCell.holiday && (
                <div className="p-3 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-sky-800 flex items-center gap-1.5">
                      <SparklesIcon className="w-4 h-4 text-sky-600" />
                      <span>Holiday: {selectedCell.holiday.title}</span>
                    </div>
                    <div className="text-[11px] text-sky-600 capitalize mt-0.5">
                      {selectedCell.holiday.type?.replace("_", " ")}
                    </div>
                  </div>
                </div>
              )}

              {selectedCell.record ? (
                <>
                  <div className="flex items-start gap-3 bg-emerald-50/70 border border-emerald-100 rounded-lg p-3">
                    {selectedCell.record.checkIn?.selfieUrl ? (
                      <img
                        src={selectedCell.record.checkIn.selfieUrl}
                        alt="Check-in"
                        className="w-14 h-14 rounded-lg object-cover border border-emerald-200 cursor-pointer shrink-0"
                        onClick={() => setPreviewImage(selectedCell.record.checkIn.selfieUrl)}
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                        <ArrowRightOnRectangleIcon className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-emerald-700">Check-In</div>
                      <div className="text-slate-800 font-medium mt-0.5">
                        {selectedCell.record.checkIn?.time
                          ? dayjs(selectedCell.record.checkIn.time).format("hh:mm A")
                          : "—"}
                      </div>
                      {selectedCell.record.checkIn?.location?.latitude !== 0 && (
                        <a
                          href={`https://www.google.com/maps?q=${selectedCell.record.checkIn.location.latitude},${selectedCell.record.checkIn.location.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-emerald-700 underline mt-1"
                        >
                          <MapPinIcon className="w-3 h-3" />
                          View Location
                        </a>
                      )}
                    </div>
                  </div>

                  {selectedCell.record.checkOut?.time ? (
                    <div className="flex items-start gap-3 bg-blue-50/70 border border-blue-100 rounded-lg p-3">
                      {selectedCell.record.checkOut.selfieUrl ? (
                        <img
                          src={selectedCell.record.checkOut.selfieUrl}
                          alt="Check-out"
                          className="w-14 h-14 rounded-lg object-cover border border-blue-200 cursor-pointer shrink-0"
                          onClick={() => setPreviewImage(selectedCell.record.checkOut.selfieUrl)}
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                          <ArrowLeftOnRectangleIcon className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-blue-700">Check-Out</div>
                        <div className="text-slate-800 font-medium mt-0.5">
                          {dayjs(selectedCell.record.checkOut.time).format("hh:mm A")} •{" "}
                          <strong>{selectedCell.record.totalHours?.toFixed(1) || 0} hrs</strong>
                        </div>
                        {selectedCell.record.checkOut.location?.latitude !== 0 && (
                          <a
                            href={`https://www.google.com/maps?q=${selectedCell.record.checkOut.location.latitude},${selectedCell.record.checkOut.location.longitude}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-blue-700 underline mt-1"
                          >
                            <MapPinIcon className="w-3 h-3" />
                            View Location
                          </a>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 font-medium flex items-center gap-2">
                      <ClockIcon className="w-4 h-4" />
                      <span>Checked in — awaiting check-out</span>
                    </div>
                  )}
                </>
              ) : selectedCell.leave ? (
                <div className="p-3.5 rounded-lg bg-purple-50 border border-purple-200 space-y-1">
                  <div className="font-bold text-purple-800 capitalize">
                    On Leave ({selectedCell.leave.leaveType || "Leave"})
                  </div>
                  <div className="text-slate-600">
                    {dayjs(selectedCell.leave.fromDate).format("DD MMM YYYY")} –{" "}
                    {dayjs(selectedCell.leave.toDate).format("DD MMM YYYY")}
                  </div>
                  <div className="text-slate-700 pt-1">
                    <strong>Reason:</strong> {selectedCell.leave.reason}
                  </div>
                </div>
              ) : !selectedCell.holiday ? (
                <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-center font-medium">
                  No check-in or approved leave recorded for this date (Absent).
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* ── Absents Modal ── */}
      {showAbsents && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowAbsents(false)}
        >
          <div
            className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[80vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b flex justify-between items-center bg-slate-50 rounded-t-xl">
              <h3 className="font-bold text-sm flex items-center gap-2 text-slate-800">
                <FaUsersSlash className="text-red-500" /> Absents List
              </h3>
              <button
                onClick={() => setShowAbsents(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto flex-1 bg-slate-50/50">
              {getAbsentsList().length === 0 ? (
                <p className="text-center text-slate-500 py-6 italic">
                  No absences found in this date range.
                </p>
              ) : (
                <div className="space-y-3">
                  {getAbsentsList().map((item, idx) => (
                    <div
                      key={idx}
                      className="bg-white p-3 rounded-lg border border-slate-200/80 shadow-xs"
                    >
                      <h4 className="font-semibold text-slate-800 mb-2 border-b border-slate-100 pb-1 text-xs">
                        {dayjs(item.date).format("dddd, DD MMM YYYY")}
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {item.names.map((name, i) => (
                          <span
                            key={i}
                            className="bg-rose-50 text-rose-600 border border-rose-100 px-2 py-0.5 rounded text-[11px] font-medium"
                          >
                            {name}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Selfie Preview Modal ── */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-lg w-full" onClick={(e) => e.stopPropagation()}>
            <img src={previewImage} alt="Selfie preview" className="w-full rounded-xl shadow-2xl" />
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute -top-3 -right-3 bg-white text-slate-700 rounded-full w-8 h-8 flex items-center justify-center shadow-lg hover:bg-slate-100 font-bold"
            >
              <XMarkIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceManagement;
