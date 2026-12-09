import React, { useEffect, useState, useMemo } from 'react';
import dayjs from 'dayjs';
import { Link, useNavigate } from 'react-router-dom';
import {
  ClipboardDocumentCheckIcon,
  ClipboardDocumentListIcon,
  UserGroupIcon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationCircleIcon,
  ArrowPathIcon,
  CalendarIcon,
  MapPinIcon,
  ChevronRightIcon,
  ChevronLeftIcon,
  MagnifyingGlassIcon,
  ArrowDownTrayIcon,
  SparklesIcon,
  XMarkIcon,
  BuildingStorefrontIcon,
  PhoneIcon,
  EnvelopeIcon,
  ArrowRightIcon,
  TrashIcon,
  EyeIcon,
} from '@heroicons/react/24/outline';
import {
  FaStar,
  FaExclamationTriangle,
  FaRoute,
  FaHistory,
  FaExternalLinkAlt,
} from 'react-icons/fa';
import { assignAuditorsAudit, assignAuditRoute, getAllAudits, getAuditByAuditor } from '../../API/audits';
import { getAuditDataV2, getAuditByAuditorV2 } from '../../API/auditV2';
import { getRoutesByAuditor, getRoute, scheduleRoute } from '../../API/createRoute';
import { useAuth } from '../../context/AuthProvider';
import { auditAssign, deleteAudit } from '../../API/employee';
import toast from 'react-hot-toast';
import Loader from '../Loader';
import { formatTime, calculateDuration, formatDuration } from '../../utils/tool';

const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const Table = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Selected Date State (Defaults to Today)
  const [selectedDate, setSelectedDate] = useState(dayjs());
  const [weekStart, setWeekStart] = useState(dayjs().startOf('week'));

  // Data States
  const [audits, setAudits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [routes, setRoutes] = useState([]);
  const [selectedRoute, setSelectedRoute] = useState('');
  const [showOldAudits, setShowOldAudits] = useState(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'completed' | 'pending_approval' | 'in progress' | 'pending' | 'critical'

  // Delete Modal State
  const [auditToDelete, setAuditToDelete] = useState(null);
  const [isConfirmDialogOpen, setConfirmDialogOpen] = useState(false);

  // 7 dates for the currently displayed week
  const weekDates = useMemo(() => {
    return Array.from({ length: 7 }, (_, index) => weekStart.add(index, 'day'));
  }, [weekStart]);

  // Navigate week forward / backward
  const handlePrevWeek = () => {
    setWeekStart((prev) => prev.subtract(1, 'week'));
  };

  const handleNextWeek = () => {
    setWeekStart((prev) => prev.add(1, 'week'));
  };

  // Jump to today
  const handleJumpToToday = () => {
    const today = dayjs();
    setSelectedDate(today);
    setWeekStart(today.startOf('week'));
  };

  // Jump to specific date
  const handleDateSelect = (date) => {
    const dayObj = dayjs(date);
    setSelectedDate(dayObj);
    setWeekStart(dayObj.startOf('week'));
  };

  // Quick Date presets
  const handleQuickPreset = (preset) => {
    let target = dayjs();
    if (preset === 'yesterday') target = dayjs().subtract(1, 'day');
    else if (preset === 'tomorrow') target = dayjs().add(1, 'day');
    handleDateSelect(target);
  };

  // Fetch audits for selected date
  const fetchAudits = () => {
    if (!user) return;
    setLoading(true);
    const formattedDate = selectedDate.format('YYYY-MM-DD');

    if (showOldAudits) {
      if (user.role === 'super-admin') {
        getAllAudits({ date: formattedDate })
          .then((res) => setAudits(res.data || []))
          .catch(() => setAudits([]))
          .finally(() => {
            setLoading(false);
            setIsRefreshing(false);
          });
      } else {
        getAuditByAuditor(user._id, { date: formattedDate })
          .then((res) => setAudits(res.data || []))
          .catch(() => setAudits([]))
          .finally(() => {
            setLoading(false);
            setIsRefreshing(false);
          });
      }
    } else {
      if (user.role === 'super-admin') {
        getAuditDataV2({ date: formattedDate })
          .then((res) => setAudits(res.data || []))
          .catch(() => setAudits([]))
          .finally(() => {
            setLoading(false);
            setIsRefreshing(false);
          });
      } else {
        getAuditByAuditorV2(user._id, { date: formattedDate })
          .then((res) => setAudits(res.data || []))
          .catch(() => setAudits([]))
          .finally(() => {
            setLoading(false);
            setIsRefreshing(false);
          });
      }
    }
  };

  useEffect(() => {
    fetchAudits();
  }, [selectedDate, showOldAudits, user]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchAudits();
  };

  // Fetch routes for auditor / admin route assignment
  useEffect(() => {
    if (user?._id) {
      if (user.role === 'super-admin' || user.role === 'admin') {
        getRoute()
          .then((res) => {
            setRoutes(res.data || []);
          })
          .catch((err) => {
            console.error('Error fetching routes:', err);
          });
      } else {
        getRoutesByAuditor(user._id)
          .then((res) => {
            setRoutes(res.data || []);
          })
          .catch((err) => {
            console.error('Error fetching routes:', err);
          });
      }
    }
  }, [user]);

  // Route assignment handler
  const handleAssignRoute = () => {
    if (!selectedRoute) {
      toast.error('Please select a route to schedule');
      return;
    }

    // Weekday index (0: Monday ... 6: Sunday)
    const day = selectedDate.day();
    const dayIndex = day === 0 ? 6 : day - 1;

    const scheduleCall = showOldAudits
      ? assignAuditorsAudit(selectedRoute)
      : scheduleRoute(selectedRoute, dayIndex);

    scheduleCall
      .then((res) => {
        toast.success(res.message || 'Route scheduled successfully');
        setSelectedRoute('');
        fetchAudits();
      })
      .catch((err) => {
        toast.error(err.response?.data?.message || 'Failed to schedule route');
      });
  };

  // Delete Audit modal handlers
  const handleDeleteClick = (audit) => {
    setAuditToDelete(audit);
    setConfirmDialogOpen(true);
  };

  const confirmDelete = () => {
    if (auditToDelete) {
      deleteAudit(auditToDelete._id)
        .then((res) => {
          toast.success(res.message || 'Audit deleted successfully');
          setAudits((prev) => prev.filter((a) => a._id !== auditToDelete._id));
          setAuditToDelete(null);
          setConfirmDialogOpen(false);
        })
        .catch((err) => {
          toast.error(err.response?.data?.message || 'Failed to delete audit');
          setConfirmDialogOpen(false);
        });
    }
  };

  // Computed Metrics for Selected Date (Matching Dashboard KPI structure)
  const metrics = useMemo(() => {
    const total = audits.length;
    let completed = 0;
    let pendingApproval = 0;
    let inProgress = 0;
    let pending = 0;
    let scoreSum = 0;
    let scoreCount = 0;
    let passCount = 0;
    let criticalCount = 0;
    let durationSum = 0;
    let durationCount = 0;
    const auditorIds = new Set();

    audits.forEach((a) => {
      const s = (a.status || '').toLowerCase();
      if (s === 'completed' || s === 'approved') {
        completed++;
      } else if (s === 'pending_approval') {
        pendingApproval++;
      } else if (s === 'in progress') {
        inProgress++;
      } else {
        pending++;
      }

      if (a.auditor?._id || a.auditor?.name) {
        auditorIds.add(a.auditor?._id || a.auditor?.name);
      }

      const rating = a.overallRating ?? a.rating;
      const pct = a.finalPercentage;
      if (rating !== null && rating !== undefined && (s === 'completed' || s === 'approved')) {
        scoreSum += Number(rating);
        scoreCount++;
        if (pct >= 80 || rating >= 4.0) {
          passCount++;
        }
        if (pct < 60 || rating < 3.0) {
          criticalCount++;
        }
      }

      // Duration
      if (a.inTime && a.outTime) {
        const diff = Math.round((new Date(a.outTime).getTime() - new Date(a.inTime).getTime()) / 60000);
        if (diff > 0 && diff < 600) {
          durationSum += diff;
          durationCount++;
        }
      }
    });

    const avgScore = scoreCount > 0 ? (scoreSum / scoreCount).toFixed(1) : 0;
    const avgPercentage = scoreCount > 0 ? Math.round((scoreSum / (scoreCount * 5)) * 100) : 0;
    const passRate = scoreCount > 0 ? Math.round((passCount / scoreCount) * 100) : 0;
    const criticalRate = scoreCount > 0 ? Math.round((criticalCount / scoreCount) * 100) : 0;
    const avgDuration = durationCount > 0 ? Math.round(durationSum / durationCount) : 0;

    return {
      total,
      completed,
      pendingApproval,
      inProgress,
      pending,
      avgScore,
      avgPercentage,
      passRate,
      criticalCount,
      criticalRate,
      avgDuration,
      activeAuditorsCount: auditorIds.size,
    };
  }, [audits]);

  // Filtered Audits
  const filteredAudits = useMemo(() => {
    return audits.filter((audit) => {
      const s = (audit.status || '').toLowerCase();

      // Status Filter
      if (statusFilter !== 'all') {
        if (statusFilter === 'completed' && s !== 'completed' && s !== 'approved') return false;
        if (statusFilter === 'pending_approval' && s !== 'pending_approval') return false;
        if (statusFilter === 'in progress' && s !== 'in progress') return false;
        if (statusFilter === 'pending' && s !== 'pending' && s !== 'scheduled' && s !== '') return false;
        if (statusFilter === 'critical') {
          const rating = audit.overallRating ?? audit.rating;
          const pct = audit.finalPercentage;
          if (pct >= 60 && rating >= 3.0) return false;
        }
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const shopName = audit.shop?.shopName?.toLowerCase() || '';
        const ownerName = audit.shop?.ownerName?.toLowerCase() || '';
        const district = audit.shop?.district?.toLowerCase() || '';
        const taluk = audit.shop?.taluk?.toLowerCase() || '';
        const address = audit.shop?.address?.toLowerCase() || '';
        const auditorName = audit.auditor?.name?.toLowerCase() || '';
        const phone = audit.shop?.phone || '';

        return (
          shopName.includes(q) ||
          ownerName.includes(q) ||
          district.includes(q) ||
          taluk.includes(q) ||
          address.includes(q) ||
          auditorName.includes(q) ||
          phone.includes(q)
        );
      }

      return true;
    });
  }, [audits, statusFilter, searchQuery]);

  // CSV Export Functionality (Dashboard style)
  const handleExportCSV = () => {
    const rows = [
      ['CHITRA COFFEE - FIELD AUDIT STREAM'],
      [`Date`, selectedDate.format('YYYY-MM-DD')],
      [`Total Audits`, filteredAudits.length],
      [''],
      [
        'S.NO',
        'SHOP NAME',
        'OWNER NAME',
        'DISTRICT',
        'TALUK',
        'PHONE',
        'AUDITOR',
        'STATUS',
        'SCORE',
        'GRADE',
        'PERCENTAGE',
        'IN TIME',
        'OUT TIME',
        'DURATION (MINS)',
      ],
      ...filteredAudits.map((a, idx) => {
        const duration = a.inTime && a.outTime ? calculateDuration(a.inTime, a.outTime) : null;
        return [
          idx + 1,
          `"${(a.shop?.shopName || '—').replace(/"/g, '""')}"`,
          `"${(a.shop?.ownerName || '—').replace(/"/g, '""')}"`,
          `"${(a.shop?.district || '—').replace(/"/g, '""')}"`,
          `"${(a.shop?.taluk || '—').replace(/"/g, '""')}"`,
          `"${(a.shop?.phone || '—').replace(/"/g, '""')}"`,
          `"${(a.auditor?.name || '—').replace(/"/g, '""')}"`,
          a.status || 'pending',
          a.overallRating ?? a.rating ?? '—',
          a.overallGrade || '—',
          a.finalPercentage !== undefined ? `${a.finalPercentage}%` : '—',
          a.inTime ? dayjs(a.inTime).format('HH:mm') : '—',
          a.outTime ? dayjs(a.outTime).format('HH:mm') : '—',
          duration ? duration.hours * 60 + duration.minutes : '—',
        ];
      }),
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `CCB_Audits_${selectedDate.format('YYYYMMDD')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen poppins-regular text-slate-700 text-xs pb-10 font-sans">
      <div className="max-w-7xl mx-auto space-y-4">

        {/* ── 1. Top Header & Global PM Controls (Dashboard Pattern) ── */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 bg-white p-3.5 rounded-lg border border-slate-200/80 shadow-xs">
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="h-2 w-2 rounded-full bg-red-600 animate-pulse"></span>
              <span className="text-[10px] font-medium uppercase tracking-wider text-red-600">
                AUDIT OPERATIONS & STREAM
              </span>
              <span className="px-1.5 py-0.2 rounded bg-slate-100 text-[9px] font-medium text-slate-500 border border-slate-200">
                {showOldAudits ? 'V1 Archive Mode' : 'V2 Quality System'}
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-semibold text-slate-800 tracking-tight mt-0.5">
              {showOldAudits ? 'Archived Audit Stream' : 'Field Audit Operations'}
            </h1>
            <p className="text-[11px] text-slate-400 mt-0.5 font-normal">
              Daily franchise audit stream, inspector check-ins, duration SLA, and quality evaluation reports.
            </p>
          </div>

          {/* Global Action Bar */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Route Filter / Assign Dropdown */}
            <div className="flex items-center bg-slate-100 rounded-md px-2.5 py-1.5 border border-slate-200 text-xs font-normal">
              <FaRoute className="w-3.5 h-3.5 text-slate-500 mr-1.5" />
              <select
                value={selectedRoute}
                onChange={(e) => setSelectedRoute(e.target.value)}
                className="bg-transparent text-slate-700 outline-none cursor-pointer pr-1 font-medium text-xs min-w-[110px]"
              >
                <option value="">Select Route</option>
                {routes &&
                  routes.map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.name}
                    </option>
                  ))}
              </select>
              {selectedRoute && (
                <button
                  onClick={handleAssignRoute}
                  className="ml-2 bg-red-600 hover:bg-red-700 text-white rounded px-2 py-0.5 text-[10px] font-medium transition-colors shadow-xs"
                >
                  {audits.length === 0 ? 'Schedule' : 'Re-assign'}
                </button>
              )}
            </div>

            {/* Quick Date Presets */}
            <div className="flex items-center bg-slate-100 p-0.5 rounded-md border border-slate-200 text-xs font-normal">
              {[
                { id: 'yesterday', label: 'Yesterday' },
                { id: 'today', label: 'Today' },
                { id: 'tomorrow', label: 'Tomorrow' },
              ].map((p) => {
                const isSelected =
                  p.id === 'today'
                    ? selectedDate.isSame(dayjs(), 'day')
                    : p.id === 'yesterday'
                    ? selectedDate.isSame(dayjs().subtract(1, 'day'), 'day')
                    : selectedDate.isSame(dayjs().add(1, 'day'), 'day');

                return (
                  <button
                    key={p.id}
                    onClick={() => handleQuickPreset(p.id)}
                    className={`px-2.5 py-1 rounded transition-all text-xs ${
                      isSelected
                        ? 'bg-red-600 text-white shadow-xs font-medium'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {/* Native Date Picker */}
            <div className="relative flex items-center bg-slate-100 hover:bg-slate-200 rounded-md px-2.5 py-1.5 border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer transition-colors shadow-xs">
              <CalendarIcon className="w-3.5 h-3.5 text-red-600 mr-1.5" />
              <span>{selectedDate.format('DD MMM YYYY')}</span>
              <input
                type="date"
                value={selectedDate.format('YYYY-MM-DD')}
                onChange={(e) => e.target.value && handleDateSelect(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                title="Pick exact date"
              />
            </div>

            {/* Switch V1 / V2 Version Button */}
            <button
              onClick={() => setShowOldAudits(!showOldAudits)}
              title={showOldAudits ? 'Switch to V2 Audits' : 'Switch to V1 Legacy Audits'}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-red-600 transition-colors shadow-xs text-xs font-medium"
            >
              <FaHistory className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">{showOldAudits ? 'Switch to V2' : 'Switch to V1'}</span>
            </button>

            {/* Export CSV Button */}
            <button
              onClick={handleExportCSV}
              title="Export Daily Audits to CSV"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-900 text-white text-xs font-medium transition-colors shadow-xs"
            >
              <ArrowDownTrayIcon className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>

            {/* Refresh Button */}
            <button
              onClick={handleRefresh}
              title="Refresh Data"
              className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-red-600 transition-colors bg-white shadow-xs"
            >
              <ArrowPathIcon className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-red-600' : ''}`} />
            </button>
          </div>
        </div>

        {/* ── 2. Interactive Week Calendar Strip (Compact & Crisp) ── */}
        <div className="bg-white p-2.5 rounded-lg border border-slate-200/80 shadow-xs flex items-center justify-between gap-1.5">
          <button
            onClick={handlePrevWeek}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            title="Previous Week"
          >
            <ChevronLeftIcon className="w-4 h-4" />
          </button>

          <div className="grid grid-cols-7 gap-1 sm:gap-2 flex-1">
            {weekDates.map((date, index) => {
              const isSelected = selectedDate.isSame(date, 'day');
              const isToday = dayjs().isSame(date, 'day');
              return (
                <button
                  key={index}
                  onClick={() => handleDateSelect(date)}
                  className={`flex flex-col items-center justify-center py-1.5 sm:py-2 px-1 rounded-md transition-all duration-150 relative ${
                    isSelected
                      ? 'bg-gradient-to-r from-red-600 to-red-700 text-white shadow-xs font-semibold'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span
                    className={`text-[9px] uppercase tracking-wider ${
                      isSelected ? 'text-red-100 font-medium' : 'text-slate-400 font-normal'
                    }`}
                  >
                    {daysOfWeek[date.day()]}
                  </span>
                  <span className="text-xs sm:text-sm font-semibold leading-tight mt-0.5">
                    {date.format('D')}
                  </span>
                  {isToday && (
                    <span
                      className={`absolute bottom-0.5 w-1 h-1 rounded-full ${
                        isSelected ? 'bg-white' : 'bg-red-600'
                      }`}
                      title="Today"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <button
            onClick={handleNextWeek}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            title="Next Week"
          >
            <ChevronRightIcon className="w-4 h-4" />
          </button>
        </div>

        {/* ── 3. AUDIT LIFECYCLE & PIPELINE VELOCITY (Exact Dashboard Ribbon Pattern) ── */}
        <div className="bg-white p-3.5 rounded-lg border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
            <div className="flex items-center gap-1.5">
              <ClipboardDocumentListIcon className="w-4 h-4 text-red-600" />
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-800">
                AUDIT LIFECYCLE & PIPELINE VELOCITY
              </span>
            </div>
            <span className="text-[11px] text-slate-400 font-normal">
              Total Tracked For Date: <strong className="text-slate-700 font-semibold">{metrics.total} Audits</strong>
            </span>
          </div>

          {/* Segmented Progress Velocity Bar */}
          <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden flex gap-0.5">
            {metrics.total > 0 ? (
              <>
                <div
                  style={{ width: `${(metrics.completed / metrics.total) * 100}%` }}
                  className="h-full bg-emerald-500 transition-all duration-300"
                  title={`Completed: ${metrics.completed}`}
                />
                <div
                  style={{ width: `${(metrics.pendingApproval / metrics.total) * 100}%` }}
                  className="h-full bg-purple-500 transition-all duration-300"
                  title={`Pending Approval: ${metrics.pendingApproval}`}
                />
                <div
                  style={{ width: `${(metrics.inProgress / metrics.total) * 100}%` }}
                  className="h-full bg-blue-500 transition-all duration-300"
                  title={`In Progress: ${metrics.inProgress}`}
                />
                <div
                  style={{ width: `${(metrics.pending / metrics.total) * 100}%` }}
                  className="h-full bg-amber-400 transition-all duration-300"
                  title={`Scheduled / Pending: ${metrics.pending}`}
                />
              </>
            ) : (
              <div className="w-full h-full bg-slate-200" />
            )}
          </div>

          {/* Pipeline Legend Clickable Filter Chips */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 pt-2 text-[11px]">
            {/* Completed */}
            <div
              onClick={() => setStatusFilter(statusFilter === 'completed' ? 'all' : 'completed')}
              className={`p-2 rounded-md border transition-all cursor-pointer flex flex-col justify-between ${
                statusFilter === 'completed'
                  ? 'border-emerald-500 bg-emerald-50/50'
                  : 'border-slate-100 hover:border-slate-200 bg-slate-50/50'
              }`}
            >
              <div className="flex items-center gap-1.5 font-medium text-emerald-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>Completed ({metrics.completed})</span>
              </div>
              <span className="text-[10px] text-slate-400 mt-0.5 font-normal">
                {metrics.total > 0 ? `${Math.round((metrics.completed / metrics.total) * 100)}% of cycle →` : '0% of cycle →'}
              </span>
            </div>

            {/* Pending Approval */}
            <div
              onClick={() => setStatusFilter(statusFilter === 'pending_approval' ? 'all' : 'pending_approval')}
              className={`p-2 rounded-md border transition-all cursor-pointer flex flex-col justify-between ${
                statusFilter === 'pending_approval'
                  ? 'border-purple-500 bg-purple-50/50'
                  : 'border-slate-100 hover:border-slate-200 bg-slate-50/50'
              }`}
            >
              <div className="flex items-center gap-1.5 font-medium text-purple-700">
                <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                <span>Pending Approval ({metrics.pendingApproval})</span>
              </div>
              <span className="text-[10px] text-slate-400 mt-0.5 font-normal">
                Requires Sign-off →
              </span>
            </div>

            {/* In Progress */}
            <div
              onClick={() => setStatusFilter(statusFilter === 'in progress' ? 'all' : 'in progress')}
              className={`p-2 rounded-md border transition-all cursor-pointer flex flex-col justify-between ${
                statusFilter === 'in progress'
                  ? 'border-blue-500 bg-blue-50/50'
                  : 'border-slate-100 hover:border-slate-200 bg-slate-50/50'
              }`}
            >
              <div className="flex items-center gap-1.5 font-medium text-blue-700">
                <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                <span>In Progress ({metrics.inProgress})</span>
              </div>
              <span className="text-[10px] text-slate-400 mt-0.5 font-normal">
                Field active →
              </span>
            </div>

            {/* Scheduled / Pending */}
            <div
              onClick={() => setStatusFilter(statusFilter === 'pending' ? 'all' : 'pending')}
              className={`p-2 rounded-md border transition-all cursor-pointer flex flex-col justify-between ${
                statusFilter === 'pending'
                  ? 'border-amber-500 bg-amber-50/50'
                  : 'border-slate-100 hover:border-slate-200 bg-slate-50/50'
              }`}
            >
              <div className="flex items-center gap-1.5 font-medium text-amber-700">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                <span>Scheduled / Pending ({metrics.pending})</span>
              </div>
              <span className="text-[10px] text-slate-400 mt-0.5 font-normal">
                Awaiting visit →
              </span>
            </div>
          </div>
        </div>

        {/* ── 4. KPI Metrics Cards Row (Matching Dashboard pattern exactly) ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* 1. Daily Audit Stream */}
          <div
            onClick={() => setStatusFilter('all')}
            className={`bg-white p-3 rounded-lg border transition-all cursor-pointer shadow-xs hover:shadow-md group relative overflow-hidden ${
              statusFilter === 'all' ? 'border-red-500 ring-1 ring-red-400' : 'border-slate-200 hover:border-red-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                Daily Audit Stream
              </span>
              <span className="p-1.5 rounded-md bg-red-50 text-red-600 group-hover:bg-red-600 group-hover:text-white transition-colors">
                <ClipboardDocumentCheckIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <div className="flex items-baseline gap-1">
                <h3 className="text-xl sm:text-2xl font-semibold text-slate-800">{metrics.total}</h3>
                <span className="text-[10px] text-slate-400 font-normal">Outlets Today</span>
              </div>
              <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
                <div
                  style={{ width: metrics.total > 0 ? `${(metrics.completed / metrics.total) * 100}%` : '0%' }}
                  className="h-full bg-red-600"
                />
              </div>
              <p className="text-[10px] text-slate-400 mt-1 flex items-center justify-between font-normal">
                <span>Completed: <strong className="text-slate-600 font-medium">{metrics.completed}</strong></span>
                <span className="text-red-600 font-medium group-hover:underline">View All &rarr;</span>
              </p>
            </div>
          </div>

          {/* 2. Quality Index */}
          <div
            onClick={() => setStatusFilter('completed')}
            className={`bg-white p-3 rounded-lg border transition-all cursor-pointer shadow-xs hover:shadow-md group relative overflow-hidden ${
              statusFilter === 'completed' ? 'border-amber-500 ring-1 ring-amber-400' : 'border-slate-200 hover:border-amber-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                Quality Index
              </span>
              <span className="p-1.5 rounded-md bg-amber-50 text-amber-600 group-hover:bg-amber-500 group-hover:text-white transition-colors">
                <FaStar className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <div className="flex items-baseline gap-1">
                <h3 className="text-xl sm:text-2xl font-semibold text-slate-800">{metrics.avgScore}</h3>
                <span className="text-xs text-slate-400 font-normal">/ 5</span>
                <span className="ml-1 text-[10px] font-medium text-amber-700 bg-amber-50 px-1 py-0.2 rounded border border-amber-200">
                  {metrics.avgPercentage}%
                </span>
              </div>
              <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
                <div
                  style={{ width: `${metrics.passRate}%` }}
                  className={`h-full ${metrics.passRate >= 80 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                />
              </div>
              <p className="text-[10px] text-slate-400 mt-1 flex items-center justify-between font-normal">
                <span>Pass Rate: <strong className="text-emerald-600 font-medium">{metrics.passRate}%</strong></span>
                <span className="text-amber-700 font-medium group-hover:underline">View Reports &rarr;</span>
              </p>
            </div>
          </div>

          {/* 3. Critical Risk (C/D) - Exact Screenshot Layout */}
          <div
            onClick={() => setStatusFilter(statusFilter === 'critical' ? 'all' : 'critical')}
            className={`bg-white p-3 rounded-lg border transition-all cursor-pointer shadow-xs hover:shadow-md group relative overflow-hidden ${
              statusFilter === 'critical' ? 'border-rose-500 ring-1 ring-rose-400' : 'border-slate-200 hover:border-rose-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                CRITICAL RISK (C/D)
              </span>
              <span className="p-1.5 rounded-md bg-rose-50 text-rose-600 group-hover:bg-rose-600 group-hover:text-white transition-colors">
                <FaExclamationTriangle className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <div className="flex items-baseline gap-1">
                <h3 className="text-xl sm:text-2xl font-semibold text-rose-600">{metrics.criticalCount}</h3>
                <span className="text-xs text-rose-500 font-normal">({metrics.criticalRate}% fail)</span>
              </div>
              <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
                <div
                  style={{ width: `${Math.min(metrics.criticalRate, 100)}%` }}
                  className="h-full bg-rose-500"
                />
              </div>
              <p className="text-[10px] text-slate-400 mt-1 flex items-center justify-between font-normal">
                <span>{metrics.criticalCount} outlets scoring &lt; 60%</span>
                <span className="text-rose-600 font-medium group-hover:underline">View List &rarr;</span>
              </p>
            </div>
          </div>

          {/* 4. Inspection Duration & Field SLA */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                Avg Audit Duration
              </span>
              <span className="p-1.5 rounded-md bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <ClockIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <div className="flex items-baseline gap-1">
                <h3 className="text-xl sm:text-2xl font-semibold text-slate-800">{metrics.avgDuration}</h3>
                <span className="text-xs text-slate-400 font-normal">mins / outlet</span>
              </div>
              <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
                <div
                  style={{ width: `${Math.min((metrics.avgDuration / 45) * 100, 100)}%` }}
                  className={`h-full ${metrics.avgDuration <= 45 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                />
              </div>
              <p className="text-[10px] text-slate-400 mt-1 flex items-center justify-between font-normal">
                <span>Target SLA: <strong className="text-slate-600 font-medium">&le; 45 mins</strong></span>
                <span className="text-blue-600 font-medium">
                  {metrics.activeAuditorsCount} Auditors Active
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* ── 5. Search Box & Status Navigation Tabs (Dashboard Pattern) ── */}
        <div className="bg-white p-3 rounded-lg border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by outlet name, owner, district, taluk, auditor, or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-red-500 focus:bg-white transition-all font-medium"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
              >
                <XMarkIcon className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Status Navigation Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0 custom-scrollbar">
            {[
              { id: 'all', label: `All (${metrics.total})` },
              { id: 'completed', label: `Completed (${metrics.completed})` },
              { id: 'pending_approval', label: `Pending Approval (${metrics.pendingApproval})` },
              { id: 'in progress', label: `In Progress (${metrics.inProgress})` },
              { id: 'pending', label: `Scheduled (${metrics.pending})` },
              { id: 'critical', label: `Critical (${metrics.criticalCount})`, badgeColor: 'text-rose-600' },
            ].map((tab) => {
              const isActive = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-md font-medium text-xs whitespace-nowrap transition-all duration-150 border ${
                    isActive
                      ? 'bg-gradient-to-r from-red-600 to-red-700 text-white shadow-xs border-red-600'
                      : 'bg-white text-slate-600 hover:text-slate-900 border-slate-200 hover:bg-slate-50 shadow-xs'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── 6. Audits Content: Table & Mobile Cards ── */}
        {loading ? (
          <div className="bg-white rounded-lg p-12 border border-slate-200/80 shadow-xs flex items-center justify-center min-h-[300px]">
            <Loader />
          </div>
        ) : filteredAudits.length === 0 ? (
          /* Empty State */
          <div className="bg-white rounded-lg p-10 border border-slate-200/80 shadow-xs text-center">
            <div className="w-14 h-14 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-3 border border-red-100">
              <BuildingStorefrontIcon className="w-7 h-7" />
            </div>
            <h3 className="text-sm font-semibold text-slate-800">
              No audits found for this date or filter
            </h3>
            <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto font-normal">
              {searchQuery || statusFilter !== 'all'
                ? 'No audits match your active search terms or status selection.'
                : `No audits are scheduled for ${selectedDate.format('MMMM D, YYYY')}. You can select a route above to schedule audits.`}
            </p>
            <div className="mt-4 flex items-center justify-center gap-2">
              {(searchQuery || statusFilter !== 'all') && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('all');
                  }}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-md transition-colors"
                >
                  Clear Filters
                </button>
              )}
              {!selectedDate.isSame(dayjs(), 'day') && (
                <button
                  onClick={handleJumpToToday}
                  className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-medium rounded-md shadow-xs transition-colors"
                >
                  Jump to Today
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* ── Desktop & Tablet Table (Dashboard Design System) ── */}
            <div className="hidden lg:block bg-white rounded-lg border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200/80">
                  <thead className="bg-slate-50/80 text-slate-500 font-semibold text-[11px] uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 text-left w-10">#</th>
                      <th className="px-4 py-3 text-left">Outlet / Store</th>
                      {user?.role === 'super-admin' && (
                        <th className="px-4 py-3 text-left">Assigned Auditor</th>
                      )}
                      <th className="px-4 py-3 text-left">Audit Status</th>
                      <th className="px-4 py-3 text-left">Score & Grade</th>
                      <th className="px-4 py-3 text-left">Timing & Duration</th>
                      <th className="px-4 py-3 text-left">Contact</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {filteredAudits.map((audit, index) => {
                      const isCompleted =
                        audit.status?.toLowerCase() === 'completed' ||
                        audit.status?.toLowerCase() === 'approved';
                      const isPendingApproval = audit.status?.toLowerCase() === 'pending_approval';
                      const isInProgress = audit.status?.toLowerCase() === 'in progress';
                      const duration = calculateDuration(audit.inTime, audit.outTime);
                      const rating = audit.overallRating ?? audit.rating;

                      return (
                        <tr
                          key={audit._id || index}
                          className="hover:bg-slate-50/70 transition-colors duration-150"
                        >
                          {/* S.No */}
                          <td className="px-4 py-3 text-[11px] font-normal text-slate-400">
                            {index + 1}
                          </td>

                          {/* Outlet / Store */}
                          <td className="px-4 py-3">
                            <div className="flex items-start gap-2.5">
                              <div className="w-8 h-8 rounded-md bg-red-50 text-red-600 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 border border-red-100">
                                {audit.shop?.shopName?.charAt(0) || 'S'}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-slate-800 truncate" title={audit.shop?.shopName}>
                                  {audit.shop?.shopName || 'Unnamed Outlet'}
                                </div>
                                <div className="text-[11px] text-slate-400 font-normal flex items-center gap-1.5 mt-0.5">
                                  <span>{audit.shop?.ownerName || 'Owner N/A'}</span>
                                  {audit.shop?.district && (
                                    <span className="px-1.5 py-0.2 rounded bg-slate-100 text-[9px] font-medium text-slate-600 border border-slate-200">
                                      {audit.shop.district}
                                      {audit.shop.taluk ? `, ${audit.shop.taluk}` : ''}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-1 max-w-xs">
                                  <MapPinIcon className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span className="truncate" title={audit.shop?.address}>
                                    {audit.shop?.address || 'Address not available'}
                                  </span>
                                  {audit.location && (
                                    <a
                                      href={audit.location}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-red-600 hover:underline font-medium inline-flex items-center gap-0.5 shrink-0 ml-1"
                                      title="Open location on Google Maps"
                                    >
                                      Map <FaExternalLinkAlt size={8} />
                                    </a>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Auditor (Super Admin View) */}
                          {user?.role === 'super-admin' && (
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-semibold text-xs border border-slate-200 shrink-0">
                                  {audit.auditor?.name ? audit.auditor.name.charAt(0) : 'A'}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-slate-800 truncate">
                                    {audit.auditor?.name || 'Unassigned'}
                                  </div>
                                  <div className="text-[10px] text-slate-400 truncate">
                                    {audit.auditor?.phone || audit.auditor?.email || 'No contact'}
                                  </div>
                                </div>
                              </div>
                            </td>
                          )}

                          {/* Audit Status */}
                          <td className="px-4 py-3">
                            {isCompleted ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircleIcon className="w-3 h-3 text-emerald-600" />
                                <span>{audit.status?.toLowerCase() === 'approved' ? 'Approved' : 'Completed'}</span>
                              </span>
                            ) : isPendingApproval ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-purple-50 text-purple-700 border border-purple-200">
                                <ClockIcon className="w-3 h-3 text-purple-600" />
                                <span>Pending Sign-off</span>
                              </span>
                            ) : isInProgress ? (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 text-blue-700 border border-blue-200">
                                <span className="relative flex h-2 w-2">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                                </span>
                                <span>In Progress</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                                <ClockIcon className="w-3 h-3 text-amber-600" />
                                <span>Scheduled</span>
                              </span>
                            )}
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
                                        audit.overallGrade === 'A+' || audit.overallGrade === 'A'
                                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                          : audit.overallGrade === 'B'
                                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                                          : 'bg-rose-50 text-rose-800 border-rose-200'
                                      }`}
                                    >
                                      Grade {audit.overallGrade}
                                    </span>
                                  )}
                                </div>
                                {audit.finalPercentage !== undefined && (
                                  <div className="text-[10px] text-slate-400 font-normal">
                                    {Math.round(audit.finalPercentage)}% compliance
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-400 font-normal italic">Pending evaluation</span>
                            )}
                          </td>

                          {/* Timing & Duration */}
                          <td className="px-4 py-3">
                            {audit.inTime ? (
                              <div className="space-y-0.5 text-[11px] text-slate-600 font-normal">
                                <div className="flex items-center gap-1">
                                  <span className="text-slate-400 text-[10px]">In:</span>
                                  <span className="font-medium text-slate-700">{formatTime(audit.inTime)}</span>
                                </div>
                                {audit.outTime ? (
                                  <>
                                    <div className="flex items-center gap-1">
                                      <span className="text-slate-400 text-[10px]">Out:</span>
                                      <span className="font-medium text-slate-700">{formatTime(audit.outTime)}</span>
                                    </div>
                                    {duration && (
                                      <div className="mt-1">
                                        <span
                                          className={`inline-block px-1.5 py-0.2 rounded text-[9px] font-medium border ${
                                            duration.hours * 60 + duration.minutes <= 45
                                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                              : 'bg-amber-50 text-amber-700 border-amber-200'
                                          }`}
                                        >
                                          ⏱️ {formatDuration(duration)}
                                        </span>
                                      </div>
                                    )}
                                  </>
                                ) : (
                                  <span className="inline-block px-1.5 py-0.2 bg-blue-50 text-blue-700 rounded text-[9px] font-medium border border-blue-200">
                                    Field Active
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-400 font-normal italic">Not checked in</span>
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
                                <span className="text-slate-400 font-normal">N/A</span>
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

                          {/* Action Buttons */}
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {!isCompleted && user?.role !== 'super-admin' ? (
                                <Link
                                  to={
                                    showOldAudits
                                      ? `/add-audit/${audit._id}`
                                      : `/perform-audit/${audit._id}`
                                  }
                                >
                                  <button className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded-md text-xs font-medium shadow-xs transition-colors">
                                    <span>Perform</span>
                                    <ArrowRightIcon className="w-3 h-3" />
                                  </button>
                                </Link>
                              ) : (
                                <Link
                                  to={
                                    showOldAudits
                                      ? `/report/${audit?._id}`
                                      : `/report-v2/${audit?._id}`
                                  }
                                >
                                  <button className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 rounded-md text-xs font-medium transition-colors border border-slate-200 shadow-xs">
                                    <EyeIcon className="w-3.5 h-3.5 text-slate-500" />
                                    <span>Report</span>
                                  </button>
                                </Link>
                              )}

                              {user?.role === 'super-admin' && (
                                <button
                                  onClick={() => handleDeleteClick(audit)}
                                  className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                                  title="Delete Audit"
                                >
                                  <TrashIcon className="w-3.5 h-3.5" />
                                </button>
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

            {/* ── Mobile / Tablet Card View (Matching Dashboard design) ── */}
            <div className="lg:hidden space-y-2.5">
              {filteredAudits.map((audit, index) => {
                const isCompleted =
                  audit.status?.toLowerCase() === 'completed' ||
                  audit.status?.toLowerCase() === 'approved';
                const isPendingApproval = audit.status?.toLowerCase() === 'pending_approval';
                const isInProgress = audit.status?.toLowerCase() === 'in progress';
                const duration = calculateDuration(audit.inTime, audit.outTime);
                const rating = audit.overallRating ?? audit.rating;

                return (
                  <div
                    key={audit._id || index}
                    className="bg-white rounded-lg p-3.5 border border-slate-200/80 shadow-xs space-y-2.5"
                  >
                    {/* Top Row: Store Title + Status Badge */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        <div className="w-8 h-8 rounded-md bg-red-50 text-red-600 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 border border-red-100">
                          {audit.shop?.shopName?.charAt(0) || 'S'}
                        </div>
                        <div>
                          <h4 className="text-xs font-semibold text-slate-800 leading-snug">
                            {audit.shop?.shopName || 'Unnamed Outlet'}
                          </h4>
                          <div className="text-[11px] text-slate-400 font-normal mt-0.5 flex items-center gap-1.5 flex-wrap">
                            <span>{audit.shop?.ownerName || 'Owner N/A'}</span>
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
                            <span>{audit.status?.toLowerCase() === 'approved' ? 'Approved' : 'Completed'}</span>
                          </span>
                        ) : isPendingApproval ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-purple-50 text-purple-700 border border-purple-200">
                            <ClockIcon className="w-3 h-3 text-purple-600" />
                            <span>Sign-off</span>
                          </span>
                        ) : isInProgress ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 text-blue-700 border border-blue-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                            <span>In Progress</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                            <ClockIcon className="w-3 h-3 text-amber-600" />
                            <span>Scheduled</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Middle Details Box */}
                    <div className="bg-slate-50 rounded-md p-2.5 text-xs space-y-1.5 border border-slate-100">
                      <div className="flex items-start gap-1.5 text-slate-600 text-[11px]">
                        <MapPinIcon className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <p className="line-clamp-2">{audit.shop?.address || 'Address not provided'}</p>
                          {audit.location && (
                            <a
                              href={audit.location}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-red-600 font-medium text-[10px] inline-flex items-center gap-1 mt-0.5 hover:underline"
                            >
                              Open in Maps <FaExternalLinkAlt size={8} />
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="pt-1.5 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-600">
                        <div className="flex items-center gap-1">
                          <PhoneIcon className="w-3 h-3 text-slate-400" />
                          <span>{audit.shop?.phone || 'No phone'}</span>
                        </div>
                        {audit.inTime && (
                          <div className="text-[10px] text-slate-500 font-medium">
                            ⏱️ {formatTime(audit.inTime)}
                            {duration ? ` (${formatDuration(duration)})` : ''}
                          </div>
                        )}
                      </div>

                      {user?.role === 'super-admin' && audit.auditor && (
                        <div className="pt-1.5 border-t border-slate-200/60 flex items-center justify-between text-[10px] text-slate-500">
                          <span className="font-medium text-slate-400">Auditor:</span>
                          <span className="font-semibold text-slate-700">
                            {audit.auditor.name} ({audit.auditor.phone || 'No contact'})
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Bottom Row: Score & Action Buttons */}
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
                                  audit.overallGrade === 'A+' || audit.overallGrade === 'A'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : audit.overallGrade === 'B'
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : 'bg-rose-50 text-rose-800 border-rose-200'
                                }`}
                              >
                                Grade {audit.overallGrade}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {!isCompleted && user?.role !== 'super-admin' ? (
                          <Link
                            to={
                              showOldAudits
                                ? `/add-audit/${audit._id}`
                                : `/perform-audit/${audit._id}`
                            }
                          >
                            <button className="inline-flex items-center gap-1 px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded-md text-xs font-medium shadow-xs transition-colors">
                              <span>Perform</span>
                              <ArrowRightIcon className="w-3 h-3" />
                            </button>
                          </Link>
                        ) : (
                          <Link
                            to={
                              showOldAudits
                                ? `/report/${audit?._id}`
                                : `/report-v2/${audit?._id}`
                            }
                          >
                            <button className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 rounded-md text-xs font-medium transition-colors border border-slate-200 shadow-xs">
                              <EyeIcon className="w-3.5 h-3.5 text-slate-500" />
                              <span>View Report</span>
                            </button>
                          </Link>
                        )}

                        {user?.role === 'super-admin' && (
                          <button
                            onClick={() => handleDeleteClick(audit)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                            title="Delete Audit"
                          >
                            <TrashIcon className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

      </div>

      {/* ── Confirmation Modal Dialog ── */}
      {isConfirmDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white p-5 rounded-lg shadow-xl max-w-sm w-full border border-slate-200">
            <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-3 border border-red-100">
              <TrashIcon className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-center text-slate-900 mb-1">
              Delete Audit Record
            </h3>
            <p className="text-[11px] text-slate-500 text-center mb-5 leading-relaxed font-normal">
              Are you sure you want to permanently delete the audit record for{' '}
              <strong className="text-slate-800">{auditToDelete?.shop?.shopName}</strong>? This action cannot be undone.
            </p>
            <div className="flex gap-2">
              <button
                className="flex-1 py-1.5 px-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-md text-xs font-medium transition-colors"
                onClick={() => {
                  setConfirmDialogOpen(false);
                  setAuditToDelete(null);
                }}
              >
                Cancel
              </button>
              <button
                className="flex-1 py-1.5 px-3 bg-red-600 hover:bg-red-700 text-white rounded-md text-xs font-medium shadow-xs transition-colors"
                onClick={confirmDelete}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Table;
