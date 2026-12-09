import React, { useState, useEffect, useMemo } from 'react';
import {
  FaTachometerAlt,
  FaStore,
  FaClipboardCheck,
  FaUser,
  FaSignOutAlt,
  FaTools,
  FaAngleDown,
  FaRoute,
  FaPhoneAlt,
  FaFileAlt,
  FaFingerprint,
  FaCalendarMinus,
  FaMobileAlt,
  FaSlidersH,
  FaTimes,
  FaCalendarAlt,
  FaCommentDots,
  FaBoxes,
  FaChevronRight,
  FaHeadset,
  FaMoneyCheckAlt,
} from 'react-icons/fa';
import { AiOutlineAudit } from 'react-icons/ai';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import logo from '../Assets/logo01.png';
import { useAuth } from '../context/AuthProvider';
import { logout } from '../API/auth';
import toast from 'react-hot-toast';

const SideMenu = ({ isMobileMenuOpen, setIsMobileMenuOpen }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, setLogin } = useAuth();
  const [openDropdowns, setOpenDropdowns] = useState({});

  // Menu categorization structure
  const RAW_SECTIONS = [
    {
      title: 'Overview',
      items: [
        { name: 'Dashboard', icon: FaTachometerAlt, path: '/dashboard' },
      ],
    },
    {
      title: 'Audit & Quality',
      items: [
        { name: 'Audits', icon: FaClipboardCheck, path: '/audit' },
        { name: 'Schedule Audit', icon: FaCalendarAlt, path: '/schedule-audit' },
        { name: 'Reports', icon: FaFileAlt, path: '/reports' },
        { name: 'Audit Config', icon: FaSlidersH, path: '/audit-config' },
      ],
    },
    {
      title: 'Franchise & Operations',
      items: [
        { name: 'My Shops', icon: FaStore, path: '/myshop' },
        {
          name: 'Asset Management',
          icon: FaBoxes,
          path: '/assets',
          isNew: true,
        },
        {
          name: 'Routes',
          icon: FaRoute,
          subRoutes: [
            { name: 'Create Routes', path: '/routes' },
            { name: 'Set Routes', path: '/set-routes' },
          ],
        },
        { name: 'Devices', icon: FaMobileAlt, path: '/devices' },
      ],
    },
    {
      title: 'Workforce & HR',
      items: [
        { name: 'Employees', icon: AiOutlineAudit, path: '/employees' },
        {
          name: 'Attendance',
          icon: FaFingerprint,
          subRoutes: [
            { name: 'My Attendance', path: '/attendance' },
            { name: 'Manage Attendance', path: '/attendance-management' },
          ],
        },
        {
          name: 'Requests & Leaves',
          icon: FaCalendarMinus,
          subRoutes: [
            { name: 'My Requests', path: '/my-requests' },
            { name: 'Manage Requests', path: '/manage-requests' },
          ],
        },
        {
          name: 'Payroll',
          icon: FaMoneyCheckAlt,
          subRoutes: [
            { name: 'My Payslips', path: '/my-payroll' },
            { name: 'Manage Payroll', path: '/payroll-management' },
          ],
        },
      ],
    },
    {
      title: 'Support & Settings',
      items: [
        {
          name: 'Complaints',
          icon: FaCommentDots,
          subRoutes: [
            { name: 'My Complaints', path: '/complaint-request' },
            { name: 'Manage Complaints', path: '/complaint-management' },
          ],
        },
        { name: 'Settings', icon: FaTools, path: '/setting' },
        { name: 'Profile', icon: FaUser, path: '/profile' },
      ],
    },
  ];

  // Filter sections and items based on role and permissions
  const filteredSections = useMemo(() => {
    if (!user) return [];

    const isSuperAdmin = user.role === 'super-admin';
    const userPerms = user.permissions || [];

    return RAW_SECTIONS.map((section) => {
      const allowedItems = section.items
        .map((item) => {
          if (item.subRoutes) {
            if (isSuperAdmin) return item;
            const validSubs = item.subRoutes.filter((s) => 
              userPerms.includes(s.path) ||
              (s.path === '/my-requests' && userPerms.includes('/leave-request')) ||
              (s.path === '/manage-requests' && userPerms.includes('/leave-management'))
            );
            if (validSubs.length > 0) {
              return { ...item, subRoutes: validSubs };
            }
            return null;
          }

          if (isSuperAdmin || item.path === '/profile') {
            return item;
          }

          return userPerms.includes(item.path) ? item : null;
        })
        .filter(Boolean);

      return allowedItems.length > 0 ? { ...section, items: allowedItems } : null;
    }).filter(Boolean);
  }, [user]);

  // Toggle dropdown sub-routes
  const toggleDropdown = (itemName) => {
    setOpenDropdowns((prev) => ({
      ...prev,
      [itemName]: !prev[itemName],
    }));
  };

  // Auto-expand dropdown when current route matches a subRoute
  useEffect(() => {
    const currentPath = location.pathname;
    const newOpens = {};

    filteredSections.forEach((sec) => {
      sec.items.forEach((item) => {
        if (item.subRoutes && item.subRoutes.some((s) => s.path === currentPath)) {
          newOpens[item.name] = true;
        }
      });
    });

    if (Object.keys(newOpens).length > 0) {
      setOpenDropdowns((prev) => ({ ...prev, ...newOpens }));
    }

    setIsMobileMenuOpen(false);
  }, [location.pathname, filteredSections, setIsMobileMenuOpen]);

  const handleLogout = () => {
    logout()
      .then((res) => {
        localStorage.removeItem('token');
        navigate('/');
        setLogin(false);
        toast.success(res.message || 'Logged out successfully');
      })
      .catch((err) => {
        console.error(err);
      });
  };

  return (
    <div>
      {/* Sidebar Drawer */}
      <aside
        className={`fixed top-0 left-0 inset-y-0 z-50 h-screen w-64 bg-white border-r border-slate-200/80 shadow-xl lg:shadow-none flex flex-col transition-transform duration-300 ease-in-out ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        {/* Top Branding Header */}
        <div className="p-3.5 border-b border-slate-100 flex items-center justify-between shrink-0">
          <Link
            to="/dashboard"
            onClick={() => setIsMobileMenuOpen(false)}
            className="flex items-center gap-2.5 group"
          >
            <div className="relative">
              <img
                src={logo}
                alt="CHITRA COFFEE"
                className="h-9 w-9 rounded-xl object-cover ring-2 ring-red-500/20 shadow-2xs group-hover:ring-red-500/40 transition-all"
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full"></span>
            </div>
            <div>
              <div className="flex items-center gap-1">
                <span className="font-bold text-slate-900 text-xs tracking-tight">
                  CHITRA COFFEE
                </span>
              </div>
              <span className="text-[10px] font-semibold text-red-600 block tracking-wider uppercase">
                Audit & Ops Suite
              </span>
            </div>
          </Link>

          {/* Close drawer on mobile */}
          <button
            type="button"
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 lg:hidden focus:outline-none cursor-pointer"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-label="Close menu"
          >
            <FaTimes className="w-4 h-4" />
          </button>
        </div>

        {/* User Mini Profile Card */}
        <div className="px-3 py-2.5 border-b border-slate-100 bg-slate-50/60 shrink-0">
          <Link
            to="/profile"
            onClick={() => setIsMobileMenuOpen(false)}
            className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200/80 hover:border-red-300 hover:bg-red-50/20 transition-all shadow-2xs group"
          >
            <div className="min-w-0 flex-1 pr-2">
              <p className="text-xs font-bold text-slate-800 truncate group-hover:text-red-700 transition-colors">
                {user?.name || 'Administrator'}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span
                  className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded ${
                    user?.role === 'super-admin'
                      ? 'bg-red-100 text-red-800 border border-red-200'
                      : user?.role === 'auditor'
                      ? 'bg-blue-100 text-blue-800 border border-blue-200'
                      : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  }`}
                >
                  {user?.role?.replace('-', ' ') || 'Staff'}
                </span>
                <span className="text-[10px] text-slate-400 font-normal truncate">
                  {user?.email?.split('@')[0]}
                </span>
              </div>
            </div>
            <FaChevronRight className="w-3 h-3 text-slate-400 group-hover:text-red-600 group-hover:translate-x-0.5 transition-all shrink-0" />
          </Link>
        </div>

        {/* Scrollable Navigation Sections */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-2 space-y-4 custom-scrollbar">
          {filteredSections.map((section, sIdx) => (
            <div key={section.title || sIdx} className="space-y-0.5">
              {/* Section Header */}
              <div className="px-2 pt-1 pb-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                {section.title}
              </div>

              {/* Section Items */}
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const hasSubRoutes = Array.isArray(item.subRoutes) && item.subRoutes.length > 0;
                  const isDropdownOpen = !!openDropdowns[item.name];

                  if (hasSubRoutes) {
                    const isAnySubActive = item.subRoutes.some(
                      (s) => location.pathname === s.path
                    );

                    return (
                      <div key={item.name} className="space-y-0.5">
                        <button
                          type="button"
                          onClick={() => toggleDropdown(item.name)}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            isAnySubActive
                              ? 'bg-red-50/80 text-red-700 font-bold'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`p-1 rounded-md shrink-0 transition-colors ${
                                isAnySubActive
                                  ? 'bg-red-100 text-red-600'
                                  : 'text-slate-400 group-hover:text-slate-600'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </span>
                            <span className="truncate">{item.name}</span>
                          </div>

                          <FaAngleDown
                            className={`w-3 h-3 text-slate-400 transition-transform duration-200 shrink-0 ${
                              isDropdownOpen ? 'rotate-180 text-slate-600' : ''
                            }`}
                          />
                        </button>

                        {/* Collapsible Subroutes */}
                        {isDropdownOpen && (
                          <div className="ml-4 pl-3 border-l-2 border-slate-100 space-y-0.5 py-0.5">
                            {item.subRoutes.map((sub) => {
                              const isSubActive = location.pathname === sub.path;

                              return (
                                <Link
                                  key={sub.name}
                                  to={sub.path}
                                  onClick={() => setIsMobileMenuOpen(false)}
                                  className={`block px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-all ${
                                    isSubActive
                                      ? 'bg-red-600 text-white font-semibold shadow-2xs'
                                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/70'
                                  }`}
                                >
                                  {sub.name}
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  }

                  // Single Link Item
                  const isActive = location.pathname === item.path;

                  return (
                    <Link
                      key={item.name}
                      to={item.path}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all group ${
                        isActive
                          ? 'bg-gradient-to-r from-red-600 to-red-500 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`p-1 rounded-md shrink-0 transition-colors ${
                            isActive
                              ? 'text-white'
                              : 'text-slate-400 group-hover:text-red-600'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <span className="truncate">{item.name}</span>
                      </div>

                      {item.isNew && !isActive && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                          NEW
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Compact Footer Section */}
        <div className="p-2.5 border-t border-slate-100 bg-slate-50/70 shrink-0 space-y-2">
          {/* Support Helpline Pill */}
          <a
            href="tel:+919363959787"
            className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-white border border-slate-200/80 hover:border-red-300 text-slate-700 hover:text-red-700 transition-all text-xs shadow-2xs group"
            title="Call Azero CCB Support"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="p-1 bg-red-50 text-red-600 rounded-md">
                <FaHeadset className="w-3 h-3 group-hover:animate-pulse" />
              </span>
              <div className="min-w-0">
                <span className="text-[10px] text-slate-400 font-medium block">
                  Support Helpline
                </span>
                <span className="text-xs font-bold text-slate-800 group-hover:text-red-700">
                  +91 9363 95 9787
                </span>
              </div>
            </div>
            <FaPhoneAlt className="w-2.5 h-2.5 text-slate-400 group-hover:text-red-600" />
          </a>

          {/* Logout Button */}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-red-300 bg-white hover:bg-red-50/60 text-slate-600 hover:text-red-700 text-xs font-semibold transition-all cursor-pointer shadow-2xs"
          >
            <FaSignOutAlt className="w-3.5 h-3.5 text-slate-400 group-hover:text-red-600" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Backdrop Overlay */}
      {isMobileMenuOpen && (
        <div
          onClick={() => setIsMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden transition-opacity"
        ></div>
      )}
    </div>
  );
};

export default SideMenu;
