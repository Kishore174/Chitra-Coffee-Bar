import React, { useEffect, useState, useRef, useMemo } from 'react';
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
  PlusIcon,
  TrashIcon,
  MapPinIcon,
  CheckIcon,
  ArrowRightIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import {
  FaStar,
  FaExclamationTriangle,
  FaRoute,
  FaStoreSlash,
  FaCheck,
  FaTimes,
  FaUserTie,
  FaCalendarAlt,
} from 'react-icons/fa';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';
import Loader from '../Loader';
import { getAllShops } from '../../API/shop';
import { assignManualAuditsV2, deleteAuditV2, approveAuditV2 } from '../../API/auditV2';
import { getAllAuditors } from '../../API/auditor';
import { getRoute } from '../../API/createRoute';
import { getExpiryAlerts } from '../../API/dashboard';

const EXPIRY_DAYS = 30;

const ScheduleAudit = () => {
  const [shops, setShops] = useState([]);
  const [auditors, setAuditors] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filter & Search States
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'overdue' | 'expired_products' | 'low_rating' | 'no_audit'

  // Auditor & Date Selection (for Dispatch)
  const [selectedAuditorId, setSelectedAuditorId] = useState('');
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);

  // Mobile View Tab: 'outlets' | 'dispatch' | 'scheduled'
  const [mobileTab, setMobileTab] = useState('outlets');

  // Selected Shops Queue (Batch Selection without drag-and-drop)
  const [selectedShopIds, setSelectedShopIds] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modals
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, auditId: null, shopName: '' });
  const [expiredProductsModal, setExpiredProductsModal] = useState({ isOpen: false, shopName: '', products: [] });

  const baseDataRef = useRef({ shops: [], auditors: [], routes: [], expiry: [] });
  const fetchedRef = useRef(false);

  // 7 dates starting today
  const weekDates = useMemo(() => {
    const dates = [];
    const curr = dayjs();
    for (let i = 0; i < 7; i++) {
      dates.push(curr.add(i, 'day'));
    }
    return dates;
  }, []);

  const dayShortLabels = useMemo(() => {
    return weekDates.map((d, index) => {
      const isToday = index === 0;
      return {
        date: d,
        label: isToday ? 'Today' : d.format('ddd (D MMM)'),
        shortDay: d.format('ddd'),
        dayNum: d.format('D'),
      };
    });
  }, [weekDates]);

  useEffect(() => {
    if (!fetchedRef.current) {
      fetchedRef.current = true;
      fetchData();
    }
  }, []);

  const fetchData = async (refreshOnly = false) => {
    if (!refreshOnly) setLoading(true);
    else setIsRefreshing(true);

    try {
      let shopsData, auditorsData, routesData, expiredProductAlerts;

      if (!refreshOnly) {
        const [shopsRes, auditorsRes, routesRes, expiryRes] = await Promise.all([
          getAllShops({ withLatestAudit: true }),
          getAllAuditors({ withFutureAudits: true }),
          getRoute(),
          getExpiryAlerts(),
        ]);
        shopsData = shopsRes?.data || [];
        auditorsData = (auditorsRes?.data || []).filter((a) => a.role === 'auditor');
        routesData = routesRes?.data || [];
        expiredProductAlerts = expiryRes?.data?.expiredProductAlerts || [];

        baseDataRef.current = {
          shops: shopsData,
          auditors: auditorsData,
          routes: routesData,
          expiry: expiredProductAlerts,
        };
      } else {
        const [shopsRes, auditorsRes] = await Promise.all([
          getAllShops({ withLatestAudit: true }),
          getAllAuditors({ withFutureAudits: true }),
        ]);
        shopsData = shopsRes?.data || [];
        auditorsData = (auditorsRes?.data || []).filter((a) => a.role === 'auditor');
        routesData = baseDataRef.current.routes;
        expiredProductAlerts = baseDataRef.current.expiry;
      }

      const expiredProductShops = expiredProductAlerts.map((s) => s._id);

      const enhancedAuditors = auditorsData.map((auditor) => {
        return { ...auditor, allAudits: auditor.allAudits || [] };
      });

      setAuditors(enhancedAuditors);
      if (!selectedAuditorId && enhancedAuditors.length > 0) {
        setSelectedAuditorId(enhancedAuditors[0]._id);
      }
      setRoutes(routesData);

      const processedShops = shopsData.map((shop) => {
        const latestAudit = shop.latestAudit || null;

        let rating = null;
        let auditDate = null;
        let expiryDate = null;
        let ageingDays = null;
        let isExpired = false;
        let badgeType = 'none';
        let badgeText = 'No Audit';

        if (latestAudit) {
          rating = latestAudit.overallRating || latestAudit.rating || 0;
          auditDate = dayjs(latestAudit.auditDate);
          expiryDate = auditDate.add(EXPIRY_DAYS, 'day');

          const now = dayjs();
          ageingDays = now.diff(auditDate, 'day');
          const daysToExpiry = expiryDate.diff(now, 'day');

          if (daysToExpiry < 0) {
            isExpired = true;
            badgeType = 'expired';
            badgeText = `Expired (${Math.abs(daysToExpiry)}d ago)`;
          } else if (daysToExpiry <= 7) {
            badgeType = 'warning';
            badgeText = `Expiring (${daysToExpiry}d)`;
          } else {
            badgeType = 'good';
            badgeText = `Valid (${daysToExpiry}d left)`;
          }
        } else {
          isExpired = true;
          badgeType = 'expired';
          badgeText = 'No Prior Audit';
        }

        const hasExpiredProducts = expiredProductShops.includes(shop._id);
        const expiredProductsList = hasExpiredProducts
          ? expiredProductAlerts.find((s) => s._id === shop._id)?.expiredProducts || []
          : [];

        return {
          ...shop,
          latestAudit,
          rating,
          auditDate: auditDate ? auditDate.toDate() : null,
          expiryDate: expiryDate ? expiryDate.toDate() : null,
          ageingDays,
          isExpired,
          badgeType,
          badgeText,
          hasExpiredProducts,
          expiredProductsList,
        };
      });

      processedShops.sort((a, b) => {
        if (!a.latestAudit && b.latestAudit) return -1;
        if (a.latestAudit && !b.latestAudit) return 1;
        if (a.isExpired && !b.isExpired) return -1;
        if (!a.isExpired && b.isExpired) return 1;

        const ratingA = a.rating || 0;
        const ratingB = b.rating || 0;
        if (ratingA !== ratingB) return ratingA - ratingB;

        const expA = a.expiryDate ? a.expiryDate.getTime() : 0;
        const expB = b.expiryDate ? b.expiryDate.getTime() : 0;
        return expA - expB;
      });

      setShops(processedShops);
    } catch (err) {
      toast.error('Failed to load data: ' + err.message);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  // Selected route and route shops
  const selectedRoute = useMemo(() => {
    return routes.find((r) => r._id === selectedRouteId);
  }, [routes, selectedRouteId]);

  const shopsInSelectedRoute = useMemo(() => {
    return selectedRoute ? (selectedRoute.shops || []).map((s) => s._id || s) : null;
  }, [selectedRoute]);

  // Currently selected auditor
  const activeAuditor = useMemo(() => {
    return auditors.find((a) => a._id === selectedAuditorId) || null;
  }, [auditors, selectedAuditorId]);

  // Audits already scheduled for the active auditor on the selected day
  const existingAuditsForDay = useMemo(() => {
    if (!activeAuditor || !weekDates[selectedDayIndex]) return [];
    const targetDate = weekDates[selectedDayIndex];
    const startOfDay = targetDate.startOf('day');
    const endOfDay = targetDate.endOf('day');

    return (activeAuditor.allAudits || []).filter((a) => {
      const aDate = dayjs(a.auditDate);
      return aDate.isAfter(startOfDay) && aDate.isBefore(endOfDay);
    });
  }, [activeAuditor, weekDates, selectedDayIndex]);

  // Set of shop IDs already scheduled for the chosen day across any auditor
  const alreadyScheduledShopIds = useMemo(() => {
    const scheduled = new Set();
    const targetDate = weekDates[selectedDayIndex];
    if (!targetDate) return scheduled;

    const startOfDay = targetDate.startOf('day');
    const endOfDay = targetDate.endOf('day');

    auditors.forEach((auditor) => {
      (auditor.allAudits || []).forEach((a) => {
        const aDate = dayjs(a.auditDate);
        if (aDate.isAfter(startOfDay) && aDate.isBefore(endOfDay)) {
          if (a.shop?._id) scheduled.add(a.shop._id.toString());
          else if (a.shop) scheduled.add(a.shop.toString());
        }
      });
    });

    return scheduled;
  }, [auditors, weekDates, selectedDayIndex]);

  // Filtered Shops List for Selection
  const filteredShops = useMemo(() => {
    return shops.filter((s) => {
      // 1. Route filter
      if (shopsInSelectedRoute && !shopsInSelectedRoute.includes(s._id)) return false;

      // 2. Active filter pills
      if (activeFilter === 'no_audit' && s.latestAudit) return false;
      if (activeFilter === 'expired_products' && !s.hasExpiredProducts) return false;
      if (activeFilter === 'low_rating' && (s.rating === null || s.rating >= 3)) return false;
      if (activeFilter === 'overdue' && !(s.badgeType === 'expired' || s.badgeType === 'warning')) return false;

      // 3. Search query
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const shopName = s.shopName?.toLowerCase() || '';
        const ownerName = s.ownerName?.toLowerCase() || '';
        const district = s.district?.toLowerCase() || '';
        const taluk = s.taluk?.toLowerCase() || '';
        const address = s.address?.toLowerCase() || '';
        const phone = s.phone || '';

        return (
          shopName.includes(q) ||
          ownerName.includes(q) ||
          district.includes(q) ||
          taluk.includes(q) ||
          address.includes(q) ||
          phone.includes(q)
        );
      }

      return true;
    });
  }, [shops, shopsInSelectedRoute, activeFilter, searchTerm]);

  // Overall Operational Metrics
  const summaryMetrics = useMemo(() => {
    const totalOutlets = shops.length;
    let overdueCount = 0;
    let expiredProductsCount = 0;
    let lowRatingCount = 0;
    let noAuditCount = 0;

    shops.forEach((s) => {
      if (!s.latestAudit) noAuditCount++;
      if (s.badgeType === 'expired' || s.badgeType === 'warning') overdueCount++;
      if (s.hasExpiredProducts) expiredProductsCount++;
      if (s.rating !== null && s.rating < 3) lowRatingCount++;
    });

    return {
      totalOutlets,
      overdueCount,
      expiredProductsCount,
      lowRatingCount,
      noAuditCount,
      auditorCount: auditors.length,
    };
  }, [shops, auditors]);

  // Selection Handlers (Batch operations, No Drag & Drop!)
  const handleToggleShop = (shopId) => {
    setSelectedShopIds((prev) => {
      if (prev.includes(shopId)) {
        return prev.filter((id) => id !== shopId);
      } else {
        return [...prev, shopId];
      }
    });
  };

  const handleSelectAllFiltered = () => {
    const unselectedFilteredIds = filteredShops
      .filter((s) => !alreadyScheduledShopIds.has(s._id.toString()))
      .map((s) => s._id);

    // Merge without duplicates
    setSelectedShopIds((prev) => Array.from(new Set([...prev, ...unselectedFilteredIds])));
  };

  const handleClearSelection = () => {
    setSelectedShopIds([]);
  };

  // Submit Schedule Batch
  const handleConfirmSchedule = async () => {
    if (!selectedAuditorId) {
      toast.error('Please select an auditor first');
      return;
    }
    if (selectedShopIds.length === 0) {
      toast.error('Please select at least one shop to schedule');
      return;
    }

    setIsSubmitting(true);
    try {
      const auditDate = weekDates[selectedDayIndex].toDate();
      await assignManualAuditsV2({
        auditorId: selectedAuditorId,
        shopIds: selectedShopIds,
        auditDate,
      });

      const auditorName = activeAuditor?.name || 'Auditor';
      const dayLabel = dayShortLabels[selectedDayIndex].label;
      toast.success(`Successfully dispatched ${selectedShopIds.length} audit(s) to ${auditorName} on ${dayLabel}`);

      setSelectedShopIds([]);
      fetchData(true);
    } catch (err) {
      toast.error('Failed to schedule audits: ' + (err.response?.data?.message || err.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Approve single audit
  const handleApproveAudit = async (auditId) => {
    try {
      await approveAuditV2(auditId);
      toast.success('Audit approved successfully');
      fetchData(true);
    } catch (err) {
      toast.error('Failed to approve audit: ' + (err.response?.data?.message || err.message));
    }
  };

  // Remove audit modal
  const handleRemoveAudit = (auditId, shopName) => {
    setDeleteModal({ isOpen: true, auditId, shopName });
  };

  const confirmRemoveAudit = async () => {
    const { auditId, shopName } = deleteModal;
    try {
      await deleteAuditV2(auditId);
      toast.success(`Removed scheduled audit for ${shopName}`);
      fetchData(true);
    } catch (err) {
      toast.error('Failed to remove audit: ' + (err.response?.data?.message || err.message));
    } finally {
      setDeleteModal({ isOpen: false, auditId: null, shopName: '' });
    }
  };

  const handleViewExpiredProducts = (shop) => {
    setExpiredProductsModal({
      isOpen: true,
      shopName: shop.shopName,
      products: shop.expiredProductsList || [],
    });
  };

  return (
    <div className="min-h-screen poppins-regular text-slate-700 text-xs pb-24 font-sans">
      <div className="max-w-7xl mx-auto space-y-3 sm:space-y-4">

        {/* ── 1. Top Header & Dispatch Controls (Dashboard Design Pattern) ── */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 bg-white p-3.5 rounded-lg border border-slate-200/80 shadow-xs">
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="h-2 w-2 rounded-full bg-red-600 animate-pulse"></span>
              <span className="text-[10px] font-medium uppercase tracking-wider text-red-600">
                AUDIT DISPATCH & FIELD SCHEDULER
              </span>
              <span className="px-1.5 py-0.2 rounded bg-slate-100 text-[9px] font-medium text-slate-500 border border-slate-200">
                V2 Quality System
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-semibold text-slate-800 tracking-tight mt-0.5">
              Franchise Audit Scheduler
            </h1>
            <p className="text-[11px] text-slate-400 mt-0.5 font-normal">
              Direct batch dispatch, route filtering, compliance risk allocation, and auditor workload balancing.
            </p>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Quick Refresh */}
            <button
              onClick={() => fetchData(true)}
              title="Refresh Data"
              className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-red-600 transition-colors bg-white shadow-xs"
            >
              <ArrowPathIcon className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-red-600' : ''}`} />
            </button>
          </div>
        </div>

        {/* ── 2. Top Summary Metrics (Dashboard Pattern) ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
          {/* Total Outlets */}
          <div
            onClick={() => setActiveFilter('all')}
            className={`bg-white p-2.5 sm:p-3 rounded-lg border transition-all cursor-pointer shadow-xs hover:shadow-md group ${
              activeFilter === 'all' ? 'border-red-500 ring-1 ring-red-400' : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider truncate">
                Network Outlets
              </span>
              <span className="p-1.5 rounded-md bg-red-50 text-red-600 group-hover:bg-red-600 group-hover:text-white transition-colors shrink-0">
                <BuildingStorefrontIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-lg sm:text-xl font-semibold text-slate-800">{summaryMetrics.totalOutlets}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">Franchise network</p>
            </div>
          </div>

          {/* Overdue / Expiring */}
          <div
            onClick={() => setActiveFilter('overdue')}
            className={`bg-white p-2.5 sm:p-3 rounded-lg border transition-all cursor-pointer shadow-xs hover:shadow-md group ${
              activeFilter === 'overdue' ? 'border-amber-500 ring-1 ring-amber-400' : 'border-slate-200 hover:border-amber-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-amber-600 uppercase tracking-wider truncate">
                Ageing &gt; 30d
              </span>
              <span className="p-1.5 rounded-md bg-amber-50 text-amber-600 group-hover:bg-amber-500 group-hover:text-white transition-colors shrink-0">
                <ClockIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-lg sm:text-xl font-semibold text-amber-700">{summaryMetrics.overdueCount}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">Requires visit</p>
            </div>
          </div>

          {/* Expired Stock Alerts */}
          <div
            onClick={() => setActiveFilter('expired_products')}
            className={`bg-white p-2.5 sm:p-3 rounded-lg border transition-all cursor-pointer shadow-xs hover:shadow-md group ${
              activeFilter === 'expired_products' ? 'border-rose-500 ring-1 ring-rose-400' : 'border-slate-200 hover:border-rose-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-rose-600 uppercase tracking-wider truncate">
                Expired Stock
              </span>
              <span className="p-1.5 rounded-md bg-rose-50 text-rose-600 group-hover:bg-rose-600 group-hover:text-white transition-colors shrink-0">
                <FaExclamationTriangle className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-lg sm:text-xl font-semibold text-rose-600">{summaryMetrics.expiredProductsCount}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">Priority check</p>
            </div>
          </div>

          {/* Available Auditors */}
          <div className="bg-white p-2.5 sm:p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md group">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider truncate">
                Inspectors
              </span>
              <span className="p-1.5 rounded-md bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors shrink-0">
                <UserGroupIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-1">
              <h3 className="text-lg sm:text-xl font-semibold text-slate-800">{summaryMetrics.auditorCount}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">Active roster</p>
            </div>
          </div>
        </div>

        {/* ── Mobile Navigation Tabs (Easy Mobile Access) ── */}
        <div className="lg:hidden flex items-center bg-white p-1 rounded-lg border border-slate-200/80 shadow-xs gap-1">
          <button
            type="button"
            onClick={() => setMobileTab('outlets')}
            className={`flex-1 py-2 px-1.5 rounded-md font-semibold text-xs flex items-center justify-center gap-1 transition-all ${
              mobileTab === 'outlets'
                ? 'bg-red-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <BuildingStorefrontIcon className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">1. Outlets ({filteredShops.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('dispatch')}
            className={`flex-1 py-2 px-1.5 rounded-md font-semibold text-xs flex items-center justify-center gap-1 transition-all relative ${
              mobileTab === 'dispatch'
                ? 'bg-red-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <UserGroupIcon className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">2. Dispatch</span>
            {selectedShopIds.length > 0 && (
              <span
                className={`ml-1 px-1.5 py-0.2 rounded-full text-[9px] font-bold ${
                  mobileTab === 'dispatch' ? 'bg-white text-red-600' : 'bg-red-600 text-white'
                }`}
              >
                {selectedShopIds.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('scheduled')}
            className={`flex-1 py-2 px-1.5 rounded-md font-semibold text-xs flex items-center justify-center gap-1 transition-all ${
              mobileTab === 'scheduled'
                ? 'bg-red-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <ClockIcon className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">3. Scheduled ({existingAuditsForDay.length})</span>
          </button>
        </div>

        {/* ── 3. Main Workspace: Responsive Layout ── */}
        {loading ? (
          <div className="bg-white rounded-lg p-12 border border-slate-200/80 shadow-xs flex items-center justify-center min-h-[350px]">
            <Loader />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">

            {/* ══════════════════════════════════════════════════════════════════════════
                LEFT PANEL: AVAILABLE OUTLETS POOL (7 Cols on desktop, full width on mobile)
            ══════════════════════════════════════════════════════════════════════════ */}
            <div
              className={`${
                mobileTab === 'outlets' ? 'flex' : 'hidden'
              } lg:flex lg:col-span-7 bg-white rounded-lg border border-slate-200/80 shadow-xs overflow-hidden flex-col min-h-[500px]`}
            >
              {/* Filter & Search Header */}
              <div className="p-3 sm:p-3.5 border-b border-slate-200/80 bg-slate-50/50 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-semibold text-xs text-slate-800">
                    <BuildingStorefrontIcon className="w-4 h-4 text-red-600 shrink-0" />
                    <span>Select Outlets for Dispatch ({filteredShops.length})</span>
                  </div>

                  {/* Bulk Select / Deselect Actions */}
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      onClick={handleSelectAllFiltered}
                      className="text-red-600 hover:text-red-700 font-medium hover:underline text-[11px]"
                    >
                      Select All
                    </button>
                    {selectedShopIds.length > 0 && (
                      <>
                        <span className="text-slate-300">|</span>
                        <button
                          onClick={handleClearSelection}
                          className="text-slate-400 hover:text-slate-600 font-medium text-[11px]"
                        >
                          Clear ({selectedShopIds.length})
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Search & Route Dropdown */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  {/* Search Input */}
                  <div className="sm:col-span-7 relative">
                    <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search outlet name, owner, district..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-7 py-2 sm:py-1.5 bg-white border border-slate-200 rounded-md text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-red-500 font-medium transition-all"
                    />
                    {searchTerm && (
                      <button
                        onClick={() => setSearchTerm('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                      >
                        <XMarkIcon className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Route Filter Dropdown */}
                  <div className="sm:col-span-5 flex items-center bg-white rounded-md px-2 py-2 sm:py-1.5 border border-slate-200 text-xs">
                    <FaRoute className="w-3.5 h-3.5 text-slate-400 mr-1.5 shrink-0" />
                    <select
                      value={selectedRouteId}
                      onChange={(e) => setSelectedRouteId(e.target.value)}
                      className="bg-transparent text-slate-700 outline-none cursor-pointer w-full font-medium text-xs truncate"
                    >
                      <option value="">All Field Routes ({routes.length})</option>
                      {routes.map((r) => (
                        <option key={r._id} value={r._id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Filter Pills */}
                <div className="flex items-center gap-1 overflow-x-auto pb-1 custom-scrollbar">
                  {[
                    { id: 'all', label: `All (${summaryMetrics.totalOutlets})` },
                    { id: 'overdue', label: `Ageing >30d (${summaryMetrics.overdueCount})` },
                    { id: 'expired_products', label: `Expired Stock (${summaryMetrics.expiredProductsCount})`, badgeColor: 'text-rose-600' },
                    { id: 'low_rating', label: `Low Rating <3 (${summaryMetrics.lowRatingCount})` },
                    { id: 'no_audit', label: `No Prior Audit (${summaryMetrics.noAuditCount})` },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setActiveFilter(f.id)}
                      className={`px-2.5 py-1.5 sm:py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-all border ${
                        activeFilter === f.id
                          ? 'bg-red-600 text-white border-red-600 shadow-xs'
                          : 'bg-white text-slate-600 hover:text-slate-900 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Outlets Scrollable List */}
              <div className="p-2 sm:p-3 divide-y divide-slate-100 overflow-y-auto max-h-[620px] space-y-2">
                {filteredShops.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 text-xs font-normal">
                    No outlets match the selected criteria.
                  </div>
                ) : (
                  filteredShops.map((shop) => {
                    const isSelected = selectedShopIds.includes(shop._id);
                    const isAlreadyScheduled = alreadyScheduledShopIds.has(shop._id.toString());

                    return (
                      <div
                        key={shop._id}
                        onClick={() => !isAlreadyScheduled && handleToggleShop(shop._id)}
                        className={`pt-2.5 first:pt-0 p-3 sm:p-2.5 rounded-lg border transition-all cursor-pointer flex items-start justify-between gap-2.5 sm:gap-3 ${
                          isSelected
                            ? 'bg-red-50/70 border-red-400 ring-2 ring-red-500/30'
                            : isAlreadyScheduled
                            ? 'bg-slate-50/70 border-slate-200 opacity-60 cursor-not-allowed'
                            : 'bg-white border-slate-200/80 hover:border-slate-300 hover:shadow-xs active:bg-slate-50'
                        }`}
                      >
                        {/* Checkbox & Shop Info */}
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            disabled={isAlreadyScheduled}
                            onChange={() => {}} // handled by parent onClick
                            className="mt-1 h-4 w-4 sm:h-3.5 sm:w-3.5 rounded text-red-600 focus:ring-red-500 border-slate-300 cursor-pointer"
                          />

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h4 className="text-xs font-bold sm:font-semibold text-slate-800 leading-snug">
                                {shop.shopName}
                              </h4>
                              {shop.latestAudit && (
                                <span
                                  className={`inline-flex items-center gap-0.5 text-[10px] font-semibold px-1 py-0.2 rounded border ${
                                    (shop.rating || 0) < 3
                                      ? 'text-rose-600 bg-rose-50 border-rose-200'
                                      : 'text-emerald-700 bg-emerald-50 border-emerald-200'
                                  }`}
                                >
                                  <FaStar size={8} /> {Number(shop.rating || 0).toFixed(1)}
                                </span>
                              )}
                              {isAlreadyScheduled && (
                                <span className="text-[9px] font-semibold px-1.5 py-0.2 rounded bg-blue-50 text-blue-700 border border-blue-200">
                                  Already Assigned for Date
                                </span>
                              )}
                            </div>

                            <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap font-normal">
                              <span>{shop.ownerName || 'Owner N/A'}</span>
                              {shop.district && (
                                <span className="px-1.5 py-0.2 rounded bg-slate-100 text-[9px] font-medium text-slate-600 border border-slate-200">
                                  {shop.district}
                                  {shop.taluk ? `, ${shop.taluk}` : ''}
                                </span>
                              )}
                            </p>

                            <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1 truncate max-w-sm">
                              <MapPinIcon className="w-3 h-3 text-slate-400 shrink-0" />
                              <span className="truncate">{shop.address || 'Address not listed'}</span>
                            </p>

                            {/* Alert Pills */}
                            <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                              {/* Audit Ageing Badge */}
                              <span
                                className={`text-[9px] font-semibold px-1.5 py-0.2 rounded-full border ${
                                  shop.badgeType === 'expired'
                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : shop.badgeType === 'warning'
                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                    : shop.badgeType === 'good'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-slate-50 text-slate-600 border-slate-200'
                                }`}
                              >
                                {shop.badgeText}
                              </span>

                              {/* Expired Stock Alert */}
                              {shop.hasExpiredProducts && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleViewExpiredProducts(shop);
                                  }}
                                  className="text-[9px] font-semibold px-1.5 py-0.2 rounded-full bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 transition-colors flex items-center gap-1"
                                  title="Click to view expired inventory items"
                                >
                                  <FaStoreSlash size={9} />
                                  <span>Expired Stock Flag</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Quick Toggle Action Button */}
                        <div className="shrink-0 flex items-center">
                          <button
                            type="button"
                            disabled={isAlreadyScheduled}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!isAlreadyScheduled) handleToggleShop(shop._id);
                            }}
                            className={`p-2 sm:p-1.5 rounded-md text-xs font-medium transition-colors ${
                              isSelected
                                ? 'bg-red-600 text-white shadow-xs'
                                : 'bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-600'
                            }`}
                            title={isSelected ? 'Remove from queue' : 'Add to dispatch queue'}
                          >
                            {isSelected ? <CheckIcon className="w-4 h-4 sm:w-3.5 sm:h-3.5" /> : <PlusIcon className="w-4 h-4 sm:w-3.5 sm:h-3.5" />}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* ══════════════════════════════════════════════════════════════════════════
                RIGHT PANEL: AUDITOR DISPATCH & SCHEDULE QUEUE (5 Cols on desktop, tabbed on mobile)
            ══════════════════════════════════════════════════════════════════════════ */}
            <div
              className={`${
                mobileTab !== 'outlets' ? 'block' : 'hidden'
              } lg:block lg:col-span-5 space-y-4`}
            >

              {/* Dispatch Controls Card */}
              <div
                className={`${
                  mobileTab === 'dispatch' ? 'block' : 'hidden'
                } lg:block bg-white rounded-lg border border-slate-200/80 shadow-xs p-4 space-y-4`}
              >
                <div className="border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-1.5">
                    <UserGroupIcon className="w-4 h-4 text-red-600 shrink-0" />
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-800">
                      Step 1: Assign Inspector & Date
                    </h3>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Choose the field auditor and assignment date for this batch.
                  </p>
                </div>

                {/* 1. Auditor Selector */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                    Select Field Auditor
                  </label>
                  <div className="relative">
                    <select
                      value={selectedAuditorId}
                      onChange={(e) => setSelectedAuditorId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-red-500 transition-colors"
                    >
                      {auditors.map((a) => {
                        const totalAudits = (a.allAudits || []).length;
                        return (
                          <option key={a._id} value={a._id}>
                            {a.name} ({totalAudits} total scheduled audits)
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                {/* 2. Schedule Date Picker (7 Days Strip with horizontal scroll on small screens) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                      Assignment Date
                    </label>
                    <span className="text-[11px] text-red-600 font-medium truncate ml-2">
                      {weekDates[selectedDayIndex]?.format('dddd, D MMMM YYYY')}
                    </span>
                  </div>

                  <div className="flex gap-1 overflow-x-auto pb-1 custom-scrollbar sm:grid sm:grid-cols-7">
                    {dayShortLabels.map((d, index) => {
                      const isSelected = selectedDayIndex === index;
                      return (
                        <button
                          key={index}
                          type="button"
                          onClick={() => setSelectedDayIndex(index)}
                          className={`flex-1 min-w-[44px] flex flex-col items-center justify-center py-2 px-1 rounded-md transition-all text-xs border ${
                            isSelected
                              ? 'bg-gradient-to-r from-red-600 to-red-700 text-white font-semibold border-red-600 shadow-xs'
                              : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border-slate-200'
                          }`}
                        >
                          <span className={`text-[9px] uppercase ${isSelected ? 'text-red-100' : 'text-slate-400'}`}>
                            {d.shortDay}
                          </span>
                          <span className="text-xs font-bold mt-0.5">{d.dayNum}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Dispatch Queue & Action Trigger */}
                <div className="pt-2 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800">
                      Batch Dispatch Queue
                    </span>
                    <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
                      {selectedShopIds.length} Outlets Selected
                    </span>
                  </div>

                  {selectedShopIds.length === 0 ? (
                    <div className="p-4 bg-slate-50 rounded-md border border-dashed border-slate-200 text-center text-slate-400 text-xs font-normal">
                      <p>No outlets in dispatch queue.</p>
                      <button
                        type="button"
                        onClick={() => setMobileTab('outlets')}
                        className="lg:hidden mt-2 inline-flex items-center gap-1 text-red-600 font-semibold text-xs"
                      >
                        <span>Select outlets now</span> &rarr;
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-44 overflow-y-auto p-2 bg-slate-50 rounded-md border border-slate-200">
                      {selectedShopIds.map((id) => {
                        const shopObj = shops.find((s) => s._id === id);
                        return (
                          <div
                            key={id}
                            className="flex items-center justify-between text-xs bg-white px-2.5 py-1.5 rounded border border-slate-200/80 shadow-xs"
                          >
                            <span className="font-semibold text-slate-800 truncate mr-2">
                              {shopObj?.shopName || 'Unknown Shop'}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleToggleShop(id)}
                              className="text-slate-400 hover:text-red-600 p-0.5"
                              title="Remove from queue"
                            >
                              <XMarkIcon className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Primary Dispatch CTA */}
                  <button
                    type="button"
                    onClick={handleConfirmSchedule}
                    disabled={selectedShopIds.length === 0 || isSubmitting}
                    className="w-full py-2.5 px-4 bg-red-600 hover:bg-red-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-md shadow-xs transition-all flex items-center justify-center gap-1.5"
                  >
                    {isSubmitting ? (
                      <span>Dispatching...</span>
                    ) : (
                      <>
                        <CheckIcon className="w-4 h-4" />
                        <span className="truncate">
                          Confirm & Dispatch {selectedShopIds.length} Audit(s) to{' '}
                          {activeAuditor?.name || 'Auditor'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Already Scheduled on Selected Date Card */}
              <div
                className={`${
                  mobileTab === 'scheduled' ? 'block' : 'hidden'
                } lg:block bg-white rounded-lg border border-slate-200/80 shadow-xs p-4 space-y-3`}
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-1.5">
                    <ClockIcon className="w-4 h-4 text-slate-500 shrink-0" />
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-800">
                      Scheduled for {dayShortLabels[selectedDayIndex]?.label}
                    </h3>
                  </div>
                  <span className="text-xs font-medium text-slate-500">
                    {existingAuditsForDay.length} audit(s)
                  </span>
                </div>

                {existingAuditsForDay.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3 text-center italic font-normal">
                    No audits currently scheduled for {activeAuditor?.name || 'this auditor'} on this day.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {existingAuditsForDay.map((audit) => {
                      const isPendingApproval = audit.status === 'pending_approval';
                      const isCompleted = audit.status === 'completed';

                      return (
                        <div
                          key={audit._id}
                          className="flex items-center justify-between p-2.5 rounded-md bg-slate-50 border border-slate-200 text-xs"
                        >
                          <div className="min-w-0 flex-1 mr-2">
                            <h5 className="font-semibold text-slate-800 truncate">
                              {audit.shop?.shopName || 'Unknown Shop'}
                            </h5>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span
                                className={`text-[9px] font-medium px-1.5 py-0.2 rounded border ${
                                  isCompleted
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : isPendingApproval
                                    ? 'bg-purple-50 text-purple-700 border-purple-200'
                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                                }`}
                              >
                                {isPendingApproval ? 'Pending Approval' : isCompleted ? 'Completed' : 'Scheduled'}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {isPendingApproval && (
                              <button
                                type="button"
                                onClick={() => handleApproveAudit(audit._id)}
                                className="p-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs transition-colors"
                                title="Approve Scheduled Audit"
                              >
                                <FaCheck size={10} />
                              </button>
                            )}
                            {!isCompleted && (
                              <button
                                type="button"
                                onClick={() => handleRemoveAudit(audit._id, audit.shop?.shopName)}
                                className="p-1.5 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded border border-slate-200 transition-colors"
                                title="Remove Audit"
                              >
                                <TrashIcon className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>

          </div>
        )}

      </div>

      {/* ── Mobile Floating Action Bar (Sticky Dispatch Bar when items are selected) ── */}
      {selectedShopIds.length > 0 && mobileTab === 'outlets' && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 p-3 shadow-lg flex items-center justify-between gap-3 animate-in slide-in-from-bottom duration-200">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse"></span>
              <span className="font-bold text-slate-800 text-xs">
                {selectedShopIds.length} Outlet{selectedShopIds.length > 1 ? 's' : ''} Selected
              </span>
            </div>
            <p className="text-[10px] text-slate-500 truncate mt-0.5">
              for <strong className="text-slate-700">{activeAuditor?.name || 'Auditor'}</strong> ({dayShortLabels[selectedDayIndex]?.label})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileTab('dispatch')}
              className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-md shadow-xs flex items-center gap-1 whitespace-nowrap"
            >
              <span>Dispatch Now</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ── Delete Confirmation Modal ── */}
      {deleteModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white p-5 rounded-lg shadow-xl max-w-sm w-full border border-slate-200 text-center">
            <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3 border border-rose-100">
              <TrashIcon className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 mb-1">
              Remove Scheduled Audit
            </h3>
            <p className="text-[11px] text-slate-500 mb-5 leading-relaxed font-normal">
              Are you sure you want to remove the scheduled audit for{' '}
              <strong className="text-slate-800">{deleteModal.shopName}</strong>?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                className="flex-1 py-1.5 px-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-md text-xs font-medium transition-colors"
                onClick={() => setDeleteModal({ isOpen: false, auditId: null, shopName: '' })}
              >
                Cancel
              </button>
              <button
                type="button"
                className="flex-1 py-1.5 px-3 bg-red-600 hover:bg-red-700 text-white rounded-md text-xs font-medium shadow-xs transition-colors"
                onClick={confirmRemoveAudit}
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Expired Products Modal ── */}
      {expiredProductsModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-lg max-w-md w-full shadow-xl p-5 border border-slate-200 relative">
            <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-100">
              <div className="flex items-center gap-1.5 text-rose-600 font-semibold text-xs">
                <FaStoreSlash />
                <span>Expired Stock Alert — {expiredProductsModal.shopName}</span>
              </div>
              <button
                type="button"
                onClick={() => setExpiredProductsModal({ isOpen: false, shopName: '', products: [] })}
                className="text-slate-400 hover:text-slate-600"
              >
                <XMarkIcon className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
              {expiredProductsModal.products?.length > 0 ? (
                expiredProductsModal.products.map((prod, idx) => (
                  <div key={idx} className="bg-rose-50/70 p-2.5 rounded-md border border-rose-100 text-xs">
                    <p className="font-semibold text-slate-800">{prod.name}</p>
                    <p className="text-rose-600 text-[11px] mt-0.5">Details: {prod.details}</p>
                  </div>
                ))
              ) : (
                <p className="text-slate-400 text-xs text-center py-4 font-normal">
                  No expired products details available.
                </p>
              )}
            </div>

            <div className="mt-4 pt-2 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setExpiredProductsModal({ isOpen: false, shopName: '', products: [] })}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default ScheduleAudit;
