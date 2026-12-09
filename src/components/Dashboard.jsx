import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import {
  BuildingStorefrontIcon,
  ClipboardDocumentCheckIcon,
  ClipboardDocumentListIcon,
  UserGroupIcon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationCircleIcon,
  ArrowTrendingUpIcon,
  ArrowPathIcon,
  FunnelIcon,
  CalendarIcon,
  MapPinIcon,
  ChatBubbleLeftRightIcon,
  ShieldCheckIcon,
  DocumentArrowDownIcon,
  ChevronRightIcon,
  MagnifyingGlassIcon,
  ArrowDownTrayIcon,
  SparklesIcon,
  CheckBadgeIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import {
  FaExclamationTriangle,
  FaStar,
  FaStoreSlash,
  FaChartBar,
  FaSortAmountUp,
  FaSortAmountDown,
  FaCoffee,
  FaMedal,
  FaUserCheck,
  FaUserTimes,
  FaUsers,
  FaUserShield,
  FaCalendarCheck,
  FaShieldAlt,
  FaTasks,
  FaRoute,
  FaLightbulb,
  FaDownload,
} from 'react-icons/fa';
import { getDashboardAdmin, getDashboardAuditor } from '../API/dashboard';
import { useAuth } from '../context/AuthProvider';
import { Link, useNavigate } from 'react-router-dom';
import ContentLoader from 'react-content-loader';
import dayjs from 'dayjs';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Active Navigation Tab: 'overview' | 'quality' | 'compliance' | 'routes' | 'workforce' | 'complaints'
  const [activeTab, setActiveTab] = useState('overview');

  // Filter States
  const [dateRange, setDateRange] = useState('month'); // 'today' | 'week' | 'month' | '30d' | 'custom'
  const [customStartDate, setCustomStartDate] = useState(
    dayjs().subtract(7, 'day').format('YYYY-MM-DD')
  );
  const [customEndDate, setCustomEndDate] = useState(
    dayjs().format('YYYY-MM-DD')
  );
  const [appliedCustomDates, setAppliedCustomDates] = useState({
    startDate: dayjs().subtract(7, 'day').format('YYYY-MM-DD'),
    endDate: dayjs().format('YYYY-MM-DD'),
  });
  const [selectedRoute, setSelectedRoute] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const isCustomDateInvalid = useMemo(() => {
    if (!customStartDate || !customEndDate) return true;
    return dayjs(customStartDate).isAfter(dayjs(customEndDate));
  }, [customStartDate, customEndDate]);

  const hasUnappliedCustomChanges = useMemo(() => {
    return (
      dateRange === 'custom' &&
      (customStartDate !== appliedCustomDates.startDate ||
        customEndDate !== appliedCustomDates.endDate)
    );
  }, [dateRange, customStartDate, customEndDate, appliedCustomDates]);

  // Search & Filter within Tab
  const [auditSearchQuery, setAuditSearchQuery] = useState('');

  // Core Metrics
  const [shopCount, setShopCount] = useState(0);
  const [auditorsCount, setAuditorsCount] = useState(0);
  const [routesCount, setRoutesCount] = useState(0);
  const [routesList, setRoutesList] = useState([]);
  const [auditsCount, setAuditsCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [inProgressCount, setInProgressCount] = useState(0);
  const [pendingApprovalCount, setPendingApprovalCount] = useState(0);
  const [approvedCount, setApprovedCount] = useState(0);

  // Quality & V2 Audit Analytics
  const [avgScore, setAvgScore] = useState(0);
  const [avgPercentage, setAvgPercentage] = useState(0);
  const [passRate, setPassRate] = useState(0);
  const [passCount, setPassCount] = useState(0);
  const [criticalRiskRate, setCriticalRiskRate] = useState(0);
  const [criticalRiskCount, setCriticalRiskCount] = useState(0);
  const [coverageRate, setCoverageRate] = useState(0);
  const [uniqueShopsAudited, setUniqueShopsAudited] = useState(0);
  const [avgDurationMinutes, setAvgDurationMinutes] = useState(0);
  const [signatures, setSignatures] = useState({ owner: 0, employee: 0 });
  const [healthSegments, setHealthSegments] = useState({ pinnacle: 0, healthy: 0, watchlist: 0, critical: 0 });
  const [pmInsights, setPmInsights] = useState([]);
  const [isFeedClosed, setIsFeedClosed] = useState(false);
  const [dismissedInsightIds, setDismissedInsightIds] = useState([]);

  const visibleInsights = useMemo(() => {
    return pmInsights
      .filter((insight) => !dismissedInsightIds.includes(insight.id))
      .filter((insight) => !insight.id.startsWith('fssai'));
  }, [pmInsights, dismissedInsightIds]);

  const [gradeDistribution, setGradeDistribution] = useState({ 'A+': 0, 'A': 0, 'B': 0, 'C': 0, 'D': 0 });
  const [sectionPerformance, setSectionPerformance] = useState([]);
  const [auditTrend, setAuditTrend] = useState([]);
  const [recentAudits, setRecentAudits] = useState([]);

  // Shop Rankings & Alerts
  const [topShops, setTopShops] = useState([]);
  const [leastShops, setLeastShops] = useState([]);
  const [auditorPerformance, setAuditorPerformance] = useState([]);
  const [expiredOutlets, setExpiredOutlets] = useState([]);
  const [commercialAlerts, setCommercialAlerts] = useState([]);
  const [expiredModal, setExpiredModal] = useState({ isOpen: false, shopData: null });
  const [criticalShopsList, setCriticalShopsList] = useState([]);
  const [isCriticalModalOpen, setIsCriticalModalOpen] = useState(false);
  const [criticalSearchQuery, setCriticalSearchQuery] = useState('');
  const [criticalFilterTab, setCriticalFilterTab] = useState('score');

  // Detailed Data for Interactive Stat Modals
  const [allShopsList, setAllShopsList] = useState([]);
  const [allAuditsList, setAllAuditsList] = useState([]);
  const [shopRatingsList, setShopRatingsList] = useState([]);
  const [statsModal, setStatsModal] = useState({
    isOpen: false,
    type: 'coverage', // 'coverage' | 'quality' | 'duration' | 'alerts' | 'lifecycle'
    activeSubTab: 'all',
    searchQuery: '',
  });

  const openStatsModal = (type, subTab = 'all') => {
    setStatsModal({
      isOpen: true,
      type,
      activeSubTab: subTab,
      searchQuery: '',
    });
  };

  const closeStatsModal = () => {
    setStatsModal((prev) => ({ ...prev, isOpen: false, searchQuery: '' }));
  };

  // Section Hygiene & SOP Performance Shops Modal State
  const [selectedSectionForModal, setSelectedSectionForModal] = useState(null);
  const [sectionModalTab, setSectionModalTab] = useState('all'); // 'all' | 'critical' | 'moderate' | 'healthy'
  const [sectionModalSearch, setSectionModalSearch] = useState('');

  // Workforce & Attendance
  const [attendanceSummary, setAttendanceSummary] = useState({
    totalEmployees: 0,
    presentToday: 0,
    absentToday: 0,
    onLeaveToday: 0,
    attendanceRate: 0,
    todayAttendanceList: [],
    roleBreakdown: null,
  });
  const [attendanceRoleFilter, setAttendanceRoleFilter] = useState('all');
  const [attendanceSearchQuery, setAttendanceSearchQuery] = useState('');

  // Complaints & SLA
  const [complaintsSummary, setComplaintsSummary] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    resolved: 0,
    overdue: 0,
    capaCompleted: 0,
    resolutionRate: 0,
    recentComplaints: []
  });

  // Fetch Dashboard Data
  const fetchDashboardData = useCallback(
    async (
      range = dateRange,
      routeId = selectedRoute,
      customDates = appliedCustomDates
    ) => {
      if (!user) return;
      setIsLoading(true);
      try {
        const params = {
          range,
          ...(routeId ? { routeId } : {}),
          ...(range === 'custom' && customDates.startDate && customDates.endDate
            ? {
              startDate: customDates.startDate,
              endDate: customDates.endDate,
            }
            : {}),
        };
        const response =
          user.role === 'super-admin'
            ? await getDashboardAdmin(params)
            : await getDashboardAuditor(user._id, params);

        if (response && response.data) {
          const d = response.data;
          setRoutesCount(d.routesCount || 0);
          setRoutesList(d.routesList || []);
          setAuditorsCount(d.auditorsCount || 0);
          setShopCount(d.shopsCount || 0);
          setAuditsCount(d.totalAudits || 0);
          setPendingCount(d.pendingAudit || 0);
          setCompletedCount(d.completedAudits || 0);
          setInProgressCount(d.inProgressAudits || 0);
          setPendingApprovalCount(d.pendingApprovalAudits || 0);
          setApprovedCount(
            d.approvedAudits != null
              ? d.approvedAudits
              : (d.allAudits || []).filter((a) => (a.status || '').toLowerCase() === 'approved').length
          );

          setTopShops(d.topRatedShops || []);
          setLeastShops(d.leastRatedShops || []);
          setAuditorPerformance(d.auditorPerformance || []);
          setExpiredOutlets(d.expiredProductsOutlets || []);
          setCommercialAlerts(d.commercialAlerts || []);
          setCriticalShopsList(d.criticalShops || []);
          setAllShopsList(d.allShops || []);
          setAllAuditsList(d.allAudits || []);
          setShopRatingsList(d.shopRatings || []);

          setAvgScore(d.avgScore || 0);
          setAvgPercentage(d.avgPercentage || 0);
          setPassRate(d.passRate || 0);
          setPassCount(d.passCount || 0);
          setCriticalRiskRate(d.criticalRiskRate || 0);
          setCriticalRiskCount(d.criticalRiskCount || 0);
          setCoverageRate(d.coverageRate || 0);
          setUniqueShopsAudited(d.uniqueShopsAudited || 0);
          setAvgDurationMinutes(d.avgDurationMinutes || 0);
          setSignatures(d.signatures || { owner: 0, employee: 0 });
          setHealthSegments(d.healthSegments || { pinnacle: 0, healthy: 0, watchlist: 0, critical: 0 });
          setPmInsights(d.pmInsights || []);

          setGradeDistribution(d.gradeDistribution || { 'A+': 0, 'A': 0, 'B': 0, 'C': 0, 'D': 0 });
          setSectionPerformance(d.sectionPerformance || []);
          setAuditTrend(d.auditTrend || []);
          setRecentAudits(d.recentAudits || []);

          if (d.attendanceSummary) setAttendanceSummary(d.attendanceSummary);
          if (d.complaintsSummary) setComplaintsSummary(d.complaintsSummary);
        }
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [user, dateRange, selectedRoute, appliedCustomDates]
  );

  useEffect(() => {
    fetchDashboardData(dateRange, selectedRoute, appliedCustomDates);
  }, [fetchDashboardData, dateRange, selectedRoute, appliedCustomDates]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchDashboardData(dateRange, selectedRoute, appliedCustomDates);
  };

  const handleRangeChange = (newRange) => {
    setDateRange(newRange);
    if (newRange === 'custom') {
      setAppliedCustomDates({
        startDate: customStartDate,
        endDate: customEndDate,
      });
    }
  };

  const handleApplyCustomDates = (e) => {
    if (e) e.preventDefault();
    if (isCustomDateInvalid) return;
    setAppliedCustomDates({
      startDate: customStartDate,
      endDate: customEndDate,
    });
  };

  const getDaysLeft = (dateStr) => {
    if (!dateStr) return null;
    return dayjs(dateStr).diff(dayjs(), 'day');
  };

  const visibleCommercial = useMemo(() => {
    return [...commercialAlerts].sort((a, b) => new Date(a.renewalDate) - new Date(b.renewalDate));
  }, [commercialAlerts]);

  const totalUrgentAlerts =
    expiredOutlets.length +
    (complaintsSummary.overdue || 0);

  // Comprehensive Critical Shops consolidation
  const allCriticalShops = useMemo(() => {
    const map = new Map();

    (criticalShopsList || []).forEach((s) => {
      if (s && s._id) {
        map.set(s._id.toString(), { ...s });
      }
    });

    (leastShops || []).forEach((s) => {
      if (s && s._id && s.averageRating < 3.0) {
        const id = s._id.toString();
        if (!map.has(id)) {
          map.set(id, {
            _id: s._id,
            shopName: s.shopName,
            district: s.district || '',
            address: s.address || '',
            phone: s.phone || '',
            averageRating: s.averageRating,
            grade: s.averageRating < 2.0 ? 'D' : 'C',
            percentage: Math.round((s.averageRating / 5) * 100),
            reason: 'Critical Quality Score (<60%)',
            hasExpiredStock: false,
          });
        }
      }
    });

    (expiredOutlets || []).forEach((eo) => {
      if (eo && eo._id) {
        const id = eo._id.toString();
        if (map.has(id)) {
          const item = map.get(id);
          item.hasExpiredStock = true;
          item.expiredCount = eo.count || (eo.expiredProducts?.length || 1);
          item.expiredProducts = eo.expiredProducts || [];
        } else {
          map.set(id, {
            _id: eo._id,
            shopName: eo.shopName,
            district: eo.district || '',
            address: eo.address || '',
            phone: eo.phone || '',
            averageRating: eo.overallRating || null,
            grade: eo.overallGrade || null,
            percentage: eo.finalPercentage || null,
            reason: 'Expired Stock Flagged',
            hasExpiredStock: true,
            expiredCount: eo.count || (eo.expiredProducts?.length || 1),
            expiredProducts: eo.expiredProducts || [],
            auditDate: eo.auditDate,
          });
        }
      }
    });

    return Array.from(map.values());
  }, [criticalShopsList, leastShops, expiredOutlets]);

  // Filtered critical shops for modal search & tab
  const filteredCriticalShops = useMemo(() => {
    let list = allCriticalShops;

    if (criticalFilterTab === 'score') {
      list = list.filter((s) => s.averageRating !== null && s.averageRating !== undefined && s.averageRating < 3.0);
    } else if (criticalFilterTab === 'expired') {
      list = list.filter((s) => s.hasExpiredStock);
    }

    if (criticalSearchQuery.trim()) {
      const q = criticalSearchQuery.toLowerCase();
      list = list.filter(
        (s) =>
          (s.shopName || '').toLowerCase().includes(q) ||
          (s.district || '').toLowerCase().includes(q) ||
          (s.address || '').toLowerCase().includes(q) ||
          (s.reason || '').toLowerCase().includes(q)
      );
    }

    return list;
  }, [allCriticalShops, criticalFilterTab, criticalSearchQuery]);

  // ══════════════════════════════════════════════════════════════════════════
  // Interactive Stats Data Memos (for popup dialogs)
  // ══════════════════════════════════════════════════════════════════════════

  // Map of shop ID -> latest audit within filtered period
  const auditedShopMap = useMemo(() => {
    const map = new Map();
    (allAuditsList || []).forEach((a) => {
      const sId = (a.shop?._id || a.shop)?.toString();
      if (sId) {
        if (!map.has(sId) || new Date(a.auditDate) > new Date(map.get(sId).auditDate)) {
          map.set(sId, a);
        }
      }
    });
    return map;
  }, [allAuditsList]);

  // 1. Coverage Outlets Data
  const coverageData = useMemo(() => {
    return (allShopsList || []).map((s) => {
      const audit = auditedShopMap.get(s._id?.toString());
      const isAudited = !!audit;
      const ratingInfo = (shopRatingsList || []).find((r) => (r._id || r.shopInfo?._id)?.toString() === s._id?.toString());
      return {
        ...s,
        isAudited,
        latestAudit: audit || null,
        rating: ratingInfo?.averageRating ?? (audit?.overallRating ?? null),
        percentage: ratingInfo?.percentage ?? (audit?.finalPercentage ?? null),
        grade: ratingInfo?.grade ?? (audit?.overallGrade ?? null),
      };
    });
  }, [allShopsList, auditedShopMap, shopRatingsList]);

  const filteredCoverageData = useMemo(() => {
    let list = coverageData;
    if (statsModal.activeSubTab === 'audited') {
      list = list.filter((s) => s.isAudited);
    } else if (statsModal.activeSubTab === 'pending') {
      list = list.filter((s) => !s.isAudited);
    }
    if (statsModal.searchQuery.trim()) {
      const q = statsModal.searchQuery.toLowerCase();
      list = list.filter(
        (s) =>
          (s.shopName || '').toLowerCase().includes(q) ||
          (s.district || '').toLowerCase().includes(q) ||
          (s.taluk || '').toLowerCase().includes(q) ||
          (s.address || '').toLowerCase().includes(q) ||
          (s.ownerName || '').toLowerCase().includes(q) ||
          (s.phone || '').includes(q)
      );
    }
    return list;
  }, [coverageData, statsModal.activeSubTab, statsModal.searchQuery]);

  // 2. Quality & Segmentation Data
  const qualityData = useMemo(() => {
    if (shopRatingsList && shopRatingsList.length > 0) {
      return shopRatingsList.map((s) => {
        const r = s.averageRating || 0;
        let tier = 'critical';
        if (r >= 4.5) tier = 'pinnacle';
        else if (r >= 3.75) tier = 'healthy';
        else if (r >= 3.0) tier = 'watchlist';
        return {
          ...s,
          tier,
        };
      });
    }
    // Fallback if shopRatingsList is not yet filled
    return [...topShops, ...leastShops].map((s) => {
      const r = s.averageRating || 0;
      let tier = 'critical';
      if (r >= 4.5) tier = 'pinnacle';
      else if (r >= 3.75) tier = 'healthy';
      else if (r >= 3.0) tier = 'watchlist';
      return {
        ...s,
        tier,
      };
    });
  }, [shopRatingsList, topShops, leastShops]);

  const filteredQualityData = useMemo(() => {
    let list = qualityData;
    if (statsModal.activeSubTab === 'pinnacle') {
      list = list.filter((s) => s.tier === 'pinnacle');
    } else if (statsModal.activeSubTab === 'healthy') {
      list = list.filter((s) => s.tier === 'healthy');
    } else if (statsModal.activeSubTab === 'watchlist') {
      list = list.filter((s) => s.tier === 'watchlist');
    } else if (statsModal.activeSubTab === 'critical') {
      list = list.filter((s) => s.tier === 'critical');
    } else if (statsModal.activeSubTab === 'pass') {
      list = list.filter((s) => ['pinnacle', 'healthy'].includes(s.tier));
    }
    if (statsModal.searchQuery.trim()) {
      const q = statsModal.searchQuery.toLowerCase();
      list = list.filter(
        (s) =>
          (s.shopName || '').toLowerCase().includes(q) ||
          (s.district || '').toLowerCase().includes(q) ||
          (s.taluk || '').toLowerCase().includes(q) ||
          (s.address || '').toLowerCase().includes(q) ||
          (s.phone || '').includes(q)
      );
    }
    return list;
  }, [qualityData, statsModal.activeSubTab, statsModal.searchQuery]);

  // 3. Field Audit Duration Data
  const durationData = useMemo(() => {
    const sourceList = allAuditsList.length > 0 ? allAuditsList : recentAudits;
    return sourceList
      .filter((a) => a.durationMinutes != null || (a.inTime && a.outTime))
      .map((a) => {
        let dur = a.durationMinutes;
        if (dur == null && a.inTime && a.outTime) {
          const diff = Math.round((new Date(a.outTime).getTime() - new Date(a.inTime).getTime()) / 60000);
          if (diff > 0 && diff < 600) dur = diff;
        }
        return {
          ...a,
          calculatedDuration: dur || 0,
          withinSLA: (dur || 0) <= 45,
        };
      })
      .sort((a, b) => new Date(b.auditDate) - new Date(a.auditDate));
  }, [allAuditsList, recentAudits]);

  const filteredDurationData = useMemo(() => {
    let list = durationData;
    if (statsModal.activeSubTab === 'sla_met') {
      list = list.filter((a) => a.withinSLA);
    } else if (statsModal.activeSubTab === 'sla_breached') {
      list = list.filter((a) => !a.withinSLA);
    }
    if (statsModal.searchQuery.trim()) {
      const q = statsModal.searchQuery.toLowerCase();
      list = list.filter(
        (a) =>
          (a.shop?.shopName || '').toLowerCase().includes(q) ||
          (a.shop?.district || '').toLowerCase().includes(q) ||
          (a.auditor?.name || '').toLowerCase().includes(q) ||
          (a.overallGrade || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [durationData, statsModal.activeSubTab, statsModal.searchQuery]);

  // 4. Alerts Data (Expired Products & Overdue SLA Complaints)
  const alertsData = useMemo(() => {
    const expiredList = (expiredOutlets || []).map((item) => ({
      ...item,
      alertType: 'expired',
      title: item.shopName,
      badge: `${item.count || (item.expiredProducts?.length || 1)} Expired Products`,
      date: item.auditDate,
    }));

    const rawComplaints =
      complaintsSummary.overdueComplaints && complaintsSummary.overdueComplaints.length > 0
        ? complaintsSummary.overdueComplaints
        : complaintsSummary.recentComplaints || [];

    const complaintsList = rawComplaints
      .filter((c) => !['Resolved', 'Closed', 'Completed'].includes(c.status))
      .map((c) => {
        const isOverdue =
          (c.targetDate && new Date(c.targetDate) < new Date()) ||
          dayjs().diff(dayjs(c.createdAt || c.complaintDate), 'day') > 3;
        const outletName = c.outlet?.shopName || c.shop?.shopName || 'Outlet';
        return {
          ...c,
          alertType: 'complaint',
          title: outletName,
          complaintText: c.complaint,
          badge: isOverdue ? 'Overdue SLA' : c.status || 'Pending',
          isOverdue,
          date: c.targetDate || c.complaintDate || c.createdAt,
        };
      });

    return {
      expired: expiredList,
      complaints: complaintsList,
      all: [...expiredList, ...complaintsList],
    };
  }, [expiredOutlets, complaintsSummary]);

  const filteredAlertsData = useMemo(() => {
    let list = alertsData.all;
    if (statsModal.activeSubTab === 'expired') {
      list = alertsData.expired;
    } else if (statsModal.activeSubTab === 'complaints') {
      list = alertsData.complaints;
    }
    if (statsModal.searchQuery.trim()) {
      const q = statsModal.searchQuery.toLowerCase();
      list = list.filter(
        (item) =>
          (item.title || '').toLowerCase().includes(q) ||
          (item.shopName || '').toLowerCase().includes(q) ||
          (item.complaint || '').toLowerCase().includes(q) ||
          (item.complaintText || '').toLowerCase().includes(q) ||
          (item.remarks || '').toLowerCase().includes(q) ||
          (item.badge || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [alertsData, statsModal.activeSubTab, statsModal.searchQuery]);

  // 5. Lifecycle Data (Funnel Stages)
  const lifecycleData = useMemo(() => {
    const sourceList = allAuditsList.length > 0 ? allAuditsList : recentAudits;
    return sourceList.map((a) => {
      const normStatus = (a.status || 'pending').toLowerCase().replace(' ', '_');
      return {
        ...a,
        normStatus,
      };
    }).sort((a, b) => new Date(b.auditDate) - new Date(a.auditDate));
  }, [allAuditsList, recentAudits]);

  const filteredLifecycleData = useMemo(() => {
    let list = lifecycleData;
    if (statsModal.activeSubTab === 'approved') {
      list = list.filter((a) => a.normStatus === 'approved');
    } else if (statsModal.activeSubTab === 'completed') {
      list = list.filter((a) => a.normStatus === 'completed');
    } else if (statsModal.activeSubTab === 'pending_approval') {
      list = list.filter((a) => a.normStatus === 'pending_approval');
    } else if (statsModal.activeSubTab === 'in_progress') {
      list = list.filter((a) => a.normStatus === 'in_progress');
    } else if (statsModal.activeSubTab === 'pending') {
      list = list.filter((a) => a.normStatus === 'pending');
    }
    if (statsModal.searchQuery.trim()) {
      const q = statsModal.searchQuery.toLowerCase();
      list = list.filter(
        (a) =>
          (a.shop?.shopName || '').toLowerCase().includes(q) ||
          (a.shop?.district || '').toLowerCase().includes(q) ||
          (a.auditor?.name || '').toLowerCase().includes(q) ||
          (a.overallGrade || '').toLowerCase().includes(q) ||
          (a.normStatus || '').includes(q)
      );
    }
    return list;
  }, [lifecycleData, statsModal.activeSubTab, statsModal.searchQuery]);

  // Filtered Shops for Selected Audit Section Modal
  const filteredSectionShops = useMemo(() => {
    if (!selectedSectionForModal) return [];
    let list = [];

    if (sectionModalTab === 'missing') {
      list = [...(selectedSectionForModal.missingShops || [])];
    } else if (sectionModalTab === 'unaudited') {
      list = [...(selectedSectionForModal.unauditedShops || [])];
    } else {
      list = [...(selectedSectionForModal.shops || [])];

      // Fallback if shops array is empty: extract from allAuditsList
      if (list.length === 0 && allAuditsList.length > 0) {
        allAuditsList.forEach((a) => {
          const sec = (a.sections || []).find(
            (s) => s.sectionName === selectedSectionForModal.sectionName
          );
          if (sec && sec.percentage != null) {
            const pct = sec.percentage;
            let status = 'critical';
            if (pct >= 80) status = 'healthy';
            else if (pct >= 65) status = 'moderate';
            list.push({
              shopId: a.shop?._id || a.shop,
              shopName: a.shop?.shopName || 'Outlet',
              district: a.shop?.district || '—',
              taluk: a.shop?.taluk || '—',
              address: a.shop?.address || '—',
              phone: a.shop?.phone || '—',
              auditorName: a.auditor?.name || '—',
              auditId: a._id,
              auditDate: a.auditDate,
              percentage: pct,
              score: sec.score,
              maxScore: sec.maxScore,
              healthStatus: status,
            });
          }
        });
        list.sort((a, b) => (a.percentage || 0) - (b.percentage || 0));
      }

      if (sectionModalTab === 'critical') {
        list = list.filter((s) => s.healthStatus === 'critical' || (s.percentage != null && s.percentage < 65));
      } else if (sectionModalTab === 'moderate') {
        list = list.filter(
          (s) => s.healthStatus === 'moderate' || (s.percentage != null && s.percentage >= 65 && s.percentage < 80)
        );
      } else if (sectionModalTab === 'healthy') {
        list = list.filter((s) => s.healthStatus === 'healthy' || (s.percentage != null && s.percentage >= 80));
      }
    }

    if (sectionModalSearch.trim()) {
      const q = sectionModalSearch.toLowerCase();
      list = list.filter(
        (s) =>
          (s.shopName || '').toLowerCase().includes(q) ||
          (s.district || '').toLowerCase().includes(q) ||
          (s.taluk || '').toLowerCase().includes(q) ||
          (s.address || '').toLowerCase().includes(q) ||
          (s.auditorName || '').toLowerCase().includes(q) ||
          (s.reason || '').toLowerCase().includes(q)
      );
    }

    return list;
  }, [selectedSectionForModal, sectionModalTab, sectionModalSearch, allAuditsList]);

  // Process and group today's attendance by roles
  const attendanceRoleGroups = useMemo(() => {
    const list = attendanceSummary.todayAttendanceList || [];

    const getRoleKey = (item) => {
      const rawRole = (item.auditor?.role || 'employee').toLowerCase().trim();
      if (rawRole === 'auditor') return 'auditor';
      if (rawRole === 'super-admin' || rawRole === 'admin') return 'super-admin';
      return 'employee';
    };

    const auditors = list.filter((a) => getRoleKey(a) === 'auditor');
    const employees = list.filter((a) => getRoleKey(a) === 'employee');
    const admins = list.filter((a) => getRoleKey(a) === 'super-admin');

    const filteredList = list.filter((a) => {
      const matchesRole =
        attendanceRoleFilter === 'all' || getRoleKey(a) === attendanceRoleFilter;
      const query = attendanceSearchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        (a.auditor?.name && a.auditor.name.toLowerCase().includes(query)) ||
        (a.auditor?.designation && a.auditor.designation.toLowerCase().includes(query)) ||
        (a.auditor?.department && a.auditor.department.toLowerCase().includes(query));
      return matchesRole && matchesSearch;
    });

    return {
      all: list,
      filtered: filteredList,
      auditors,
      employees,
      admins,
      counts: {
        all: list.length,
        auditor: auditors.length,
        employee: employees.length,
        'super-admin': admins.length,
      },
    };
  }, [attendanceSummary.todayAttendanceList, attendanceRoleFilter, attendanceSearchQuery]);

  // Export Critical Shops CSV
  const handleExportCriticalShopsCSV = () => {
    const rows = [
      ['CHITRA COFFEE - CRITICAL OUTLETS LIST'],
      [`Generated On`, dayjs().format('YYYY-MM-DD HH:mm:ss')],
      [`Total Flagged Outlets`, filteredCriticalShops.length],
      [''],
      ['SHOP NAME', 'DISTRICT / ADDRESS', 'AVG RATING (/5)', 'GRADE', 'COMPLIANCE %', 'EXPIRED STOCK?', 'PRIMARY REASON'],
      ...filteredCriticalShops.map((s) => [
        s.shopName || '—',
        s.district || s.address || '—',
        s.averageRating !== null && s.averageRating !== undefined ? s.averageRating : '—',
        s.grade || '—',
        s.percentage !== null && s.percentage !== undefined ? `${s.percentage}%` : '—',
        s.hasExpiredStock ? `Yes (${s.expiredCount || 1} items)` : 'No',
        s.reason || (s.hasExpiredStock ? 'Expired Stock' : 'Low Score (<60%)')
      ])
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `CCB_Critical_Shops_${dayjs().format('YYYYMMDD_HHmmss')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export Stats Modal CSV
  const handleExportStatsCSV = () => {
    let title = 'CCB_Report';
    let headers = [];
    let rowsData = [];

    if (statsModal.type === 'coverage') {
      title = `CCB_Coverage_${statsModal.activeSubTab}`;
      headers = ['SHOP NAME', 'DISTRICT', 'TALUK', 'PHONE', 'AUDITED IN PERIOD', 'SCORE', 'GRADE'];
      rowsData = filteredCoverageData.map((s) => [
        `"${(s.shopName || '—').replace(/"/g, '""')}"`,
        `"${(s.district || '—').replace(/"/g, '""')}"`,
        `"${(s.taluk || '—').replace(/"/g, '""')}"`,
        `"${(s.phone || '—').replace(/"/g, '""')}"`,
        s.isAudited ? 'Yes' : 'No',
        s.rating != null ? s.rating : '—',
        s.grade || '—',
      ]);
    } else if (statsModal.type === 'quality') {
      title = `CCB_Quality_Index_${statsModal.activeSubTab}`;
      headers = ['SHOP NAME', 'DISTRICT', 'TALUK', 'AVG RATING', 'PERCENTAGE', 'GRADE', 'TIER'];
      rowsData = filteredQualityData.map((s) => [
        `"${(s.shopName || '—').replace(/"/g, '""')}"`,
        `"${(s.district || '—').replace(/"/g, '""')}"`,
        `"${(s.taluk || '—').replace(/"/g, '""')}"`,
        s.averageRating ?? '—',
        `${s.percentage || 0}%`,
        s.grade || '—',
        (s.tier || '—').toUpperCase(),
      ]);
    } else if (statsModal.type === 'duration') {
      title = `CCB_Audit_Duration_${statsModal.activeSubTab}`;
      headers = ['SHOP NAME', 'AUDITOR', 'DATE', 'IN TIME', 'OUT TIME', 'DURATION (MINS)', 'SLA COMPLIANT (<=45M)', 'GRADE'];
      rowsData = filteredDurationData.map((a) => [
        `"${(a.shop?.shopName || '—').replace(/"/g, '""')}"`,
        `"${(a.auditor?.name || '—').replace(/"/g, '""')}"`,
        dayjs(a.auditDate).format('YYYY-MM-DD'),
        a.inTime ? dayjs(a.inTime).format('HH:mm') : '—',
        a.outTime ? dayjs(a.outTime).format('HH:mm') : '—',
        a.calculatedDuration,
        a.withinSLA ? 'Yes' : 'No',
        a.overallGrade || '—',
      ]);
    } else if (statsModal.type === 'alerts') {
      title = `CCB_Urgent_Alerts_${statsModal.activeSubTab}`;
      headers = ['ALERT TYPE', 'SHOP / TITLE', 'DETAILS / BADGE', 'DATE'];
      rowsData = filteredAlertsData.map((item) => [
        item.alertType,
        `"${(item.title || '—').replace(/"/g, '""')}"`,
        `"${(item.badge || '—').replace(/"/g, '""')}"`,
        item.date ? dayjs(item.date).format('YYYY-MM-DD') : '—',
      ]);
    } else if (statsModal.type === 'lifecycle') {
      title = `CCB_Lifecycle_Audits_${statsModal.activeSubTab}`;
      headers = ['SHOP NAME', 'AUDITOR', 'STATUS', 'DATE', 'RATING', 'GRADE'];
      rowsData = filteredLifecycleData.map((a) => [
        `"${(a.shop?.shopName || '—').replace(/"/g, '""')}"`,
        `"${(a.auditor?.name || '—').replace(/"/g, '""')}"`,
        a.normStatus || '—',
        dayjs(a.auditDate).format('YYYY-MM-DD'),
        a.overallRating != null ? a.overallRating : '—',
        a.overallGrade || '—',
      ]);
    }

    const rows = [
      [`CHITRA COFFEE - ${title.toUpperCase().replace(/_/g, ' ')}`],
      [`Generated On`, dayjs().format('YYYY-MM-DD HH:mm:ss')],
      [`Total Count`, rowsData.length],
      [''],
      headers,
      ...rowsData,
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${title}_${dayjs().format('YYYYMMDD_HHmmss')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export Section Shops CSV
  const handleExportSectionShopsCSV = () => {
    if (!selectedSectionForModal) return;
    const secName = selectedSectionForModal.sectionName || 'Section';
    const rows = [
      [`CHITRA COFFEE - SECTION PERFORMANCE: ${secName.toUpperCase()}`],
      [`Generated On`, dayjs().format('YYYY-MM-DD HH:mm:ss')],
      [`Section Average Score`, `${selectedSectionForModal.avgPercentage}%`],
      [`Total Audited Outlets`, filteredSectionShops.length],
      [''],
      ['SHOP NAME', 'DISTRICT', 'TALUK', 'SECTION %', 'HEALTH STATUS', 'RAW SCORE', 'AUDITOR', 'AUDIT DATE'],
      ...filteredSectionShops.map((s) => [
        `"${(s.shopName || '—').replace(/"/g, '""')}"`,
        `"${(s.district || '—').replace(/"/g, '""')}"`,
        `"${(s.taluk || '—').replace(/"/g, '""')}"`,
        `${s.percentage != null ? s.percentage : 0}%`,
        (s.healthStatus || 'moderate').toUpperCase(),
        s.score != null && s.maxScore != null ? `${s.score} / ${s.maxScore}` : '—',
        `"${(s.auditorName || '—').replace(/"/g, '""')}"`,
        s.auditDate ? dayjs(s.auditDate).format('YYYY-MM-DD') : '—',
      ]),
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `CCB_Section_${secName.replace(/\s+/g, '_')}_Shops_${dayjs().format('YYYYMMDD')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filtered recent audits for Tab 2
  const filteredRecentAudits = useMemo(() => {
    if (!auditSearchQuery.trim()) return recentAudits;
    const q = auditSearchQuery.toLowerCase();
    return recentAudits.filter(
      (a) =>
        (a.shop?.shopName || '').toLowerCase().includes(q) ||
        (a.auditor?.name || '').toLowerCase().includes(q) ||
        (a.overallGrade || '').toLowerCase().includes(q)
    );
  }, [recentAudits, auditSearchQuery]);

  // Export Executive Brief CSV
  const handleExportReportCSV = () => {
    const rangeDisplay =
      dateRange === 'custom'
        ? `CUSTOM (${appliedCustomDates.startDate} to ${appliedCustomDates.endDate})`
        : dateRange.toUpperCase();
    const rangeSlug =
      dateRange === 'custom'
        ? `custom_${appliedCustomDates.startDate}_${appliedCustomDates.endDate}`
        : dateRange;

    const rows = [
      ['CHITRA COFFEE - EXECUTIVE OPERATIONS BRIEF'],
      [`Generated On`, dayjs().format('YYYY-MM-DD HH:mm:ss')],
      [`Selected Range`, rangeDisplay],
      [`Selected Route`, selectedRoute ? (routesList.find(r => r._id === selectedRoute)?.name || selectedRoute) : 'All Routes'],
      [''],
      ['KEY OPERATIONAL METRICS', 'VALUE', 'BENCHMARK / TARGET'],
      ['Total Network Outlets', shopCount, '—'],
      ['Unique Outlets Audited', uniqueShopsAudited, '—'],
      ['Cycle Network Coverage', `${coverageRate}%`, '90% Target'],
      ['Total Completed Audits', completedCount, '—'],
      ['Average Quality Score', `${avgScore} / 5 (${avgPercentage}%)`, '4.2 / 5 (84%)'],
      ['Audit Pass Rate (A+ & A)', `${passRate}% (${passCount} audits)`, '85% Target'],
      ['Critical Risk Rate (C & D)', `${criticalRiskRate}% (${criticalRiskCount} audits)`, '< 5% Max'],
      ['Average Audit Duration', `${avgDurationMinutes} mins`, '45 mins SLA'],
      ['Auditors Present Today', `${attendanceSummary.presentToday} / ${attendanceSummary.totalEmployees}`, '90% Target'],
      ['Overdue Complaints SLA', complaintsSummary.overdue || 0, '0 Tolerance'],
      ['Expired Inventory Outlets', expiredOutlets.length, '0 Tolerance'],
      [''],
      ['SECTION-WISE QUALITY COMPLIANCE'],
      ['Section Name', 'Average Compliance %', 'Status'],
      ...sectionPerformance.map((s) => [
        s.sectionName,
        `${s.avgPercentage}%`,
        s.avgPercentage >= 80 ? 'Healthy' : s.avgPercentage >= 65 ? 'Moderate' : 'Critical'
      ]),
      [''],
      ['ROUTE-WISE COVERAGE SNAPSHOT'],
      ['Route Name', 'Total Shops', 'Audited Shops', 'Coverage %'],
      ...routesList.map((r) => [
        r.name,
        r.shopsCount,
        r.auditedCount || 0,
        `${r.coverageRate || 0}%`
      ])
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `CCB_Executive_Brief_${rangeSlug}_${dayjs().format('YYYYMMDD')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const SkeletonCard = () => (
    <ContentLoader
      speed={2}
      width="100%"
      height={90}
      viewBox="0 0 400 90"
      backgroundColor="#f3f4f6"
      foregroundColor="#e5e7eb"
      className="p-3 rounded-lg shadow-xs border border-slate-100 bg-white"
    >
      <rect x="15" y="15" rx="6" ry="6" width="35" height="35" />
      <rect x="65" y="18" rx="4" ry="4" width="150" height="14" />
      <rect x="65" y="40" rx="4" ry="4" width="90" height="10" />
    </ContentLoader>
  );

  const renderAttendanceCard = (a, i) => {
    const rawRole = (a.auditor?.role || 'employee').toLowerCase().trim();
    let roleMeta = {
      label: 'Employee',
      badge: 'bg-amber-50 text-amber-700 border border-amber-200',
      avatarBg: 'bg-amber-100 text-amber-800',
    };
    if (rawRole === 'auditor') {
      roleMeta = {
        label: 'Auditor',
        badge: 'bg-blue-50 text-blue-700 border border-blue-200',
        avatarBg: 'bg-blue-100 text-blue-800',
      };
    } else if (rawRole === 'super-admin' || rawRole === 'admin') {
      roleMeta = {
        label: 'Admin',
        badge: 'bg-purple-50 text-purple-700 border border-purple-200',
        avatarBg: 'bg-purple-100 text-purple-800',
      };
    }

    const designationLine = [a.auditor?.designation, a.auditor?.department]
      .filter(Boolean)
      .join(' • ');

    return (
      <div
        key={a._id || i}
        className="p-2.5 rounded-lg border border-slate-200/80 bg-white hover:border-slate-300 hover:shadow-xs transition-all flex items-start gap-2.5"
      >
        {a.auditor?.profile ? (
          <img
            src={a.auditor.profile}
            alt=""
            className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0 mt-0.5"
          />
        ) : (
          <div
            className={`w-8 h-8 rounded-full ${roleMeta.avatarBg} font-semibold flex items-center justify-center text-xs shrink-0 mt-0.5`}
          >
            {a.auditor?.name?.charAt(0) || 'U'}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <p className="text-xs font-semibold text-slate-800 truncate" title={a.auditor?.name}>
              {a.auditor?.name || 'Staff Member'}
            </p>
            <span className={`text-[9px] font-medium px-1.5 py-0.2 rounded-xs shrink-0 ${roleMeta.badge}`}>
              {roleMeta.label}
            </span>
          </div>

          {designationLine && (
            <p className="text-[10px] text-slate-500 font-normal truncate mt-0.5" title={designationLine}>
              {designationLine}
            </p>
          )}

          <div className="flex items-center justify-between gap-1 mt-1.5 pt-1.5 border-t border-slate-100 text-[10px]">
            <span className="text-slate-400 font-normal flex items-center gap-1">
              <ClockIcon className="w-3 h-3 text-slate-400" />
              In: {a.checkIn?.time ? dayjs(a.checkIn.time).format('hh:mm A') : '—'}
            </span>
            <span
              className={`inline-flex items-center px-1.5 py-0.2 rounded-xs text-[9px] font-medium ${a.status === 'checked-out'
                  ? 'bg-slate-100 text-slate-700'
                  : 'bg-emerald-100 text-emerald-800'
                }`}
            >
              {a.status}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen poppins-regular text-slate-700 text-xs pb-10">

      {/* ── Top Header & Global PM Controls ── */}
      <div className="mb-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 bg-white p-3.5 rounded-lg border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-red-600 animate-pulse"></span>
            <span className="text-[10px] font-medium uppercase tracking-wider text-red-600">Operations Intelligence Cockpit</span>
            <span className="px-1.5 py-0.2 rounded bg-slate-100 text-[9px] font-medium text-slate-500 border border-slate-200">
              V2 Quality System
            </span>
          </div>
          <h1 className="text-lg sm:text-xl font-semibold text-slate-800 tracking-tight mt-0.5">
            Chitra Coffee Operations
          </h1>
          <p className="text-[11px] text-slate-400 mt-0.5 font-normal">
            Network quality governance, hygiene benchmark, franchise risk mitigation, and SLA tracking.
          </p>
        </div>

        {/* Global Action Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Route Filter Dropdown */}
          <div className="flex items-center bg-slate-100 rounded-md px-2.5 py-1.5 border border-slate-200 text-xs font-normal">
            <MapPinIcon className="w-3.5 h-3.5 text-slate-500 mr-1.5" />
            <select
              value={selectedRoute}
              onChange={(e) => setSelectedRoute(e.target.value)}
              className="bg-transparent text-slate-700 outline-none cursor-pointer pr-1 font-medium text-xs"
            >
              <option value="">All Field Routes ({routesList.length})</option>
              {routesList.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name} ({r.shopsCount} outlets • {r.coverageRate || 0}%)
                </option>
              ))}
            </select>
          </div>

          {/* Date Range Selector Pills */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-md border border-slate-200 text-xs font-normal">
            {[
              { id: 'today', label: 'Today' },
              { id: 'week', label: '7 Days' },
              { id: 'month', label: 'This Month' },
              { id: '30d', label: '30 Days' },
              { id: 'custom', label: 'Custom' },
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => handleRangeChange(p.id)}
                className={`px-2.5 py-1 rounded transition-all text-xs ${dateRange === p.id
                    ? 'bg-red-600 text-white shadow-xs font-medium'
                    : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Custom Date Range Picker Toolbar */}
          {dateRange === 'custom' && (
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-50 p-1 rounded-md border border-slate-200 text-xs">
              <div className="flex items-center gap-1 pl-1 text-slate-500">
                <CalendarIcon className="w-3.5 h-3.5 text-red-600" />
                <span className="text-[11px] font-medium text-slate-600">From</span>
              </div>
              <input
                type="date"
                value={customStartDate}
                max={customEndDate || undefined}
                onChange={(e) => setCustomStartDate(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleApplyCustomDates(e);
                }}
                className={`bg-white text-slate-700 text-xs px-2 py-1 rounded border outline-none font-medium transition-colors ${isCustomDateInvalid
                    ? 'border-rose-400 focus:ring-1 focus:ring-rose-500'
                    : 'border-slate-200 focus:ring-1 focus:ring-red-500'
                  }`}
                title="Start Date"
              />
              <span className="text-[11px] font-medium text-slate-400">To</span>
              <input
                type="date"
                value={customEndDate}
                min={customStartDate || undefined}
                onChange={(e) => setCustomEndDate(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleApplyCustomDates(e);
                }}
                className={`bg-white text-slate-700 text-xs px-2 py-1 rounded border outline-none font-medium transition-colors ${isCustomDateInvalid
                    ? 'border-rose-400 focus:ring-1 focus:ring-rose-500'
                    : 'border-slate-200 focus:ring-1 focus:ring-red-500'
                  }`}
                title="End Date"
              />
              <button
                type="button"
                onClick={handleApplyCustomDates}
                disabled={!customStartDate || !customEndDate || isCustomDateInvalid}
                className={`px-2.5 py-1 text-white text-xs font-medium rounded shadow-xs transition-all flex items-center gap-1 ${hasUnappliedCustomChanges
                    ? 'bg-red-600 hover:bg-red-700 ring-2 ring-red-400 ring-offset-1 animate-pulse'
                    : 'bg-red-600 hover:bg-red-700 disabled:bg-slate-300 disabled:cursor-not-allowed'
                  }`}
                title="Apply Custom Date Filter"
              >
                <span>Apply</span>
              </button>

              {isCustomDateInvalid ? (
                <span className="text-[10px] text-rose-600 font-medium px-1 flex items-center gap-0.5">
                  <ExclamationCircleIcon className="w-3 h-3 text-rose-500" />
                  Invalid range
                </span>
              ) : (
                appliedCustomDates.startDate && appliedCustomDates.endDate && (
                  <span className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium text-slate-500">
                    ({dayjs(appliedCustomDates.startDate).format('DD MMM')} – {dayjs(appliedCustomDates.endDate).format('DD MMM')})
                  </span>
                )
              )}
            </div>
          )}

          {/* Restore / Toggle Feed if closed or partially dismissed */}
          {(isFeedClosed || dismissedInsightIds.length > 0) && pmInsights.length > 0 && (
            <button
              onClick={() => {
                setIsFeedClosed(false);
                setDismissedInsightIds([]);
              }}
              title="Show Actionable Operations Intelligence Feed"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-red-600 transition-colors shadow-xs text-xs font-medium"
            >
              <SparklesIcon className="w-3.5 h-3.5 text-red-600" />
              <span className="hidden sm:inline">Show Insights</span>
              <span className="text-[10px] font-medium bg-red-50 text-red-700 px-1.5 py-0.2 rounded-full border border-red-100">
                {pmInsights.length}
              </span>
            </button>
          )}

          {/* Export Executive Brief CSV Button */}
          <button
            onClick={handleExportReportCSV}
            title="Export Executive Operations Brief (CSV)"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-900 text-white text-xs font-medium transition-colors shadow-xs"
          >
            <ArrowDownTrayIcon className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Export Brief</span>
          </button>

          {/* Quick Refresh */}
          <button
            onClick={handleRefresh}
            title="Refresh Data"
            className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-red-600 transition-colors bg-white shadow-xs"
          >
            <ArrowPathIcon className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-red-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* ── Smart Automated Product Manager Insights Ribbon ── */}
      {!isFeedClosed && visibleInsights.length > 0 && (
        <div className="mb-4 bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs relative">
          <div className="flex items-center justify-between mb-2.5 border-b border-slate-100 pb-2">
            <div className="flex items-center gap-1.5">
              <span className="p-1 rounded bg-red-50 text-red-600">
                <SparklesIcon className="w-3.5 h-3.5" />
              </span>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-800">
                Actionable Operations Intelligence Feed
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-medium text-red-700 bg-red-50 border border-red-100 px-2 py-0.5 rounded-full">
                {visibleInsights.length} Recommendations
              </span>
              <button
                type="button"
                onClick={() => setIsFeedClosed(true)}
                title="Dismiss Intelligence Feed"
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                aria-label="Close feed"
              >
                <XMarkIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {visibleInsights.map((insight) => {
              const isCrit = insight.severity === 'critical';
              const isWarn = insight.severity === 'warning';
              const isPos = insight.severity === 'positive';

              const cardStyle = isCrit
                ? 'bg-rose-50/40 border-rose-200/80 hover:bg-rose-50/70 hover:border-rose-300'
                : isWarn
                  ? 'bg-amber-50/40 border-amber-200/80 hover:bg-amber-50/70 hover:border-amber-300'
                  : isPos
                    ? 'bg-emerald-50/40 border-emerald-200/80 hover:bg-emerald-50/70 hover:border-emerald-300'
                    : 'bg-blue-50/40 border-blue-200/80 hover:bg-blue-50/70 hover:border-blue-300';

              const badgeStyle = isCrit
                ? 'bg-rose-100 text-rose-800 border border-rose-200/70'
                : isWarn
                  ? 'bg-amber-100 text-amber-800 border border-amber-200/70'
                  : isPos
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200/70'
                    : 'bg-blue-100 text-blue-800 border border-blue-200/70';

              const p1BadgeStyle = isCrit
                ? 'text-rose-600 border-rose-200/60 bg-white/90'
                : isWarn
                  ? 'text-amber-700 border-amber-200/60 bg-white/90'
                  : isPos
                    ? 'text-emerald-700 border-emerald-200/60 bg-white/90'
                    : 'text-blue-700 border-blue-200/60 bg-white/90';

              const footerDividerStyle = isCrit
                ? 'border-rose-100'
                : isWarn
                  ? 'border-amber-100'
                  : isPos
                    ? 'border-emerald-100'
                    : 'border-blue-100';

              const actionStyle = isCrit
                ? 'text-red-600 hover:text-red-700'
                : isWarn
                  ? 'text-amber-700 hover:text-amber-800'
                  : isPos
                    ? 'text-emerald-700 hover:text-emerald-800'
                    : 'text-blue-600 hover:text-blue-700';

              return (
                <div
                  key={insight.id}
                  onClick={() => {
                    if (insight.targetTab) setActiveTab(insight.targetTab);
                  }}
                  className={`p-3 rounded-lg border transition-all flex flex-col justify-between shadow-xs hover:shadow-sm cursor-pointer group ${cardStyle}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1.5">
                      <span className={`text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded ${badgeStyle}`}>
                        {insight.category}
                      </span>
                      <div className="flex items-center gap-1">
                        <span className={`text-[9px] font-mono font-medium px-1.5 py-0.2 rounded border ${p1BadgeStyle}`}>
                          P1
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDismissedInsightIds((prev) => [...prev, insight.id]);
                          }}
                          title="Dismiss recommendation"
                          className="text-slate-400 hover:text-slate-700 p-0.5 rounded hover:bg-black/5 transition-colors"
                        >
                          <XMarkIcon className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <h4 className="text-[11px] font-semibold text-slate-800 mt-1.5 leading-snug">
                      {insight.title}
                    </h4>
                    <p className="text-[10px] text-slate-500 mt-1 line-clamp-2 leading-relaxed font-normal">
                      {insight.description}
                    </p>
                  </div>

                  <div className={`mt-2.5 pt-2 border-t flex items-center justify-between ${footerDividerStyle}`}>
                    <span className="text-[9px] font-medium text-slate-400">Impact: High</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (insight.targetTab) setActiveTab(insight.targetTab);
                      }}
                      className={`text-[10px] font-semibold flex items-center gap-0.5 transition-colors ${actionStyle}`}
                    >
                      {insight.actionText}
                      <ChevronRightIcon className="w-2.5 h-2.5 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Multi-Domain Navigation Tabs ── */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 mb-4 border-b border-slate-200 custom-scrollbar">
        {[
          { id: 'overview', label: 'Executive Overview', icon: FaChartBar },
          { id: 'quality', label: 'Audits & Quality (V2)', icon: FaCoffee },
          {
            id: 'compliance',
            label: 'Shop Compliance & Risks',
            icon: FaShieldAlt,
            badge: totalUrgentAlerts > 0 ? totalUrgentAlerts : null,
            badgeColor: 'bg-rose-100 text-rose-800'
          },
          { id: 'routes', label: 'Route Coverage & Network', icon: FaRoute },
          { id: 'workforce', label: 'Workforce & Field SLA', icon: UserGroupIcon },
          {
            id: 'complaints',
            label: 'Complaints, CAPA & SLA',
            icon: ChatBubbleLeftRightIcon,
            badge: (complaintsSummary.overdue || complaintsSummary.pending) > 0 ? (complaintsSummary.overdue || complaintsSummary.pending) : null,
            badgeColor: 'bg-amber-100 text-amber-800'
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium text-xs whitespace-nowrap transition-all duration-200 border ${isActive
                  ? 'bg-gradient-to-r from-red-600 to-red-700 text-white shadow-xs border-red-600'
                  : 'bg-white text-slate-600 hover:text-slate-900 border-slate-200 hover:bg-slate-50 shadow-xs'
                }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`ml-1 px-1.5 py-0.2 rounded-full text-[9px] font-medium ${isActive ? 'bg-white text-red-600' : (tab.badgeColor || 'bg-red-100 text-red-700')
                    }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════════
          TAB 1: EXECUTIVE OVERVIEW
      ══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          {/* Top KPI Cards Row with Target Benchmarks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {isLoading ? (
              <>
                <SkeletonCard />
                <SkeletonCard />
                <SkeletonCard />
                <SkeletonCard />
                <SkeletonCard />
              </>
            ) : (
              <>
                {/* 1. Cycle Coverage & Audits */}
                <div
                  onClick={() => openStatsModal('coverage', 'all')}
                  className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md hover:border-red-300 transition-all relative overflow-hidden group cursor-pointer"
                  title="Click to view network outlets & audit coverage breakdown"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">Network Coverage</span>
                    <span className="p-1.5 rounded-md bg-red-50 text-red-600 group-hover:bg-red-600 group-hover:text-white transition-colors">
                      <ClipboardDocumentCheckIcon className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="mt-1">
                    <div className="flex items-baseline gap-1">
                      <h3 className="text-xl sm:text-2xl font-semibold text-slate-800">{coverageRate}%</h3>
                      <span className="text-[10px] text-slate-400 font-normal">({uniqueShopsAudited}/{shopCount})</span>
                    </div>
                    {/* Micro Progress Bar */}
                    <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
                      <div
                        style={{ width: `${Math.min(coverageRate, 100)}%` }}
                        className={`h-full ${coverageRate >= 85 ? 'bg-emerald-500' : coverageRate >= 65 ? 'bg-amber-500' : 'bg-red-500'}`}
                      ></div>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1 flex items-center justify-between font-normal">
                      <span>Target: <span className="font-medium text-slate-600">90%</span></span>
                      <span className="text-red-600 font-medium group-hover:underline">View Outlets &rarr;</span>
                    </p>
                  </div>
                </div>

                {/* 2. Quality Score & Pass Rate */}
                <div
                  onClick={() => openStatsModal('quality', 'all')}
                  className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md hover:border-amber-300 transition-all relative overflow-hidden group cursor-pointer"
                  title="Click to view all outlet quality ratings & score breakdown"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">Quality Index</span>
                    <span className="p-1.5 rounded-md bg-amber-50 text-amber-600 group-hover:bg-amber-500 group-hover:text-white transition-colors">
                      <FaStar className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="mt-1">
                    <div className="flex items-baseline gap-1">
                      <h3 className="text-xl sm:text-2xl font-semibold text-slate-800">{avgScore}</h3>
                      <span className="text-xs text-slate-400 font-normal">/ 5</span>
                      <span className="ml-1 text-[10px] font-medium text-amber-700 bg-amber-50 px-1 py-0.2 rounded">
                        {avgPercentage}%
                      </span>
                    </div>
                    {/* Micro Progress Bar */}
                    <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
                      <div
                        style={{ width: `${passRate}%` }}
                        className={`h-full ${passRate >= 80 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                      ></div>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1 flex items-center justify-between font-normal">
                      <span>Pass: <span className="font-medium text-emerald-600">{passRate}%</span></span>
                      <span className="text-amber-700 font-medium group-hover:underline">View Ratings &rarr;</span>
                    </p>
                  </div>
                </div>

                {/* 3. Critical Non-Compliance Risk */}
                <div
                  onClick={() => {
                    setCriticalFilterTab('score');
                    setIsCriticalModalOpen(true);
                  }}
                  className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-sm hover:border-rose-300 transition-all relative overflow-hidden group cursor-pointer"
                  title="Click to view critical shop list popup"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">Critical Risk (C/D)</span>
                    <span className="p-1.5 rounded-md bg-rose-50 text-rose-600 group-hover:bg-rose-600 group-hover:text-white transition-colors">
                      <FaExclamationTriangle className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="mt-1">
                    <div className="flex items-baseline gap-1">
                      <h3 className="text-xl sm:text-2xl font-semibold text-rose-600">{criticalRiskCount}</h3>
                      <span className="text-[10px] text-rose-500 font-normal">({criticalRiskRate}% fail)</span>
                    </div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
                      <div
                        style={{ width: `${Math.min(criticalRiskRate * 3, 100)}%` }}
                        className="h-full bg-rose-500"
                      ></div>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1 flex items-center justify-between font-normal">
                      <span>{healthSegments.critical} outlets scoring &lt; 60%</span>
                      <span className="text-rose-600 font-medium group-hover:underline">View List &rarr;</span>
                    </p>
                  </div>
                </div>

                {/* 4. Field Audit Duration SLA */}
                <div
                  onClick={() => openStatsModal('duration', 'all')}
                  className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md hover:border-indigo-300 transition-all relative overflow-hidden group cursor-pointer"
                  title="Click to view field audit duration details & SLA compliance"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">Avg Audit Duration</span>
                    <span className="p-1.5 rounded-md bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      <ClockIcon className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="mt-1">
                    <div className="flex items-baseline gap-1">
                      <h3 className="text-xl sm:text-2xl font-semibold text-slate-800">{avgDurationMinutes || 42}</h3>
                      <span className="text-[10px] text-slate-400 font-normal">mins / audit</span>
                    </div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
                      <div
                        style={{ width: `${Math.min(((avgDurationMinutes || 42) / 60) * 100, 100)}%` }}
                        className="h-full bg-indigo-500"
                      ></div>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1 flex items-center justify-between font-normal">
                      <span>SLA: <span className="font-medium text-slate-600">45m</span></span>
                      <span className="text-indigo-600 font-medium group-hover:underline">View Audits &rarr;</span>
                    </p>
                  </div>
                </div>

                {/* 5. Immediate Risk Interventions */}
                <div
                  onClick={() => openStatsModal('alerts', 'all')}
                  className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs hover:shadow-md hover:border-purple-300 transition-all relative overflow-hidden group cursor-pointer"
                  title="Click to view all urgent alerts, expired stock & overdue complaints"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">Urgent Alerts</span>
                    <span className="p-1.5 rounded-md bg-purple-50 text-purple-600 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                      <FaStoreSlash className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="mt-1">
                    <h3 className="text-xl sm:text-2xl font-semibold text-purple-700">{totalUrgentAlerts}</h3>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
                      <div
                        style={{ width: `${Math.min(totalUrgentAlerts * 10, 100)}%` }}
                        className="h-full bg-purple-500"
                      ></div>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1 flex items-center justify-between font-normal">
                      <span className="truncate">{expiredOutlets.length} Expired • {complaintsSummary.overdue || 0} SLA</span>
                      <span className="text-purple-600 font-medium group-hover:underline shrink-0">View Alerts &rarr;</span>
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Franchise Network Health Matrix (PM Segmentation) */}
          <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2.5 border-b pb-2 border-slate-100 gap-1.5">
              <div>
                <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckBadgeIcon className="w-4 h-4 text-red-600" /> Franchise Outlet Health Segmentation
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5 font-normal">
                  Portfolio risk distribution based on latest completed operational audits
                </p>
              </div>
              <span className="text-[11px] font-normal text-slate-500">
                Total Rated: <span className="font-semibold text-slate-700">{topShops.length + leastShops.length > 0 ? (healthSegments.pinnacle + healthSegments.healthy + healthSegments.watchlist + healthSegments.critical) : 0} Outlets</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {/* Pinnacle */}
              <div
                onClick={() => openStatsModal('quality', 'pinnacle')}
                className="p-2.5 rounded-md bg-emerald-50/60 border border-emerald-200 flex items-center justify-between cursor-pointer hover:bg-emerald-100/70 hover:border-emerald-300 transition-all group"
                title="Click to view Pinnacle tier outlets"
              >
                <div>
                  <span className="text-[10px] font-medium uppercase tracking-wider text-emerald-800">Pinnacle Tier</span>
                  <h4 className="text-base font-semibold text-emerald-950 mt-0.5">{healthSegments.pinnacle} Outlets</h4>
                  <p className="text-[9px] text-emerald-700 mt-0.5 font-normal flex items-center gap-1">
                    <span>Score &ge; 4.5 / 5 (90%+)</span>
                    <span className="font-semibold underline group-hover:text-emerald-950">View List &rarr;</span>
                  </p>
                </div>
                <span className="w-6 h-6 rounded-full bg-emerald-200 text-emerald-900 font-medium flex items-center justify-center text-[10px] group-hover:scale-105 transition-transform">
                  A+
                </span>
              </div>

              {/* Healthy */}
              <div
                onClick={() => openStatsModal('quality', 'healthy')}
                className="p-2.5 rounded-md bg-teal-50/60 border border-teal-200 flex items-center justify-between cursor-pointer hover:bg-teal-100/70 hover:border-teal-300 transition-all group"
                title="Click to view Healthy standard outlets"
              >
                <div>
                  <span className="text-[10px] font-medium uppercase tracking-wider text-teal-800">Healthy Standard</span>
                  <h4 className="text-base font-semibold text-teal-950 mt-0.5">{healthSegments.healthy} Outlets</h4>
                  <p className="text-[9px] text-teal-700 mt-0.5 font-normal flex items-center gap-1">
                    <span>Score 3.75 - 4.4 / 5 (75-89%)</span>
                    <span className="font-semibold underline group-hover:text-teal-950">View List &rarr;</span>
                  </p>
                </div>
                <span className="w-6 h-6 rounded-full bg-teal-200 text-teal-900 font-medium flex items-center justify-center text-[10px] group-hover:scale-105 transition-transform">
                  A
                </span>
              </div>

              {/* Watchlist */}
              <div
                onClick={() => openStatsModal('quality', 'watchlist')}
                className="p-2.5 rounded-md bg-amber-50/60 border border-amber-200 flex items-center justify-between cursor-pointer hover:bg-amber-100/70 hover:border-amber-300 transition-all group"
                title="Click to view Watchlist tier outlets"
              >
                <div>
                  <span className="text-[10px] font-medium uppercase tracking-wider text-amber-800">Watchlist Tier</span>
                  <h4 className="text-base font-semibold text-amber-950 mt-0.5">{healthSegments.watchlist} Outlets</h4>
                  <p className="text-[9px] text-amber-700 mt-0.5 font-normal flex items-center gap-1">
                    <span>Score 3.0 - 3.7 / 5 (60-74%)</span>
                    <span className="font-semibold underline group-hover:text-amber-950">View List &rarr;</span>
                  </p>
                </div>
                <span className="w-6 h-6 rounded-full bg-amber-200 text-amber-900 font-medium flex items-center justify-center text-[10px] group-hover:scale-105 transition-transform">
                  B
                </span>
              </div>

              {/* Critical Intervention */}
              <div
                onClick={() => {
                  setCriticalFilterTab('score');
                  setIsCriticalModalOpen(true);
                }}
                className="p-2.5 rounded-md bg-rose-50/60 border border-rose-200 flex items-center justify-between cursor-pointer hover:bg-rose-100/70 hover:border-rose-300 transition-all group"
                title="Click to view critical shop list popup"
              >
                <div>
                  <span className="text-[10px] font-medium uppercase tracking-wider text-rose-800">Critical Action</span>
                  <h4 className="text-base font-semibold text-rose-950 mt-0.5">{healthSegments.critical} Outlets</h4>
                  <p className="text-[9px] text-rose-700 mt-0.5 font-normal flex items-center gap-1">
                    <span>Score &lt; 3.0 / 5 (&lt;60%)</span>
                    <span className="font-semibold underline group-hover:text-rose-950">View List &rarr;</span>
                  </p>
                </div>
                <span className="w-6 h-6 rounded-full bg-rose-200 text-rose-900 font-medium flex items-center justify-center text-[10px] group-hover:scale-105 transition-transform">
                  C/D
                </span>
              </div>
            </div>
          </div>

          {/* Audit Operational Funnel Pipeline */}
          <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2 gap-1.5">
              <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <FaTasks className="text-red-600" /> Audit Lifecycle & Pipeline Velocity
              </h2>
              <span className="text-[11px] text-slate-400 font-normal">
                Total Tracked In Period: <span className="font-medium text-slate-700">{auditsCount} Audits</span>
              </span>
            </div>

            {/* Progress Bar Container */}
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex gap-0.5">
              <div
                onClick={() => openStatsModal('lifecycle', 'approved')}
                style={{ width: `${auditsCount > 0 ? (approvedCount / auditsCount) * 100 : 0}%` }}
                className="bg-cyan-500 h-full transition-all duration-500 cursor-pointer hover:opacity-85"
                title={`Approved: ${approvedCount} (Click to view)`}
              ></div>
              <div
                onClick={() => openStatsModal('lifecycle', 'completed')}
                style={{ width: `${auditsCount > 0 ? (completedCount / auditsCount) * 100 : 0}%` }}
                className="bg-emerald-500 h-full transition-all duration-500 cursor-pointer hover:opacity-85"
                title={`Completed: ${completedCount} (Click to view)`}
              ></div>
              <div
                onClick={() => openStatsModal('lifecycle', 'pending_approval')}
                style={{ width: `${auditsCount > 0 ? (pendingApprovalCount / auditsCount) * 100 : 0}%` }}
                className="bg-purple-500 h-full transition-all duration-500 cursor-pointer hover:opacity-85"
                title={`Pending Approval: ${pendingApprovalCount} (Click to view)`}
              ></div>
              <div
                onClick={() => openStatsModal('lifecycle', 'in_progress')}
                style={{ width: `${auditsCount > 0 ? (inProgressCount / auditsCount) * 100 : 0}%` }}
                className="bg-blue-500 h-full transition-all duration-500 cursor-pointer hover:opacity-85"
                title={`In Progress: ${inProgressCount} (Click to view)`}
              ></div>
              <div
                onClick={() => openStatsModal('lifecycle', 'pending')}
                style={{ width: `${auditsCount > 0 ? (pendingCount / auditsCount) * 100 : 0}%` }}
                className="bg-amber-500 h-full transition-all duration-500 cursor-pointer hover:opacity-85"
                title={`Pending Scheduled: ${pendingCount} (Click to view)`}
              ></div>
            </div>

            {/* Pipeline Legend */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-2.5 pt-2 border-t border-slate-100 text-center">
              <div
                onClick={() => openStatsModal('lifecycle', 'approved')}
                className="cursor-pointer hover:bg-slate-50 p-1.5 rounded-md transition-colors group"
                title="Click to view Approved audits"
              >
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-cyan-500 mr-1"></span>
                <span className="text-[11px] font-medium text-slate-700 group-hover:text-cyan-700">Approved ({approvedCount})</span>
                <p className="text-[9px] text-slate-400 mt-0.5 font-normal group-hover:text-slate-600">Admin Verified &rarr;</p>
              </div>
              <div
                onClick={() => openStatsModal('lifecycle', 'completed')}
                className="cursor-pointer hover:bg-slate-50 p-1.5 rounded-md transition-colors group"
                title="Click to view Completed audits"
              >
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1"></span>
                <span className="text-[11px] font-medium text-slate-700 group-hover:text-emerald-700">Completed ({completedCount})</span>
                <p className="text-[9px] text-slate-400 mt-0.5 font-normal group-hover:text-slate-600">
                  {auditsCount > 0 ? Math.round((completedCount / auditsCount) * 100) : 0}% of cycle &rarr;
                </p>
              </div>
              <div
                onClick={() => openStatsModal('lifecycle', 'pending_approval')}
                className="cursor-pointer hover:bg-slate-50 p-1.5 rounded-md transition-colors group"
                title="Click to view Pending Approval audits"
              >
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-purple-500 mr-1"></span>
                <span className="text-[11px] font-medium text-slate-700 group-hover:text-purple-700">Pending Approval ({pendingApprovalCount})</span>
                <p className="text-[9px] text-slate-400 mt-0.5 font-normal group-hover:text-slate-600">Requires Sign-off &rarr;</p>
              </div>
              <div
                onClick={() => openStatsModal('lifecycle', 'in_progress')}
                className="cursor-pointer hover:bg-slate-50 p-1.5 rounded-md transition-colors group"
                title="Click to view In Progress audits"
              >
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-blue-500 mr-1"></span>
                <span className="text-[11px] font-medium text-slate-700 group-hover:text-blue-700">In Progress ({inProgressCount})</span>
                <p className="text-[9px] text-slate-400 mt-0.5 font-normal group-hover:text-slate-600">Field active &rarr;</p>
              </div>
              <div
                onClick={() => openStatsModal('lifecycle', 'pending')}
                className="cursor-pointer hover:bg-slate-50 p-1.5 rounded-md transition-colors group"
                title="Click to view Scheduled/Pending audits"
              >
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-500 mr-1"></span>
                <span className="text-[11px] font-medium text-slate-700 group-hover:text-amber-700">Scheduled / Pending ({pendingCount})</span>
                <p className="text-[9px] text-slate-400 mt-0.5 font-normal group-hover:text-slate-600">Awaiting visit &rarr;</p>
              </div>
            </div>
          </div>

          {/* Operational Trend & Top Performers Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Audit Trends Area/Line Chart (2 Cols) */}
            <div className="lg:col-span-2 bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between mb-2.5 border-b pb-2 border-slate-100">
                <div className="flex items-center gap-1.5">
                  <ArrowTrendingUpIcon className="w-3.5 h-3.5 text-red-600" />
                  <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
                    Daily Audit Volume & Quality Score Trends
                  </h2>
                </div>
                <span className="text-[10px] text-slate-400 font-normal">Continuous Monitoring</span>
              </div>

              {auditTrend.length > 0 ? (
                <div className="h-52 w-full">
                  <Line
                    data={{
                      labels: auditTrend.map((t) => dayjs(t._id).format('DD MMM')),
                      datasets: [
                        {
                          label: 'Completed Audits',
                          data: auditTrend.map((t) => t.completed || 0),
                          borderColor: '#b91c1c',
                          backgroundColor: 'rgba(185, 28, 28, 0.10)',
                          fill: true,
                          tension: 0.35,
                          yAxisID: 'y',
                        },
                        {
                          label: 'Avg Score (Rating / 5)',
                          data: auditTrend.map((t) => t.avgRating ? Number(t.avgRating.toFixed(1)) : null),
                          borderColor: '#d97706',
                          backgroundColor: '#d97706',
                          borderDash: [4, 4],
                          tension: 0.35,
                          yAxisID: 'y1',
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        legend: { position: 'top', labels: { boxWidth: 8, font: { size: 9, weight: 'normal' } } },
                      },
                      scales: {
                        y: {
                          beginAtZero: true,
                          title: { display: true, text: 'Audits', font: { size: 9, weight: 'normal' } },
                          ticks: { font: { size: 9 } }
                        },
                        y1: {
                          position: 'right',
                          min: 0,
                          max: 5,
                          grid: { drawOnChartArea: false },
                          title: { display: true, text: 'Score', font: { size: 9, weight: 'normal' } },
                          ticks: { font: { size: 9 } }
                        },
                        x: {
                          ticks: { font: { size: 9 } }
                        }
                      },
                    }}
                  />
                </div>
              ) : (
                <div className="h-52 flex items-center justify-center text-slate-400 text-xs font-normal">
                  No trend data available for selected period.
                </div>
              )}
            </div>

            {/* Quick Expiry & Compliance Radar (1 Col) */}
            <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2.5 border-b pb-2 border-slate-100">
                  <div className="flex items-center gap-1.5">
                    <FaStoreSlash className="w-3.5 h-3.5 text-purple-600" />
                    <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
                      Expired Stock Incidents
                    </h2>
                  </div>
                  <span className="text-[10px] bg-purple-100 text-purple-800 px-2 py-0.2 rounded-full font-medium">
                    {expiredOutlets.length} Flagged
                  </span>
                </div>

                {expiredOutlets.length > 0 ? (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
                    {expiredOutlets.slice(0, 5).map((shop, i) => (
                      <div
                        key={i}
                        onClick={() => setExpiredModal({ isOpen: true, shopData: shop })}
                        className="p-2 bg-purple-50/40 hover:bg-purple-50 border border-purple-100 rounded-md cursor-pointer transition-colors flex items-center justify-between"
                      >
                        <div className="min-w-0 pr-1.5">
                          <p className="text-xs font-medium text-slate-800 truncate">{shop.shopName}</p>
                          <p className="text-[9px] text-slate-400 mt-0.5 font-normal">
                            {dayjs(shop.auditDate).format('DD MMM YYYY')}
                          </p>
                        </div>
                        <span className="text-[9px] font-medium px-1.5 py-0.2 rounded bg-purple-200 text-purple-900 whitespace-nowrap">
                          {shop.count || 1} Items
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-5 text-center text-slate-400 text-xs font-normal">
                    <CheckCircleIcon className="w-6 h-6 text-emerald-500 mx-auto mb-1 opacity-80" />
                    <p className="text-[11px]">No expired stock detected in recent audits.</p>
                  </div>
                )}
              </div>

              <button
                onClick={() => setActiveTab('compliance')}
                className="mt-3 w-full py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-medium rounded-md border border-slate-200 flex items-center justify-center gap-1 transition-colors"
              >
                Inspect All Compliance Risks <ChevronRightIcon className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Franchise Ranking: Top vs Bottom */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Top Rating Shops */}
            <div className="bg-white border border-slate-200 rounded-lg shadow-xs p-3.5">
              <div className="flex items-center justify-between mb-2.5 border-b border-slate-100 pb-2">
                <div className="flex items-center gap-1.5">
                  <FaSortAmountUp className="text-emerald-500 w-3 h-3" />
                  <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
                    Top Performing Outlets
                  </h2>
                </div>
                <span className="text-[10px] text-emerald-700 font-medium bg-emerald-50 px-2 py-0.2 rounded-full">
                  Leaderboard
                </span>
              </div>

              {topShops.length > 0 ? (
                <div className="space-y-1.5">
                  {topShops.map((s, idx) => (
                    <div
                      key={s._id}
                      className="flex items-center justify-between p-2 rounded-md bg-slate-50 hover:bg-emerald-50/40 border border-slate-100 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-800 text-[9px] font-medium flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span className="text-xs font-normal text-slate-700 truncate max-w-[180px] sm:max-w-xs">
                          {s.shopName}
                        </span>
                      </div>
                      <span className="flex items-center gap-1 text-[10px] font-medium text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200/60">
                        <FaStar className="text-amber-500 w-2.5 h-2.5" /> {s.averageRating}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 p-3 text-center font-normal">No completed audits recorded for this period.</p>
              )}
            </div>

            {/* Least Rating Shops */}
            <div className="bg-white border border-slate-200 rounded-lg shadow-xs p-3.5">
              <div className="flex items-center justify-between mb-2.5 border-b border-slate-100 pb-2">
                <div className="flex items-center gap-1.5">
                  <FaSortAmountDown className="text-rose-500 w-3 h-3" />
                  <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
                    Needs Attention (Lowest Rated)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCriticalFilterTab('score');
                    setIsCriticalModalOpen(true);
                  }}
                  className="text-[10px] text-rose-700 hover:text-rose-900 font-medium bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2 py-0.5 rounded-full transition-colors flex items-center gap-1 cursor-pointer"
                  title="Click to view critical shop list popup"
                >
                  <span>Priority Action</span>
                  <ChevronRightIcon className="w-2.5 h-2.5" />
                </button>
              </div>

              {leastShops.length > 0 ? (
                <div className="space-y-1.5">
                  {leastShops.map((s, idx) => (
                    <div
                      key={s._id}
                      className="flex items-center justify-between p-2 rounded-md bg-slate-50 hover:bg-rose-50/40 border border-slate-100 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-4 h-4 rounded-full bg-rose-100 text-rose-800 text-[9px] font-medium flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span className="text-xs font-normal text-slate-700 truncate max-w-[180px] sm:max-w-xs">
                          {s.shopName}
                        </span>
                      </div>
                      <span className="flex items-center gap-1 text-[10px] font-medium text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200/60">
                        <FaStar className="text-amber-500 w-2.5 h-2.5" /> {s.averageRating}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 p-3 text-center font-normal">No low-rated shops in this period.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════════
          TAB 2: AUDITS & QUALITY ANALYTICS (V2)
      ══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'quality' && (
        <div className="space-y-4">
          {/* Top Grade Distribution & Section Breakdown Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Grade Breakdown Donut Chart (1 Col) */}
            <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2.5 border-b border-slate-100 pb-2">
                  <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <FaMedal className="text-amber-500 w-3.5 h-3.5" /> Quality Grade Distribution
                  </h2>
                  <span className="text-[10px] text-slate-400 font-normal">Completed Audits</span>
                </div>

                <div className="h-44 relative flex items-center justify-center">
                  <Doughnut
                    data={{
                      labels: ['A+ (90%+)', 'A (75-89%)', 'B (60-74%)', 'C (40-59%)', 'D (<40%)'],
                      datasets: [
                        {
                          data: [
                            gradeDistribution['A+'] || 0,
                            gradeDistribution['A'] || 0,
                            gradeDistribution['B'] || 0,
                            gradeDistribution['C'] || 0,
                            gradeDistribution['D'] || 0,
                          ],
                          backgroundColor: ['#059669', '#10b981', '#3b82f6', '#f59e0b', '#ef4444'],
                          borderWidth: 2,
                          borderColor: '#ffffff',
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        legend: { position: 'bottom', labels: { boxWidth: 8, font: { size: 9, weight: 'normal' } } },
                      },
                      cutout: '68%',
                    }}
                  />
                  <div className="absolute text-center pointer-events-none pb-5">
                    <span className="text-lg font-semibold text-slate-800">{completedCount}</span>
                    <p className="text-[9px] text-slate-400 uppercase font-medium">Graded</p>
                  </div>
                </div>
              </div>

              {/* Grade Stats Badges */}
              <div className="grid grid-cols-5 gap-1 pt-2 border-t border-slate-100 text-center">
                <div className="p-1 rounded bg-emerald-50">
                  <span className="text-[9px] font-medium text-emerald-800">A+</span>
                  <p className="text-[11px] font-semibold text-emerald-700">{gradeDistribution['A+'] || 0}</p>
                </div>
                <div className="p-1 rounded bg-teal-50">
                  <span className="text-[9px] font-medium text-teal-800">A</span>
                  <p className="text-[11px] font-semibold text-teal-700">{gradeDistribution['A'] || 0}</p>
                </div>
                <div className="p-1 rounded bg-blue-50">
                  <span className="text-[9px] font-medium text-blue-800">B</span>
                  <p className="text-[11px] font-semibold text-blue-700">{gradeDistribution['B'] || 0}</p>
                </div>
                <div className="p-1 rounded bg-amber-50">
                  <span className="text-[9px] font-medium text-amber-800">C</span>
                  <p className="text-[11px] font-semibold text-amber-700">{gradeDistribution['C'] || 0}</p>
                </div>
                <div className="p-1 rounded bg-rose-50">
                  <span className="text-[9px] font-medium text-rose-800">D</span>
                  <p className="text-[11px] font-semibold text-rose-700">{gradeDistribution['D'] || 0}</p>
                </div>
              </div>
            </div>

            {/* Template Section Compliance Horizontal Bar (2 Cols) */}
            <div className="lg:col-span-2 bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between mb-2.5 border-b border-slate-100 pb-2">
                <div>
                  <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <FaCoffee className="text-red-600 w-3.5 h-3.5" /> Section-wise Quality & Hygiene Score (%)
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5 font-normal">Aggregated performance across active audit sections</p>
                </div>
                <span className="text-[11px] text-slate-500 font-medium">Average Compliance</span>
              </div>

              {sectionPerformance.length > 0 ? (
                <div className="h-52 w-full">
                  <Bar
                    data={{
                      labels: sectionPerformance.map((s) => s.sectionName),
                      datasets: [
                        {
                          label: 'Compliance %',
                          data: sectionPerformance.map((s) => s.avgPercentage),
                          backgroundColor: sectionPerformance.map((s) =>
                            s.avgPercentage >= 80 ? '#10b981' : s.avgPercentage >= 65 ? '#f59e0b' : '#ef4444'
                          ),
                          borderRadius: 4,
                        },
                      ],
                    }}
                    options={{
                      indexAxis: 'y',
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { display: false } },
                      scales: {
                        x: { min: 0, max: 100, ticks: { callback: (v) => `${v}%`, font: { size: 9 } } },
                        y: { ticks: { font: { size: 9.5, weight: 'normal' } } },
                      },
                    }}
                  />
                </div>
              ) : (
                <div className="h-52 flex items-center justify-center text-slate-400 text-xs font-normal">
                  No section-level data available for current selection.
                </div>
              )}
            </div>
          </div>

          {/* Section Ranking & Training Action Matrix */}
          {sectionPerformance.length > 0 && (
            <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between mb-2.5 border-b border-slate-100 pb-2">
                <div>
                  <h3 className="text-xs font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <FaLightbulb className="text-amber-500 w-3.5 h-3.5" /> Section Hygiene & SOP Performance Breakdown
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5 font-normal">Identifies systemic weaknesses to guide barista and store manager coaching</p>
                </div>
                <span className="text-[10px] bg-slate-100 text-slate-600 font-medium px-2 py-0.5 rounded">
                  {sectionPerformance.length} Active Sections
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 uppercase tracking-wider font-medium text-[10px]">
                      <th className="py-2 px-2.5">Audit Section</th>
                      <th className="py-2 px-2.5 text-center">Score %</th>
                      <th className="py-2 px-2.5 text-center">Health Status</th>
                      <th className="py-2 px-2.5">Recommendation</th>
                      <th className="py-2 px-2.5 text-right">Outlets / Affected Shops</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sectionPerformance.map((sec, idx) => {
                      const shopsCount = sec.shops?.length || sec.count || 0;
                      const criticalCount =
                        sec.criticalShopsCount != null
                          ? sec.criticalShopsCount
                          : sec.shops && sec.shops.length > 0
                            ? sec.shops.filter((s) => (s.percentage != null ? s.percentage : 0) < 65).length
                            : sec.avgPercentage < 65
                              ? shopsCount
                              : 0;

                      const moderateCount =
                        sec.moderateShopsCount != null
                          ? sec.moderateShopsCount
                          : sec.shops && sec.shops.length > 0
                            ? sec.shops.filter((s) => (s.percentage || 0) >= 65 && (s.percentage || 0) < 80).length
                            : sec.avgPercentage >= 65 && sec.avgPercentage < 80
                              ? shopsCount
                              : 0;

                      return (
                        <tr
                          key={idx}
                          onClick={() => {
                            setSelectedSectionForModal(sec);
                            setSectionModalTab(criticalCount > 0 ? 'critical' : moderateCount > 0 ? 'moderate' : 'all');
                            setSectionModalSearch('');
                          }}
                          className="hover:bg-amber-50/40 transition-colors cursor-pointer group"
                          title="Click to view shop breakdown for this section"
                        >
                          <td className="py-2 px-2.5 font-medium text-slate-800 group-hover:text-amber-900 transition-colors">
                            {sec.sectionName}
                          </td>
                          <td className="py-2 px-2.5 text-center font-semibold text-slate-800">
                            {sec.avgPercentage}%
                          </td>
                          <td className="py-2 px-2.5 text-center">
                            <span
                              className={`px-2 py-0.2 rounded-full font-medium text-[9px] ${sec.avgPercentage >= 80
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : sec.avgPercentage >= 65
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                            >
                              {sec.avgPercentage >= 80 ? 'Healthy' : sec.avgPercentage >= 65 ? 'Moderate' : 'Critical'}
                            </span>
                          </td>
                          <td className="py-2 px-2.5 text-[11px] text-slate-500 font-normal">
                            {sec.avgPercentage >= 80
                              ? 'Operating within standard hygiene limits. Continue random audit spot-checks.'
                              : sec.avgPercentage >= 65
                                ? 'Requires refresher briefing on standard operating procedures for barista staff.'
                                : 'Immediate supervisor audit and deep cleaning intervention required.'}
                          </td>
                          <td className="py-2 px-2.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5 justify-end">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedSectionForModal(sec);
                                  setSectionModalTab(criticalCount > 0 ? 'critical' : moderateCount > 0 ? 'moderate' : 'all');
                                  setSectionModalSearch('');
                                }}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all shadow-2xs cursor-pointer ${criticalCount > 0
                                    ? 'bg-rose-50/60 border border-rose-200 hover:border-rose-400 text-rose-900 hover:bg-rose-100/70'
                                    : moderateCount > 0
                                      ? 'bg-amber-50/60 border border-amber-200 hover:border-amber-400 text-amber-900 hover:bg-amber-100/70'
                                      : 'bg-white border border-slate-200 hover:border-emerald-400 text-slate-700 hover:text-emerald-800 hover:bg-emerald-50/40'
                                  }`}
                              >
                                <span>{shopsCount} Outlets</span>
                                {criticalCount > 0 ? (
                                  <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[9px] font-bold border border-rose-200 inline-flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-rose-600 inline-block animate-pulse"></span>
                                    {criticalCount} Critical
                                  </span>
                                ) : moderateCount > 0 ? (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-semibold border border-amber-200">
                                    {moderateCount} Moderate
                                  </span>
                                ) : (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[9px] font-semibold border border-emerald-200">
                                    Healthy
                                  </span>
                                )}
                                <span className={criticalCount > 0 ? 'text-rose-600 font-bold' : moderateCount > 0 ? 'text-amber-600 font-bold' : 'text-emerald-600 font-bold'}>&rarr;</span>
                              </button>

                              {(sec.missingCount || 0) > 0 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedSectionForModal(sec);
                                    setSectionModalTab('missing');
                                    setSectionModalSearch('');
                                  }}
                                  className="px-2 py-1 rounded-md text-[11px] font-bold transition-all shadow-2xs cursor-pointer bg-amber-50 border border-amber-300 hover:border-amber-500 text-amber-800 hover:bg-amber-100 inline-flex items-center gap-1"
                                  title={`${sec.missingCount} audited outlet(s) missing this section. Click to view list.`}
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block animate-pulse"></span>
                                  {sec.missingCount} Missing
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
          )}

          {/* Recent Completed Audits Searchable Stream */}
          <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2.5 border-b border-slate-100 pb-2 gap-2">
              <div>
                <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <ClipboardDocumentCheckIcon className="w-4 h-4 text-red-600" /> Completed Audits Stream & Reports
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5 font-normal">Direct access to verified field audit report sheets</p>
              </div>

              {/* Search Box */}
              <div className="flex items-center gap-2">
                <div className="flex items-center bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1 text-xs text-slate-700 w-full sm:w-52">
                  <MagnifyingGlassIcon className="w-3.5 h-3.5 text-slate-400 mr-1.5" />
                  <input
                    type="text"
                    value={auditSearchQuery}
                    onChange={(e) => setAuditSearchQuery(e.target.value)}
                    placeholder="Search shop, auditor..."
                    className="bg-transparent outline-none w-full text-xs font-normal"
                  />
                  {auditSearchQuery && (
                    <button onClick={() => setAuditSearchQuery('')} className="text-slate-400 hover:text-slate-600 text-xs">
                      ✕
                    </button>
                  )}
                </div>

                <Link to="/reports" className="text-xs text-red-600 hover:text-red-700 font-medium whitespace-nowrap">
                  View All &rarr;
                </Link>
              </div>
            </div>

            {filteredRecentAudits.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 uppercase tracking-wider font-medium text-[10px]">
                      <th className="py-2 px-2.5">Outlet</th>
                      <th className="py-2 px-2.5">Auditor</th>
                      <th className="py-2 px-2.5 text-center">Grade</th>
                      <th className="py-2 px-2.5 text-center">Score %</th>
                      <th className="py-2 px-2.5 text-center">Rating</th>
                      <th className="py-2 px-2.5 text-center">Duration</th>
                      <th className="py-2 px-2.5 text-center">Signed By</th>
                      <th className="py-2 px-2.5">Audit Date</th>
                      <th className="py-2 px-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRecentAudits.map((a) => (
                      <tr key={a._id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-2 px-2.5 font-medium text-slate-800 truncate max-w-[140px]">
                          {a.shop?.shopName || 'Outlet'}
                        </td>
                        <td className="py-2 px-2.5 text-slate-500 truncate max-w-[110px] font-normal">
                          {a.auditor?.name || '—'}
                        </td>
                        <td className="py-2 px-2.5 text-center">
                          <span
                            className={`px-1.5 py-0.2 rounded-full font-medium text-[9px] ${['A+', 'A'].includes(a.overallGrade)
                                ? 'bg-emerald-100 text-emerald-800'
                                : a.overallGrade === 'B'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                          >
                            {a.overallGrade || '—'}
                          </span>
                        </td>
                        <td className="py-2 px-2.5 text-center font-medium text-slate-700">
                          {a.finalPercentage || 0}%
                        </td>
                        <td className="py-2 px-2.5 text-center font-medium text-amber-600">
                          {a.overallRating || 0} / 5
                        </td>
                        <td className="py-2 px-2.5 text-center text-slate-500 text-[11px] font-normal">
                          {a.durationMinutes ? `${a.durationMinutes} min` : '—'}
                        </td>
                        <td className="py-2 px-2.5 text-center">
                          <span className={`px-1.5 py-0.2 rounded text-[9px] font-normal ${a.signaturedBy === 'owner' ? 'bg-purple-100 text-purple-800' : 'bg-slate-100 text-slate-600'
                            }`}>
                            {a.signaturedBy || 'unverified'}
                          </span>
                        </td>
                        <td className="py-2 px-2.5 text-slate-400 whitespace-nowrap text-[11px] font-normal">
                          {dayjs(a.auditDate).format('DD MMM YYYY')}
                        </td>
                        <td className="py-2 px-2.5 text-right whitespace-nowrap">
                          <Link
                            to={`/audit-v2/detail/${a._id}`}
                            className="text-xs text-red-600 hover:text-red-800 font-medium underline"
                          >
                            View Report
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-slate-400 p-4 text-center font-normal">No matching audits found.</p>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════════
          TAB 3: SHOP COMPLIANCE & RISKS
      ══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'compliance' && (
        <div className="space-y-4">
          {/* Compliance Matrix Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div
              onClick={() => {
                setCriticalFilterTab('expired');
                setIsCriticalModalOpen(true);
              }}
              className="bg-rose-50 border border-rose-200 p-3 rounded-lg flex items-center justify-between cursor-pointer hover:bg-rose-100/60 hover:border-rose-300 transition-all group"
              title="Click to view critical shop list popup"
            >
              <div>
                <span className="text-[10px] font-medium text-rose-700 uppercase tracking-wider">Critical Non-Compliant Outlets</span>
                <h3 className="text-lg sm:text-xl font-semibold text-rose-900 mt-0.5">
                  {expiredOutlets.length}
                </h3>
                <p className="text-[10px] text-rose-600 mt-0.5 font-normal flex items-center gap-1">
                  <span>{expiredOutlets.length} outlets flagged for expired inventory</span>
                  <span className="font-semibold underline group-hover:text-rose-900">&bull; View Outlets &rarr;</span>
                </p>
              </div>
              <FaExclamationTriangle className="w-5 h-5 text-rose-500 opacity-80 group-hover:scale-110 transition-transform" />
            </div>

            <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg flex items-center justify-between">
              <div>
                <span className="text-[10px] font-medium text-amber-700 uppercase tracking-wider">Commercial Expirations (30 Days)</span>
                <h3 className="text-lg sm:text-xl font-semibold text-amber-900 mt-0.5">
                  {visibleCommercial.filter(s => {
                    const d = getDaysLeft(s.renewalDate);
                    return d !== null && d >= 0 && d <= 30;
                  }).length}
                </h3>
                <p className="text-[10px] text-amber-600 mt-0.5 font-normal">Commercial agreements due within the next month</p>
              </div>
              <ClockIcon className="w-5 h-5 text-amber-500 opacity-80" />
            </div>

            <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-lg flex items-center justify-between">
              <div>
                <span className="text-[10px] font-medium text-emerald-700 uppercase tracking-wider">Fully Compliant Outlets</span>
                <h3 className="text-lg sm:text-xl font-semibold text-emerald-900 mt-0.5">
                  {Math.max(0, shopCount - expiredOutlets.length)}
                </h3>
                <p className="text-[10px] text-emerald-600 mt-0.5 font-normal">Zero critical safety & commercial violations</p>
              </div>
              <ShieldCheckIcon className="w-5 h-5 text-emerald-500 opacity-80" />
            </div>
          </div>

          {/* Expired Stock Dedicated Inspector Section */}
          <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between mb-2.5 border-b border-slate-100 pb-2">
              <div>
                <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <FaStoreSlash className="w-3.5 h-3.5 text-purple-600" /> Expired Stock Non-Compliance Matrix
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5 font-normal">
                  Stores with expired items flagged during physical auditor inspections in the last 30 days
                </p>
              </div>
              <span className="text-[10px] bg-purple-100 text-purple-900 font-medium px-2 py-0.5 rounded-full">
                {expiredOutlets.length} Violating Outlets
              </span>
            </div>

            {expiredOutlets.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {expiredOutlets.map((shop) => (
                  <div
                    key={shop._id}
                    onClick={() => setExpiredModal({ isOpen: true, shopData: shop })}
                    className="p-2.5 rounded-md border border-purple-200 bg-purple-50/40 hover:bg-purple-50 transition-all cursor-pointer flex flex-col justify-between group shadow-2xs"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-medium text-slate-800 truncate">{shop.shopName}</h4>
                        <span className="text-[9px] font-medium px-1.5 py-0.2 rounded bg-rose-100 text-rose-700 border border-rose-200">
                          {shop.count || 1} Items
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5 font-normal">
                        Audit Date: {dayjs(shop.auditDate).format('DD MMM YYYY')}
                      </p>
                      <p className="text-[10px] text-purple-800 mt-1 font-normal truncate">
                        Sample: {shop.expiredProducts?.[0]?.name || 'Flagged item'}
                      </p>
                    </div>

                    <div className="mt-2 pt-1 border-t border-purple-100 flex items-center justify-between text-[10px] text-purple-700 font-medium group-hover:text-purple-900">
                      <span>View itemized breakdown</span>
                      <ChevronRightIcon className="w-3 h-3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-5 text-center text-slate-400 text-xs font-normal">
                <CheckCircleIcon className="w-7 h-7 text-emerald-500 mx-auto mb-1 opacity-80" />
                <p className="font-medium text-slate-700">All outlets comply with product expiry standards.</p>
                <p className="text-[10px] mt-0.5">No expired raw materials or pre-packaged goods detected.</p>
              </div>
            )}
          </div>

          {/* Commercial Agreements Watchlist */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-xs p-3.5">
            <div className="flex items-center justify-between mb-2.5 border-b border-slate-100 pb-2">
              <div className="flex items-center gap-1.5">
                <FaShieldAlt className="text-blue-500 w-3 h-3" />
                <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
                  Commercial Agreement Watchlist
                </h2>
              </div>
              <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.2 rounded-full font-medium">
                {visibleCommercial.length} Alerts
              </span>
            </div>

            {visibleCommercial.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto pr-1 custom-scrollbar">
                {visibleCommercial.map((shop) => {
                  const days = getDaysLeft(shop.renewalDate);
                  const isExpired = days !== null && days < 0;
                  return (
                    <div
                      key={shop._id}
                      onClick={() => navigate('/addshop', { state: { shop, isEdit: true } })}
                      className={`flex items-center justify-between p-2.5 rounded-md border transition-colors cursor-pointer ${isExpired ? 'bg-rose-50/40 border-rose-200 hover:bg-rose-50' : 'bg-slate-50 border-slate-100 hover:bg-blue-50/40'
                        }`}
                    >
                      <div className="min-w-0 pr-1.5">
                        <p className="text-xs font-medium text-slate-800 truncate">{shop.shopName}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5 font-normal">
                          Renewal: {dayjs(shop.renewalDate).format('DD MMM YYYY')}
                        </p>
                      </div>
                      <span
                        className={`text-[9px] font-medium px-1.5 py-0.2 rounded whitespace-nowrap ${isExpired ? 'bg-rose-100 text-rose-800' : 'bg-blue-100 text-blue-800'
                          }`}
                      >
                        {isExpired ? `Expired ${Math.abs(days)}d ago` : `${days}d left`}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400 p-3 text-center font-normal">No commercial agreement renewals due soon.</p>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════════
          TAB 4: ROUTE COVERAGE & FIELD NETWORK
      ══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'routes' && (
        <div className="space-y-4">
          {/* Routes High-Level Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs">
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">Total Field Routes</span>
              <h3 className="text-lg sm:text-xl font-semibold text-slate-800 mt-0.5">{routesList.length || routesCount}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 font-normal">Active logistical clusters</p>
            </div>

            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs">
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">Total Network Outlets</span>
              <h3 className="text-lg sm:text-xl font-semibold text-slate-800 mt-0.5">{shopCount}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 font-normal">Assigned to field routes</p>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-lg">
              <span className="text-[10px] font-medium text-emerald-800 uppercase tracking-wider">Audited in Period</span>
              <h3 className="text-lg sm:text-xl font-semibold text-emerald-950 mt-0.5">{uniqueShopsAudited}</h3>
              <p className="text-[10px] text-emerald-700 mt-0.5 font-normal">Overall Coverage: {coverageRate}%</p>
            </div>

            <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg">
              <span className="text-[10px] font-medium text-amber-800 uppercase tracking-wider">Pending Audit Visits</span>
              <h3 className="text-lg sm:text-xl font-semibold text-amber-950 mt-0.5">{Math.max(0, shopCount - uniqueShopsAudited)}</h3>
              <p className="text-[10px] text-amber-700 mt-0.5 font-normal">Requires schedule assignment</p>
            </div>
          </div>

          {/* Route-by-Route Progress Cards Grid */}
          <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between mb-2.5 border-b border-slate-100 pb-2">
              <div>
                <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <FaRoute className="text-red-600 w-3.5 h-3.5" /> Route Operational Execution Velocity
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5 font-normal">
                  Percentage of stores audited within each logistical route during the selected time period
                </p>
              </div>
              <Link to="/routes" className="text-xs text-red-600 hover:text-red-800 font-medium">
                Configure Routes &rarr;
              </Link>
            </div>

            {routesList.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {routesList.map((route) => {
                  const rate = route.coverageRate || 0;
                  const isHigh = rate >= 80;
                  const isMid = rate >= 50 && rate < 80;
                  return (
                    <div
                      key={route._id}
                      className="p-2.5 rounded-md border border-slate-200 bg-slate-50/40 hover:bg-slate-50 transition-colors flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-medium text-slate-800 truncate">{route.name}</h4>
                          <span
                            className={`text-[9px] font-medium px-1.5 py-0.2 rounded-full ${isHigh
                                ? 'bg-emerald-100 text-emerald-800'
                                : isMid
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                          >
                            {isHigh ? 'On Track' : isMid ? 'Progressing' : 'Behind'}
                          </span>
                        </div>

                        <div className="mt-2 flex items-baseline justify-between">
                          <span className="text-[11px] text-slate-400 font-normal">Coverage</span>
                          <span className="text-sm font-semibold text-slate-800">{rate}%</span>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-slate-200 h-1.5 rounded-full mt-1 overflow-hidden">
                          <div
                            style={{ width: `${rate}%` }}
                            className={`h-full ${isHigh ? 'bg-emerald-500' : isMid ? 'bg-amber-500' : 'bg-rose-500'}`}
                          ></div>
                        </div>

                        <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400 font-normal">
                          <span>Audited: <span className="font-medium text-slate-700">{route.auditedCount || 0}</span></span>
                          <span>Total: <span className="font-medium text-slate-700">{route.shopsCount}</span></span>
                          <span>Pending: <span className="font-medium text-amber-700">{route.pendingCount || 0}</span></span>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          setSelectedRoute(route._id);
                          setActiveTab('overview');
                        }}
                        className="mt-2.5 w-full py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 text-xs font-normal transition-colors text-center"
                      >
                        Filter Dashboard by this Route
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400 p-4 text-center font-normal">No routes configured in database.</p>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════════
          TAB 5: WORKFORCE & AUDITOR SLA
      ══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'workforce' && (
        <div className="space-y-4">
          {/* Workforce Summary KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs">
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">Total Field Personnel</span>
              <h3 className="text-lg sm:text-xl font-semibold text-slate-800 mt-0.5">{attendanceSummary.totalEmployees || auditorsCount}</h3>
              <p className="text-[10px] text-slate-500 mt-0.5 font-normal truncate">
                {attendanceSummary.roleBreakdown
                  ? `Auditors: ${attendanceSummary.roleBreakdown.auditor?.total || 0} • Staff: ${attendanceSummary.roleBreakdown.employee?.total || 0}`
                  : 'Auditors & employees'}
              </p>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-lg">
              <span className="text-[10px] font-medium text-emerald-700 uppercase tracking-wider">Present Today</span>
              <h3 className="text-lg sm:text-xl font-semibold text-emerald-900 mt-0.5">{attendanceSummary.presentToday}</h3>
              <p className="text-[10px] text-emerald-700 mt-0.5 font-normal truncate">
                {attendanceSummary.roleBreakdown
                  ? `Auditors: ${attendanceRoleGroups.counts.auditor} • Staff: ${attendanceRoleGroups.counts.employee}`
                  : `Attendance: ${attendanceSummary.attendanceRate}%`}
              </p>
            </div>

            <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg">
              <span className="text-[10px] font-medium text-amber-700 uppercase tracking-wider">Approved Leave</span>
              <h3 className="text-lg sm:text-xl font-semibold text-amber-900 mt-0.5">{attendanceSummary.onLeaveToday}</h3>
              <p className="text-[10px] text-amber-600 mt-0.5 font-normal">Active leave approval</p>
            </div>

            <div className="bg-rose-50 border border-rose-200 p-3 rounded-lg">
              <span className="text-[10px] font-medium text-rose-700 uppercase tracking-wider">Absent / Unrecorded</span>
              <h3 className="text-lg sm:text-xl font-semibold text-rose-900 mt-0.5">{attendanceSummary.absentToday}</h3>
              <p className="text-[10px] text-rose-600 mt-0.5 font-normal">Missing clock-in punch</p>
            </div>
          </div>

          {/* Auditor Throughput & Strictness Matrix */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between mb-2.5 border-b border-slate-100 pb-2">
                <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <FaChartBar className="text-blue-600 w-3.5 h-3.5" /> Field Auditor Completion Throughput
                </h2>
                <span className="text-[10px] text-slate-400 font-normal">Total Completed In Period</span>
              </div>

              {auditorPerformance.length > 0 ? (
                <div className="h-52 w-full">
                  <Bar
                    data={{
                      labels: auditorPerformance.map((a) => a.auditorName),
                      datasets: [
                        {
                          label: 'Audits Completed',
                          data: auditorPerformance.map((a) => a.auditsCompleted),
                          backgroundColor: '#2563eb',
                          borderRadius: 4,
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { display: false } },
                      scales: {
                        y: { beginAtZero: true, ticks: { precision: 0, font: { size: 9 } } },
                        x: { ticks: { font: { size: 9 } } },
                      },
                    }}
                  />
                </div>
              ) : (
                <div className="h-52 flex items-center justify-center text-slate-400 text-xs font-normal">
                  No completed audits by auditors this month.
                </div>
              )}
            </div>

            {/* Auditor Leaderboard Table */}
            <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2.5 border-b border-slate-100 pb-2">
                  <h3 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
                    Auditor Strictness & Quality
                  </h3>
                  <span className="text-[10px] text-slate-400 font-normal">Avg Rating</span>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
                  {auditorPerformance.map((a, i) => (
                    <div key={i} className="flex items-center justify-between p-2 rounded-md bg-slate-50 border border-slate-100">
                      <div>
                        <p className="text-xs font-medium text-slate-800 truncate">{a.auditorName}</p>
                        <p className="text-[9px] text-slate-400 font-normal">{a.auditsCompleted} Audits Completed</p>
                      </div>
                      <span className="text-[10px] font-medium text-amber-600 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                        {a.avgRating ? `${a.avgRating} ★` : '—'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <Link
                to="/attendance-management"
                className="mt-2.5 w-full py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-normal rounded-md border border-slate-200 flex items-center justify-center gap-1 transition-colors"
              >
                View Attendance Roster <ChevronRightIcon className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* Today's Live Attendance Feed - Divided by Roles */}
          <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3 border-b border-slate-100 pb-2.5">
              <div>
                <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <FaUserCheck className="text-emerald-600 w-3.5 h-3.5" /> Today's Field Attendance & Clock-in Log
                </h2>
                <p className="text-[10px] text-slate-400 font-normal mt-0.5">
                  Live workforce punch-ins divided across operational roles
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Link to="/attendance-management" className="text-xs text-red-600 hover:text-red-800 font-medium">
                  Manage Attendance &rarr;
                </Link>
              </div>
            </div>

            {/* Role Filter Tabs & Quick Search */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                <button
                  type="button"
                  onClick={() => setAttendanceRoleFilter('all')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1 cursor-pointer ${attendanceRoleFilter === 'all'
                      ? 'bg-slate-800 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                >
                  <span>All Roles</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${attendanceRoleFilter === 'all' ? 'bg-slate-700 text-white' : 'bg-slate-200 text-slate-700'
                    }`}>
                    {attendanceRoleGroups.counts.all}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setAttendanceRoleFilter('auditor')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1 cursor-pointer ${attendanceRoleFilter === 'auditor'
                      ? 'bg-blue-600 text-white shadow-2xs'
                      : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                    }`}
                >
                  <FaUserCheck className="w-3 h-3" />
                  <span>Auditors</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${attendanceRoleFilter === 'auditor' ? 'bg-blue-700 text-white' : 'bg-blue-200/70 text-blue-800'
                    }`}>
                    {attendanceRoleGroups.counts.auditor}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setAttendanceRoleFilter('employee')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1 cursor-pointer ${attendanceRoleFilter === 'employee'
                      ? 'bg-amber-600 text-white shadow-2xs'
                      : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                    }`}
                >
                  <FaUsers className="w-3 h-3" />
                  <span>Employees</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${attendanceRoleFilter === 'employee' ? 'bg-amber-700 text-white' : 'bg-amber-200/70 text-amber-900'
                    }`}>
                    {attendanceRoleGroups.counts.employee}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setAttendanceRoleFilter('super-admin')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1 cursor-pointer ${attendanceRoleFilter === 'super-admin'
                      ? 'bg-purple-600 text-white shadow-2xs'
                      : 'bg-purple-50 text-purple-700 hover:bg-purple-100'
                    }`}
                >
                  <FaUserShield className="w-3 h-3" />
                  <span>Admins</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${attendanceRoleFilter === 'super-admin' ? 'bg-purple-700 text-white' : 'bg-purple-200/70 text-purple-900'
                    }`}>
                    {attendanceRoleGroups.counts['super-admin']}
                  </span>
                </button>
              </div>

              {/* Quick Search inside Attendance Feed */}
              {attendanceRoleGroups.counts.all > 0 && (
                <div className="relative w-full sm:w-56">
                  <MagnifyingGlassIcon className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={attendanceSearchQuery}
                    onChange={(e) => setAttendanceSearchQuery(e.target.value)}
                    placeholder="Search staff, role, dept..."
                    className="w-full pl-8 pr-2.5 py-1 text-xs border border-slate-200 rounded-md bg-slate-50 focus:bg-white focus:outline-hidden focus:border-red-500 text-slate-800 placeholder-slate-400"
                  />
                  {attendanceSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setAttendanceSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <XMarkIcon className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Attendance Cards Grid / Grouped Sections */}
            {attendanceRoleGroups.counts.all === 0 ? (
              <p className="text-xs text-slate-400 p-6 text-center font-normal">
                No attendance check-ins logged yet today.
              </p>
            ) : attendanceRoleGroups.filtered.length === 0 ? (
              <p className="text-xs text-slate-400 p-6 text-center font-normal">
                No matching staff found for the selected filter & search criteria.
              </p>
            ) : attendanceRoleFilter === 'all' && !attendanceSearchQuery ? (
              /* Grouped View by Role when All Roles is selected */
              <div className="space-y-4">
                {/* 1. Field Auditors */}
                {attendanceRoleGroups.auditors.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-2 pb-1 border-b border-blue-100">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-blue-900 uppercase tracking-wider">
                        <FaUserCheck className="text-blue-600 w-3.5 h-3.5" />
                        Field Auditors
                      </span>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                        {attendanceRoleGroups.auditors.length} Present
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {attendanceRoleGroups.auditors.map((a, i) => renderAttendanceCard(a, i))}
                    </div>
                  </div>
                )}

                {/* 2. Store Employees */}
                {attendanceRoleGroups.employees.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-2 pb-1 border-b border-amber-100">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-900 uppercase tracking-wider">
                        <FaUsers className="text-amber-600 w-3.5 h-3.5" />
                        Store & Operations Employees
                      </span>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                        {attendanceRoleGroups.employees.length} Present
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {attendanceRoleGroups.employees.map((a, i) => renderAttendanceCard(a, i))}
                    </div>
                  </div>
                )}

                {/* 3. Admins / Management */}
                {attendanceRoleGroups.admins.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-2 pb-1 border-b border-purple-100">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-purple-900 uppercase tracking-wider">
                        <FaUserShield className="text-purple-600 w-3.5 h-3.5" />
                        Management & Administrators
                      </span>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-purple-100 text-purple-900">
                        {attendanceRoleGroups.admins.length} Present
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {attendanceRoleGroups.admins.map((a, i) => renderAttendanceCard(a, i))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Flat Filtered Grid when a specific role is selected or when searching */
              <div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {attendanceRoleGroups.filtered.map((a, i) => renderAttendanceCard(a, i))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════════
          TAB 6: COMPLAINTS, CAPA & RESOLUTION SLA
      ══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'complaints' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs">
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">Total Complaints</span>
              <h3 className="text-lg sm:text-xl font-semibold text-slate-800 mt-0.5">{complaintsSummary.total}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5 font-normal">All-time customer & outlet issues</p>
            </div>

            <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg">
              <span className="text-[10px] font-medium text-amber-700 uppercase tracking-wider">Pending Review</span>
              <h3 className="text-lg sm:text-xl font-semibold text-amber-900 mt-0.5">{complaintsSummary.pending}</h3>
              <p className="text-[10px] text-amber-600 mt-0.5 font-normal">Requires supervisor response</p>
            </div>

            <div className="bg-rose-50 border border-rose-200 p-3 rounded-lg">
              <span className="text-[10px] font-medium text-rose-700 uppercase tracking-wider">Overdue SLA Breaches</span>
              <h3 className="text-lg sm:text-xl font-semibold text-rose-900 mt-0.5">{complaintsSummary.overdue || 0}</h3>
              <p className="text-[10px] text-rose-600 mt-0.5 font-normal">Past target resolution date</p>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-lg">
              <span className="text-[10px] font-medium text-emerald-700 uppercase tracking-wider">Resolved (SLA {complaintsSummary.resolutionRate}%)</span>
              <h3 className="text-lg sm:text-xl font-semibold text-emerald-900 mt-0.5">{complaintsSummary.resolved}</h3>
              <p className="text-[10px] text-emerald-600 mt-0.5 font-normal">CAPA documented & closed</p>
            </div>
          </div>

          {/* Recent Complaints List with CAPA status */}
          <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between mb-2.5 border-b border-slate-100 pb-2">
              <div>
                <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <ChatBubbleLeftRightIcon className="w-4 h-4 text-red-600" /> Active Complaints & Corrective Action (CAPA) Log
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5 font-normal">Tracks root cause analysis and preventative remediation per outlet</p>
              </div>
              <Link to="/complaint-management" className="text-xs text-red-600 hover:text-red-800 font-medium">
                Open Complaint Portal &rarr;
              </Link>
            </div>

            {complaintsSummary.recentComplaints && complaintsSummary.recentComplaints.length > 0 ? (
              <div className="space-y-2">
                {complaintsSummary.recentComplaints.map((c) => {
                  const isOverdue = c.targetDate && new Date(c.targetDate) < new Date() && !['Resolved', 'Closed', 'Completed'].includes(c.status);
                  return (
                    <div
                      key={c._id}
                      className={`p-2.5 rounded-md border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${isOverdue ? 'bg-rose-50/30 border-rose-200' : 'bg-slate-50 border-slate-200'
                        }`}
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-xs font-medium text-slate-800">{c.outlet?.shopName || 'Outlet'}</h4>
                          {isOverdue && (
                            <span className="text-[8px] font-medium px-1.5 py-0.2 bg-rose-600 text-white rounded">
                              OVERDUE SLA
                            </span>
                          )}
                          {c.caPa && (
                            <span className="text-[8px] font-normal px-1.5 py-0.2 bg-indigo-100 text-indigo-800 rounded">
                              CAPA Logged
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5 font-normal">{c.complaint}</p>
                        {(c.brand || c.product || c.expiryDate) && (
                          <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px]">
                            {c.brand?.name && (
                              <span className="px-1.5 py-0.5 bg-amber-100/80 text-amber-800 rounded font-medium">
                                {c.brand.name}
                              </span>
                            )}
                            {c.product?.name && (
                              <span className="font-medium text-slate-700">
                                {c.product.name}
                              </span>
                            )}
                            {c.expiryDate && (
                              <span className={`font-normal ${new Date(c.expiryDate) < new Date() ? 'text-rose-600 font-semibold' : 'text-slate-500'}`}>
                                (Exp: {dayjs(c.expiryDate).format('DD MMM YYYY')})
                              </span>
                            )}
                          </div>
                        )}
                        <p className="text-[9px] text-slate-400 mt-0.5 font-normal">
                          Logged by: {c.registeredBy?.name || 'Staff'} • Date: {dayjs(c.complaintDate).format('DD MMM YYYY')} • Target: {dayjs(c.targetDate).format('DD MMM YYYY')}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 self-end sm:self-center">
                        <span
                          className={`text-[9px] font-medium px-2 py-0.5 rounded-full ${['Resolved', 'Closed', 'Completed'].includes(c.status)
                              ? 'bg-emerald-100 text-emerald-800'
                              : c.status === 'In Progress'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                        >
                          {c.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400 p-3 text-center font-normal">No complaints recorded recently.</p>
            )}
          </div>
        </div>
      )}

      {/* ── Expired Products Modal ── */}
      {expiredModal.isOpen && expiredModal.shopData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl max-w-md w-full shadow-lg overflow-hidden border border-slate-100 animate-in fade-in zoom-in duration-150">
            <div className="px-4 py-3 border-b border-slate-100 bg-purple-50/40 flex justify-between items-center">
              <div>
                <h3 className="text-sm font-semibold text-slate-800">{expiredModal.shopData.shopName}</h3>
                <p className="text-[10px] text-purple-700 font-normal">Expired Stock Inspection Details</p>
              </div>
              <button
                onClick={() => setExpiredModal({ isOpen: false, shopData: null })}
                className="text-slate-400 hover:text-slate-600 bg-white rounded-full p-1 shadow-2xs text-xs"
              >
                ✕
              </button>
            </div>

            <div className="p-3.5 max-h-72 overflow-y-auto space-y-1.5 custom-scrollbar">
              {expiredModal.shopData.expiredProducts &&
                expiredModal.shopData.expiredProducts.map((prod, i) => (
                  <div key={i} className="flex items-center justify-between p-2 bg-slate-50 border border-slate-200 rounded-md">
                    <span className="font-normal text-xs text-slate-700">{prod.name}</span>
                    <span className="text-[9px] font-medium px-1.5 py-0.2 bg-rose-100 text-rose-700 rounded border border-rose-200">
                      Flagged: {prod.details}
                    </span>
                  </div>
                ))}
            </div>

            <div className="p-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-normal">
                Audit Date: {dayjs(expiredModal.shopData.auditDate).format('DD MMM YYYY')}
              </span>
              <button
                onClick={() => setExpiredModal({ isOpen: false, shopData: null })}
                className="px-3.5 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-md text-xs font-medium transition-colors shadow-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Critical Shop List Modal ── */}
      {isCriticalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-xl max-w-2xl w-full shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[88vh] animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-4 py-3 border-b border-rose-100 bg-gradient-to-r from-rose-50 to-red-50 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-md bg-rose-600 text-white shadow-2xs">
                  <FaExclamationTriangle className="w-4 h-4" />
                </span>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-semibold text-slate-800">Critical Outlets Watchlist</h3>
                    <span className="text-[10px] font-medium px-2 py-0.2 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                      {filteredCriticalShops.length} Outlets
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 font-normal mt-0.5">
                    Outlets with low quality ratings (&lt;60%) or critical inventory violations
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsCriticalModalOpen(false);
                  setCriticalSearchQuery('');
                  setCriticalFilterTab('score');
                }}
                className="text-slate-400 hover:text-slate-700 bg-white/80 hover:bg-white rounded-full p-1.5 shadow-2xs transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <XMarkIcon className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Search & Filter Toolbar */}
            <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="relative flex-1">
                <MagnifyingGlassIcon className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search critical outlets by name, district, or address..."
                  value={criticalSearchQuery}
                  onChange={(e) => setCriticalSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white rounded-md border border-slate-200 outline-none focus:ring-1 focus:ring-rose-500 font-normal"
                />
                {criticalSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setCriticalSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                  >
                    ✕
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 bg-white p-0.5 rounded-md border border-slate-200 text-xs font-normal">
                {[
                  {
                    id: 'score',
                    label: `Critical Score <60% (${allCriticalShops.filter((s) => s.averageRating !== null && s.averageRating !== undefined && s.averageRating < 3.0).length})`,
                  },
                  {
                    id: 'expired',
                    label: `Expired Stock (${allCriticalShops.filter((s) => s.hasExpiredStock).length})`,
                  },
                  { id: 'all', label: `All Flagged (${allCriticalShops.length})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCriticalFilterTab(tab.id)}
                    className={`px-2 py-1 rounded text-[11px] font-medium transition-all ${criticalFilterTab === tab.id
                        ? 'bg-rose-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Modal Body: List of Critical Shops */}
            <div className="p-4 overflow-y-auto space-y-2 flex-1 custom-scrollbar">
              {filteredCriticalShops.length > 0 ? (
                filteredCriticalShops.map((shop) => (
                  <div
                    key={shop._id}
                    className="p-3 rounded-lg border border-slate-200 hover:border-rose-300 bg-white hover:bg-rose-50/20 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs group"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs font-semibold text-slate-800 truncate group-hover:text-rose-900 transition-colors">
                          {shop.shopName}
                        </h4>
                        {shop.grade && (
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${shop.grade === 'D'
                                ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                : 'bg-amber-100 text-amber-800 border border-amber-300'
                              }`}
                          >
                            Grade {shop.grade}
                          </span>
                        )}
                        {shop.hasExpiredStock && (
                          <span className="text-[9px] font-semibold px-1.5 py-0.2 rounded bg-purple-100 text-purple-800 border border-purple-200">
                            Expired Stock ({shop.expiredCount || 1})
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 text-[11px] text-slate-400 font-normal">
                        {(shop.district || shop.address) && (
                          <span className="flex items-center gap-1 text-slate-500">
                            <MapPinIcon className="w-3 h-3 text-slate-400" />
                            <span className="truncate max-w-xs">{shop.district ? `${shop.district} • ` : ''}{shop.address || ''}</span>
                          </span>
                        )}
                        {shop.phone && (
                          <span className="text-slate-400 font-mono text-[10px]">📞 {shop.phone}</span>
                        )}
                      </div>

                      {/* Primary Flag Reason */}
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {shop.averageRating !== null && shop.averageRating !== undefined && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-rose-700 bg-rose-50 border border-rose-200/80 px-1.5 py-0.5 rounded">
                            <FaStar className="w-2.5 h-2.5 text-amber-500" />
                            <span>Rating: {shop.averageRating} / 5</span>
                            {shop.percentage !== null && shop.percentage !== undefined && (
                              <span className="text-slate-400">({shop.percentage}%)</span>
                            )}
                          </span>
                        )}
                        {shop.hasExpiredStock && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setIsCriticalModalOpen(false);
                              setExpiredModal({ isOpen: true, shopData: shop });
                            }}
                            className="inline-flex items-center gap-1 text-[10px] font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200/80 px-1.5 py-0.5 rounded cursor-pointer transition-colors"
                          >
                            <span>Inspect {shop.expiredCount || 1} Expired Items &rarr;</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCriticalModalOpen(false);
                          navigate(`/myshop/${shop._id}`);
                        }}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-md transition-colors cursor-pointer"
                        title="View Audit History for this shop"
                      >
                        History
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsCriticalModalOpen(false);
                          navigate('/addshop', { state: { shop, isEdit: true } });
                        }}
                        className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium rounded-md shadow-xs transition-colors flex items-center gap-1 cursor-pointer"
                        title="Inspect & Edit Shop details"
                      >
                        <span>Inspect</span>
                        <ChevronRightIcon className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-10 text-center text-slate-400">
                  <CheckCircleIcon className="w-10 h-10 text-emerald-500 mx-auto mb-2 opacity-80" />
                  <h4 className="text-xs font-semibold text-slate-700">No Critical Outlets Found</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {criticalSearchQuery
                      ? `No stores matching "${criticalSearchQuery}"`
                      : 'All evaluated outlets currently meet the minimum operational benchmark.'}
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500 font-normal">
                Displaying <span className="font-semibold text-slate-700">{filteredCriticalShops.length}</span> of {allCriticalShops.length} critical stores
              </span>

              <div className="flex items-center gap-2">
                {filteredCriticalShops.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportCriticalShopsCSV}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors shadow-2xs cursor-pointer"
                  >
                    <ArrowDownTrayIcon className="w-3.5 h-3.5 text-slate-500" />
                    <span>Export CSV</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setIsCriticalModalOpen(false);
                    setCriticalSearchQuery('');
                    setCriticalFilterTab('score');
                  }}
                  className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-md text-xs font-medium transition-colors shadow-xs cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Interactive Stats Data Popup Modal ── */}
      {statsModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-xl max-w-3xl sm:max-w-4xl w-full shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[88vh] animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div
              className={`px-4 py-3 border-b flex justify-between items-center ${statsModal.type === 'coverage'
                  ? 'border-red-100 bg-gradient-to-r from-red-50 to-slate-50'
                  : statsModal.type === 'quality'
                    ? 'border-amber-100 bg-gradient-to-r from-amber-50 to-orange-50'
                    : statsModal.type === 'duration'
                      ? 'border-indigo-100 bg-gradient-to-r from-indigo-50 to-blue-50'
                      : statsModal.type === 'alerts'
                        ? 'border-purple-100 bg-gradient-to-r from-purple-50 to-fuchsia-50'
                        : 'border-emerald-100 bg-gradient-to-r from-emerald-50 to-teal-50'
                }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`p-2 rounded-lg text-white shadow-2xs ${statsModal.type === 'coverage'
                      ? 'bg-red-600'
                      : statsModal.type === 'quality'
                        ? 'bg-amber-500'
                        : statsModal.type === 'duration'
                          ? 'bg-indigo-600'
                          : statsModal.type === 'alerts'
                            ? 'bg-purple-600'
                            : 'bg-emerald-600'
                    }`}
                >
                  {statsModal.type === 'coverage' && <ClipboardDocumentCheckIcon className="w-4 h-4" />}
                  {statsModal.type === 'quality' && <FaStar className="w-4 h-4" />}
                  {statsModal.type === 'duration' && <ClockIcon className="w-4 h-4" />}
                  {statsModal.type === 'alerts' && <FaStoreSlash className="w-4 h-4" />}
                  {statsModal.type === 'lifecycle' && <FaTasks className="w-4 h-4" />}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-800">
                      {statsModal.type === 'coverage' && 'Network Outlets Coverage'}
                      {statsModal.type === 'quality' && 'Franchise Outlet Quality Index & Ratings'}
                      {statsModal.type === 'duration' && 'Field Audit Duration & SLA Compliance'}
                      {statsModal.type === 'alerts' && 'Urgent Interventions & Risk Alerts'}
                      {statsModal.type === 'lifecycle' && 'Audit Operational Lifecycle Pipeline'}
                    </h3>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.2 rounded-full border ${statsModal.type === 'coverage'
                          ? 'bg-red-100 text-red-800 border-red-200'
                          : statsModal.type === 'quality'
                            ? 'bg-amber-100 text-amber-800 border-amber-200'
                            : statsModal.type === 'duration'
                              ? 'bg-indigo-100 text-indigo-800 border-indigo-200'
                              : statsModal.type === 'alerts'
                                ? 'bg-purple-100 text-purple-800 border-purple-200'
                                : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        }`}
                    >
                      {statsModal.type === 'coverage' && `${filteredCoverageData.length} Outlets`}
                      {statsModal.type === 'quality' && `${filteredQualityData.length} Outlets`}
                      {statsModal.type === 'duration' && `${filteredDurationData.length} Audits`}
                      {statsModal.type === 'alerts' && `${filteredAlertsData.length} Alerts`}
                      {statsModal.type === 'lifecycle' && `${filteredLifecycleData.length} Audits`}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 font-normal mt-0.5">
                    {statsModal.type === 'coverage' && `${uniqueShopsAudited} of ${shopCount} outlets audited in period (${coverageRate}%)`}
                    {statsModal.type === 'quality' && `Average rating: ${avgScore}/5 (${avgPercentage}%) • Pass rate: ${passRate}%`}
                    {statsModal.type === 'duration' && `Average duration: ${avgDurationMinutes} mins • Target SLA: 45 mins`}
                    {statsModal.type === 'alerts' && `${expiredOutlets.length} expired stock outlets • ${complaintsSummary.overdue || 0} overdue complaints`}
                    {statsModal.type === 'lifecycle' && `${auditsCount} audits tracked in selected period`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeStatsModal}
                className="text-slate-400 hover:text-slate-700 bg-white/80 hover:bg-white rounded-full p-1.5 shadow-2xs transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <XMarkIcon className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Search & SubTabs Toolbar */}
            <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="relative flex-1">
                <MagnifyingGlassIcon className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={
                    statsModal.type === 'coverage'
                      ? 'Search outlets by name, district, taluk, or owner...'
                      : statsModal.type === 'quality'
                        ? 'Search rated outlets by name, district, or taluk...'
                        : statsModal.type === 'duration'
                          ? 'Search audits by outlet, district, or auditor...'
                          : statsModal.type === 'alerts'
                            ? 'Search alerts by outlet name or complaint details...'
                            : 'Search audits by outlet, status, or auditor...'
                  }
                  value={statsModal.searchQuery}
                  onChange={(e) => setStatsModal((prev) => ({ ...prev, searchQuery: e.target.value }))}
                  className="w-full pl-8 pr-7 py-1.5 text-xs bg-white rounded-md border border-slate-200 outline-none focus:ring-1 focus:ring-red-500 font-normal"
                />
                {statsModal.searchQuery && (
                  <button
                    type="button"
                    onClick={() => setStatsModal((prev) => ({ ...prev, searchQuery: '' }))}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Sub-Tabs according to modal type */}
              <div className="flex items-center gap-1 bg-white p-0.5 rounded-md border border-slate-200 text-xs font-normal overflow-x-auto">
                {statsModal.type === 'coverage' &&
                  [
                    { id: 'all', label: `All (${coverageData.length})` },
                    { id: 'audited', label: `Audited (${coverageData.filter((s) => s.isAudited).length})` },
                    { id: 'pending', label: `Pending (${coverageData.filter((s) => !s.isAudited).length})` },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatsModal((prev) => ({ ...prev, activeSubTab: tab.id }))}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-all cursor-pointer ${statsModal.activeSubTab === tab.id
                          ? 'bg-red-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }`}
                    >
                      {tab.label}
                    </button>
                  ))}

                {statsModal.type === 'quality' &&
                  [
                    { id: 'all', label: `All (${qualityData.length})` },
                    { id: 'pinnacle', label: `Pinnacle A+ (${healthSegments.pinnacle})` },
                    { id: 'healthy', label: `Healthy A (${healthSegments.healthy})` },
                    { id: 'watchlist', label: `Watchlist B (${healthSegments.watchlist})` },
                    { id: 'critical', label: `Critical C/D (${healthSegments.critical})` },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatsModal((prev) => ({ ...prev, activeSubTab: tab.id }))}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-all cursor-pointer ${statsModal.activeSubTab === tab.id
                          ? 'bg-amber-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }`}
                    >
                      {tab.label}
                    </button>
                  ))}

                {statsModal.type === 'duration' &&
                  [
                    { id: 'all', label: `All (${durationData.length})` },
                    { id: 'sla_met', label: `Within SLA (${durationData.filter((a) => a.withinSLA).length})` },
                    { id: 'sla_breached', label: `Over SLA (${durationData.filter((a) => !a.withinSLA).length})` },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatsModal((prev) => ({ ...prev, activeSubTab: tab.id }))}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-all cursor-pointer ${statsModal.activeSubTab === tab.id
                          ? 'bg-indigo-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }`}
                    >
                      {tab.label}
                    </button>
                  ))}

                {statsModal.type === 'alerts' &&
                  [
                    { id: 'all', label: `All (${alertsData.all.length})` },
                    { id: 'expired', label: `Expired Stock (${alertsData.expired.length})` },
                    { id: 'complaints', label: `Complaints (${alertsData.complaints.length})` },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatsModal((prev) => ({ ...prev, activeSubTab: tab.id }))}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-all cursor-pointer ${statsModal.activeSubTab === tab.id
                          ? 'bg-purple-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }`}
                    >
                      {tab.label}
                    </button>
                  ))}

                {statsModal.type === 'lifecycle' &&
                  [
                    { id: 'all', label: `All (${lifecycleData.length})` },
                    { id: 'approved', label: `Approved (${approvedCount})` },
                    { id: 'completed', label: `Completed (${completedCount})` },
                    { id: 'pending_approval', label: `Approval (${pendingApprovalCount})` },
                    { id: 'in_progress', label: `In Progress (${inProgressCount})` },
                    { id: 'pending', label: `Scheduled (${pendingCount})` },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatsModal((prev) => ({ ...prev, activeSubTab: tab.id }))}
                      className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-all cursor-pointer ${statsModal.activeSubTab === tab.id
                          ? 'bg-slate-800 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }`}
                    >
                      {tab.label}
                    </button>
                  ))}
              </div>
            </div>

            {/* Modal Body: List View */}
            <div className="p-4 overflow-y-auto space-y-2 flex-1 custom-scrollbar">
              {/* Coverage View */}
              {statsModal.type === 'coverage' &&
                (filteredCoverageData.length > 0 ? (
                  filteredCoverageData.map((shop) => (
                    <div
                      key={shop._id}
                      className="p-3 rounded-lg border border-slate-200 hover:border-red-300 bg-white hover:bg-red-50/20 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs group"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-xs font-semibold text-slate-800 truncate group-hover:text-red-900 transition-colors">
                            {shop.shopName}
                          </h4>
                          {shop.district && (
                            <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-slate-100 text-slate-700">
                              {shop.district}
                            </span>
                          )}
                          {shop.taluk && (
                            <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                              Taluk: {shop.taluk}
                            </span>
                          )}
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${shop.isAudited
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : 'bg-amber-100 text-amber-800 border border-amber-300'
                              }`}
                          >
                            {shop.isAudited ? 'Audited in Period' : 'Pending Coverage'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 text-[11px] text-slate-500 font-normal">
                          {shop.address && <span>{shop.address}</span>}
                          {shop.ownerName && <span>Owner: {shop.ownerName}</span>}
                          {shop.phone && <span>Tel: {shop.phone}</span>}
                        </div>

                        {shop.isAudited && (
                          <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-600 font-medium">
                            {shop.rating != null && (
                              <span className="text-amber-600">★ {shop.rating} / 5</span>
                            )}
                            {shop.percentage != null && (
                              <span className="text-emerald-700">({shop.percentage}%)</span>
                            )}
                            {shop.grade && (
                              <span className="px-1 bg-slate-100 rounded text-slate-700 font-semibold">
                                Grade {shop.grade}
                              </span>
                            )}
                            {shop.latestAudit?.auditDate && (
                              <span className="text-slate-400 font-normal">
                                Latest: {dayjs(shop.latestAudit.auditDate).format('DD MMM YYYY')}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {shop.latestAudit?._id && (
                          <Link
                            to={`/audit-v2/detail/${shop.latestAudit._id}`}
                            onClick={closeStatsModal}
                            className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-md transition-colors"
                          >
                            View Audit
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            closeStatsModal();
                            navigate(`/myshop/${shop._id}`);
                          }}
                          className="px-2.5 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-medium rounded-md shadow-xs transition-colors cursor-pointer"
                        >
                          View Shop
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-10 text-slate-400">
                    <ClipboardDocumentCheckIcon className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <p className="text-xs">No matching outlets found in coverage filter.</p>
                  </div>
                ))}

              {/* Quality View */}
              {statsModal.type === 'quality' &&
                (filteredQualityData.length > 0 ? (
                  filteredQualityData.map((shop, i) => (
                    <div
                      key={shop._id || i}
                      className="p-3 rounded-lg border border-slate-200 hover:border-amber-300 bg-white hover:bg-amber-50/20 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs group"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-xs font-semibold text-slate-800 truncate group-hover:text-amber-900 transition-colors">
                            {shop.shopName}
                          </h4>
                          {shop.district && (
                            <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-slate-100 text-slate-700">
                              {shop.district}
                            </span>
                          )}
                          {shop.taluk && (
                            <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                              Taluk: {shop.taluk}
                            </span>
                          )}
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${shop.tier === 'pinnacle'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : shop.tier === 'healthy'
                                  ? 'bg-teal-100 text-teal-800 border border-teal-300'
                                  : shop.tier === 'watchlist'
                                    ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                    : 'bg-rose-100 text-rose-800 border border-rose-300'
                              }`}
                          >
                            Grade {shop.grade || (shop.tier === 'pinnacle' ? 'A+' : shop.tier === 'healthy' ? 'A' : shop.tier === 'watchlist' ? 'B' : 'C/D')}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 text-[11px] text-slate-500 font-normal">
                          {shop.address && <span>{shop.address}</span>}
                          {shop.phone && <span>Tel: {shop.phone}</span>}
                          {shop.auditCount && <span>{shop.auditCount} Audits Recorded</span>}
                          {shop.latestAuditDate && (
                            <span>Latest: {dayjs(shop.latestAuditDate).format('DD MMM YYYY')}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <div className="flex items-baseline gap-1 justify-end">
                            <span className="text-base font-bold text-amber-600">{shop.averageRating ?? '—'}</span>
                            <span className="text-[10px] text-slate-400">/ 5</span>
                          </div>
                          <span className="text-[10px] font-medium text-slate-500">
                            {shop.percentage ? `${shop.percentage}%` : `${Math.round(((shop.averageRating || 0) / 5) * 100)}%`}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            closeStatsModal();
                            navigate(`/myshop/${shop._id}`);
                          }}
                          className="px-2.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium rounded-md shadow-xs transition-colors cursor-pointer"
                        >
                          View Shop
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-10 text-slate-400">
                    <FaStar className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <p className="text-xs">No outlets found matching selected quality filter.</p>
                  </div>
                ))}

              {/* Duration View */}
              {statsModal.type === 'duration' &&
                (filteredDurationData.length > 0 ? (
                  filteredDurationData.map((audit) => (
                    <div
                      key={audit._id}
                      className="p-3 rounded-lg border border-slate-200 hover:border-indigo-300 bg-white hover:bg-indigo-50/20 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs group"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-xs font-semibold text-slate-800 truncate group-hover:text-indigo-900 transition-colors">
                            {audit.shop?.shopName || 'Outlet'}
                          </h4>
                          {audit.shop?.district && (
                            <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-slate-100 text-slate-700">
                              {audit.shop.district}
                            </span>
                          )}
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${audit.withinSLA
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : 'bg-rose-100 text-rose-800 border border-rose-300'
                              }`}
                          >
                            {audit.withinSLA ? 'Within 45m SLA' : `Over SLA (+${audit.calculatedDuration - 45}m)`}
                          </span>
                          {audit.overallGrade && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-700">
                              Grade {audit.overallGrade}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 text-[11px] text-slate-500 font-normal">
                          <span>Auditor: <strong className="text-slate-700">{audit.auditor?.name || '—'}</strong></span>
                          {audit.inTime && <span>In: {dayjs(audit.inTime).format('hh:mm A')}</span>}
                          {audit.outTime && <span>Out: {dayjs(audit.outTime).format('hh:mm A')}</span>}
                          <span>Date: {dayjs(audit.auditDate).format('DD MMM YYYY')}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <span className={`text-base font-bold ${audit.withinSLA ? 'text-indigo-600' : 'text-rose-600'}`}>
                            {audit.calculatedDuration}
                          </span>
                          <span className="text-[10px] text-slate-400 ml-0.5">mins</span>
                        </div>
                        <Link
                          to={`/audit-v2/detail/${audit._id}`}
                          onClick={closeStatsModal}
                          className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium rounded-md shadow-xs transition-colors"
                        >
                          Report
                        </Link>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-10 text-slate-400">
                    <ClockIcon className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <p className="text-xs">No audit records found matching duration criteria.</p>
                  </div>
                ))}

              {/* Alerts View */}
              {statsModal.type === 'alerts' &&
                (filteredAlertsData.length > 0 ? (
                  filteredAlertsData.map((item, i) => (
                    <div
                      key={item._id || i}
                      className="p-3 rounded-lg border border-slate-200 hover:border-purple-300 bg-white hover:bg-purple-50/20 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs group"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-xs font-semibold text-slate-800 truncate group-hover:text-purple-900 transition-colors">
                            {item.title}
                          </h4>
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${item.alertType === 'expired'
                                ? 'bg-purple-100 text-purple-800 border border-purple-300'
                                : 'bg-rose-100 text-rose-800 border border-rose-300'
                              }`}
                          >
                            {item.alertType === 'expired' ? 'Expired Product Alert' : 'Complaint SLA'}
                          </span>
                          {item.badge && (
                            <span className="text-[10px] font-medium text-slate-600 bg-slate-100 px-1.5 py-0.2 rounded">
                              {item.badge}
                            </span>
                          )}
                        </div>

                        {item.alertType === 'expired' && item.expiredProducts && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {item.expiredProducts.slice(0, 4).map((ep, epIdx) => (
                              <span key={epIdx} className="text-[10px] bg-purple-50 text-purple-700 border border-purple-200 px-1.5 py-0.2 rounded">
                                {ep.name}: {ep.details}
                              </span>
                            ))}
                          </div>
                        )}

                        {item.alertType === 'complaint' && (
                          <div className="mt-1 text-[11px] text-slate-600 font-normal">
                            {(item.complaint || item.complaintText) && (
                              <p className="text-slate-800 font-medium line-clamp-2">
                                {item.complaint || item.complaintText}
                              </p>
                            )}
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 text-[10px] text-slate-500">
                              <span>
                                Status: <strong className="text-slate-700">{item.status}</strong>
                              </span>
                              {item.targetDate && (
                                <span className={item.isOverdue ? 'text-rose-600 font-semibold' : ''}>
                                  Target SLA: {dayjs(item.targetDate).format('DD MMM YYYY')}
                                </span>
                              )}
                              {item.responsibility?.name && (
                                <span>Assignee: <strong className="text-slate-700">{item.responsibility.name}</strong></span>
                              )}
                              {item.registeredBy?.name && (
                                <span>Reported By: {item.registeredBy.name}</span>
                              )}
                            </div>
                            {item.remarks && (
                              <p className="mt-0.5 text-[10px] text-slate-500 italic line-clamp-1">
                                Note: {item.remarks}
                              </p>
                            )}
                          </div>
                        )}

                        <p className="text-[10px] text-slate-400 mt-1 font-normal">
                          Logged: {dayjs(item.date).format('DD MMM YYYY')}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {item.alertType === 'expired' && (
                          <button
                            type="button"
                            onClick={() => {
                              closeStatsModal();
                              setExpiredModal({ isOpen: true, shopData: item });
                            }}
                            className="px-2.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-medium rounded-md shadow-xs transition-colors cursor-pointer"
                          >
                            Inspect Items
                          </button>
                        )}
                        {item.alertType === 'complaint' && (
                          <button
                            type="button"
                            onClick={() => {
                              closeStatsModal();
                              setActiveTab('complaints');
                            }}
                            className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium rounded-md shadow-xs transition-colors cursor-pointer"
                          >
                            View Complaint
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-10 text-slate-400">
                    <FaStoreSlash className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <p className="text-xs">No urgent alerts found in selected category.</p>
                  </div>
                ))}

              {/* Lifecycle View */}
              {statsModal.type === 'lifecycle' &&
                (filteredLifecycleData.length > 0 ? (
                  filteredLifecycleData.map((audit) => (
                    <div
                      key={audit._id}
                      className="p-3 rounded-lg border border-slate-200 hover:border-emerald-300 bg-white hover:bg-emerald-50/20 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs group"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-xs font-semibold text-slate-800 truncate group-hover:text-emerald-900 transition-colors">
                            {audit.shop?.shopName || 'Outlet'}
                          </h4>
                          {audit.shop?.district && (
                            <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-slate-100 text-slate-700">
                              {audit.shop.district}
                            </span>
                          )}
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded capitalize ${audit.normStatus === 'approved'
                                ? 'bg-cyan-100 text-cyan-800 border border-cyan-300'
                                : audit.normStatus === 'completed'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  : audit.normStatus === 'pending_approval'
                                    ? 'bg-purple-100 text-purple-800 border border-purple-300'
                                    : audit.normStatus === 'in_progress'
                                      ? 'bg-blue-100 text-blue-800 border border-blue-300'
                                      : 'bg-amber-100 text-amber-800 border border-amber-300'
                              }`}
                          >
                            {audit.normStatus === 'approved' ? 'Approved' : audit.normStatus.replace('_', ' ')}
                          </span>
                          {audit.overallGrade && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-700">
                              Grade {audit.overallGrade}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 text-[11px] text-slate-500 font-normal">
                          <span>Auditor: <strong className="text-slate-700">{audit.auditor?.name || '—'}</strong></span>
                          <span>Audit Date: {dayjs(audit.auditDate).format('DD MMM YYYY')}</span>
                          {audit.durationMinutes && <span>Duration: {audit.durationMinutes}m</span>}
                          {audit.signaturedBy && (
                            <span className="text-[10px] bg-slate-100 text-slate-600 px-1 rounded">
                              Signed: {audit.signaturedBy}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {(audit.normStatus === 'completed' || audit.normStatus === 'approved' || audit.normStatus === 'pending_approval') && (
                          <Link
                            to={`/report-v2/${audit._id}`}
                            onClick={closeStatsModal}
                            className={`px-2.5 py-1.5 text-white text-xs font-medium rounded-md shadow-xs transition-colors ${audit.normStatus === 'approved'
                                ? 'bg-cyan-600 hover:bg-cyan-700'
                                : audit.normStatus === 'pending_approval'
                                  ? 'bg-purple-600 hover:bg-purple-700'
                                  : 'bg-emerald-600 hover:bg-emerald-700'
                              }`}
                          >
                            {audit.normStatus === 'pending_approval' ? 'Review' : 'Report'}
                          </Link>
                        )}
                        {audit.shop?._id && (
                          <button
                            type="button"
                            onClick={() => {
                              closeStatsModal();
                              navigate(`/myshop/${audit.shop._id}`);
                            }}
                            className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-md transition-colors cursor-pointer"
                          >
                            Shop
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-10 text-slate-400">
                    <FaTasks className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <p className="text-xs">No audits found in selected lifecycle status.</p>
                  </div>
                ))}
            </div>

            {/* Modal Footer */}
            <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs">
              <span className="text-[11px] text-slate-500 font-normal">
                {statsModal.type === 'coverage' && (
                  <>Displaying <strong className="text-slate-700">{filteredCoverageData.length}</strong> of {coverageData.length} network outlets</>
                )}
                {statsModal.type === 'quality' && (
                  <>Displaying <strong className="text-slate-700">{filteredQualityData.length}</strong> of {qualityData.length} rated outlets</>
                )}
                {statsModal.type === 'duration' && (
                  <>Displaying <strong className="text-slate-700">{filteredDurationData.length}</strong> of {durationData.length} tracked audits</>
                )}
                {statsModal.type === 'alerts' && (
                  <>Displaying <strong className="text-slate-700">{filteredAlertsData.length}</strong> of {alertsData.all.length} urgent alerts</>
                )}
                {statsModal.type === 'lifecycle' && (
                  <>Displaying <strong className="text-slate-700">{filteredLifecycleData.length}</strong> of {lifecycleData.length} lifecycle audits</>
                )}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportStatsCSV}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors shadow-2xs cursor-pointer"
                >
                  <ArrowDownTrayIcon className="w-3.5 h-3.5 text-slate-500" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={closeStatsModal}
                  className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-md text-xs font-medium transition-colors shadow-xs cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* ── Section Performance Outlets Breakdown Modal ── */}
      {selectedSectionForModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-xl max-w-3xl sm:max-w-4xl w-full shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[88vh] animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="px-4 py-3 border-b border-amber-100 bg-gradient-to-r from-amber-50 to-orange-50 flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg bg-amber-500 text-white shadow-2xs">
                  <FaLightbulb className="w-4 h-4" />
                </span>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-semibold text-slate-800">
                      {selectedSectionForModal.sectionName} — Outlets Performance
                    </h3>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.2 rounded-full border ${selectedSectionForModal.avgPercentage >= 80
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                          : selectedSectionForModal.avgPercentage >= 65
                            ? 'bg-amber-100 text-amber-800 border-amber-200'
                            : 'bg-rose-100 text-rose-800 border-rose-200'
                        }`}
                    >
                      {selectedSectionForModal.avgPercentage}% Avg Compliance
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 font-normal mt-0.5">
                    Individual outlet scores and compliance status for "{selectedSectionForModal.sectionName}"
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSectionForModal(null)}
                className="text-slate-400 hover:text-slate-700 bg-white/80 hover:bg-white rounded-full p-1.5 shadow-2xs transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <XMarkIcon className="w-4 h-4" />
              </button>
            </div>

            {/* Toolbar */}
            <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="relative flex-1">
                <MagnifyingGlassIcon className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search outlets by name, district, or taluk..."
                  value={sectionModalSearch}
                  onChange={(e) => setSectionModalSearch(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 text-xs bg-white rounded-md border border-slate-200 outline-none focus:ring-1 focus:ring-amber-500 font-normal"
                />
                {sectionModalSearch && (
                  <button
                    type="button"
                    onClick={() => setSectionModalSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Sub-tabs */}
              <div className="flex items-center gap-1 bg-white p-0.5 rounded-md border border-slate-200 text-xs font-normal overflow-x-auto">
                {(() => {
                  const modalShops = selectedSectionForModal.shops || [];
                  const allCount = modalShops.length || selectedSectionForModal.count || 0;
                  const critCount =
                    selectedSectionForModal.criticalShopsCount != null
                      ? selectedSectionForModal.criticalShopsCount
                      : modalShops.filter((s) => (s.percentage || 0) < 65).length;
                  const modCount =
                    selectedSectionForModal.moderateShopsCount != null
                      ? selectedSectionForModal.moderateShopsCount
                      : modalShops.filter((s) => (s.percentage || 0) >= 65 && (s.percentage || 0) < 80).length;
                  const healthyCount =
                    selectedSectionForModal.healthyShopsCount != null
                      ? selectedSectionForModal.healthyShopsCount
                      : modalShops.filter((s) => (s.percentage || 0) >= 80).length;
                  const missingCount =
                    selectedSectionForModal.missingCount != null
                      ? selectedSectionForModal.missingCount
                      : (selectedSectionForModal.missingShops || []).length;
                  const unauditedCount =
                    selectedSectionForModal.unauditedCount != null
                      ? selectedSectionForModal.unauditedCount
                      : (selectedSectionForModal.unauditedShops || []).length;

                  return [
                    { id: 'all', label: `Audited (${allCount})` },
                    { id: 'critical', label: `Critical (<65%) (${critCount})` },
                    { id: 'moderate', label: `Moderate (65-79%) (${modCount})` },
                    { id: 'healthy', label: `Healthy (>=80%) (${healthyCount})` },
                    { id: 'missing', label: `Missing Section (${missingCount})` },
                    { id: 'unaudited', label: `Unaudited (${unauditedCount})` },
                  ];
                })().map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSectionModalTab(tab.id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-all cursor-pointer ${sectionModalTab === tab.id
                        ? tab.id === 'missing'
                          ? 'bg-amber-600 text-white shadow-2xs font-semibold'
                          : 'bg-slate-800 text-white shadow-2xs'
                        : tab.id === 'missing'
                          ? 'text-amber-800 bg-amber-50 hover:bg-amber-100 font-semibold border border-amber-200'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Body */}
            <div className="p-4 overflow-y-auto space-y-2 flex-1 custom-scrollbar">
              {filteredSectionShops.length > 0 ? (
                filteredSectionShops.map((shop, i) => {
                  const isMissing = shop.healthStatus === 'missing';
                  const isUnaudited = shop.healthStatus === 'unaudited';
                  const isCrit = !isMissing && !isUnaudited && (shop.percentage || 0) < 65;
                  const isMod = !isMissing && !isUnaudited && (shop.percentage || 0) >= 65 && (shop.percentage || 0) < 80;

                  return (
                    <div
                      key={shop.auditId || shop.shopId || i}
                      className={`p-3 rounded-lg border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs group ${isMissing
                          ? 'border-amber-300 bg-amber-50/20 hover:bg-amber-50/40 hover:border-amber-400'
                          : isUnaudited
                            ? 'border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300'
                            : isCrit
                              ? 'border-rose-200 bg-white hover:bg-rose-50/20 hover:border-rose-300'
                              : isMod
                                ? 'border-amber-200 bg-white hover:bg-amber-50/20 hover:border-amber-300'
                                : 'border-slate-200 bg-white hover:bg-emerald-50/20 hover:border-emerald-300'
                        }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-xs font-semibold text-slate-800 truncate group-hover:text-amber-900 transition-colors">
                            {shop.shopName}
                          </h4>
                          {shop.district && (
                            <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-slate-100 text-slate-700">
                              {shop.district}
                            </span>
                          )}
                          {shop.taluk && (
                            <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                              Taluk: {shop.taluk}
                            </span>
                          )}
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${isMissing
                                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                : isUnaudited
                                  ? 'bg-slate-100 text-slate-700 border border-slate-300'
                                  : isCrit
                                    ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                    : isMod
                                      ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                      : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              }`}
                          >
                            {isMissing
                              ? 'Section Missing from Audit'
                              : isUnaudited
                                ? 'Not Audited In Period'
                                : isCrit
                                  ? 'Critical Risk'
                                  : isMod
                                    ? 'Moderate Compliance'
                                    : 'Healthy SOP'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 text-[11px] text-slate-500 font-normal">
                          {shop.address && <span>{shop.address}</span>}
                          {shop.auditorName && (
                            <span>Auditor: <strong className="text-slate-700">{shop.auditorName}</strong></span>
                          )}
                          {shop.auditDate && <span>Audited: {dayjs(shop.auditDate).format('DD MMM YYYY')}</span>}
                          {isMissing && shop.reason && (
                            <span className="text-amber-700 font-medium">{shop.reason}</span>
                          )}
                          {isUnaudited && <span>Status: Pending Audit Visit</span>}
                          {shop.score != null && shop.maxScore != null && (
                            <span>Score: {shop.score} / {shop.maxScore} pts</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <div className="flex items-baseline gap-1 justify-end">
                            <span
                              className={`text-base font-bold ${isMissing
                                  ? 'text-amber-600 text-xs'
                                  : isUnaudited
                                    ? 'text-slate-400 text-xs'
                                    : isCrit
                                      ? 'text-rose-600'
                                      : isMod
                                        ? 'text-amber-600'
                                        : 'text-emerald-600'
                                }`}
                            >
                              {isMissing ? 'Missing' : isUnaudited ? 'Unaudited' : shop.percentage != null ? `${shop.percentage}%` : '—'}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400">
                            {isMissing ? 'Section Status' : isUnaudited ? 'Coverage' : 'Section Score'}
                          </span>
                        </div>

                        {shop.auditId && (
                          <Link
                            to={`/report-v2/${shop.auditId}`}
                            onClick={() => setSelectedSectionForModal(null)}
                            className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-md transition-colors"
                          >
                            Audit Report
                          </Link>
                        )}
                        {shop.shopId && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSectionForModal(null);
                              navigate(`/myshop/${shop.shopId}`);
                            }}
                            className="px-2.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium rounded-md shadow-xs transition-colors cursor-pointer"
                          >
                            View Shop
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-10 text-slate-400">
                  <FaLightbulb className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <p className="text-xs">No outlets found matching selected filter criteria.</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs">
              <span className="text-[11px] text-slate-500 font-normal">
                Displaying <strong className="text-slate-700">{filteredSectionShops.length}</strong> outlets in{' '}
                <strong className="capitalize text-slate-700">{sectionModalTab}</strong> filter
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportSectionShopsCSV}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors shadow-2xs cursor-pointer"
                >
                  <ArrowDownTrayIcon className="w-3.5 h-3.5 text-slate-500" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedSectionForModal(null)}
                  className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-md text-xs font-medium transition-colors shadow-xs cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
