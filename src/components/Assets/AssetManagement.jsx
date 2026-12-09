import React, { useEffect, useState, useMemo } from "react";
import {
  getAssetsAPI,
  getAssetStatsAPI,
  createAssetAPI,
  updateAssetAPI,
  assignAssetAPI,
  deleteAssetAPI,
} from "../../API/asset";
import { getAllAuditors } from "../../API/auditor";
import { getAllShops } from "../../API/shop";
import {
  FaBoxes,
  FaUserCheck,
  FaStore,
  FaTools,
  FaPlus,
  FaSearch,
  FaExchangeAlt,
  FaEdit,
  FaTrash,
  FaFileCsv,
  FaShieldAlt,
  FaCalendarAlt,
  FaInfoCircle,
  FaCheckCircle,
  FaExclamationTriangle,
  FaTimes,
} from "react-icons/fa";
import Loader from "../Loader";
import toast from "react-hot-toast";
import dayjs from "dayjs";

const CATEGORIES = [
  "Coffee & Brewing",
  "Kitchen & Cooking",
  "Refrigeration & Cooling",
  "POS & IT Equipment",
  "Furniture & Fixtures",
  "Safety & Utilities",
  "Other",
];

const STATUSES = [
  "Operational",
  "In Use",
  "Under Maintenance",
  "Damaged",
  "In Stock",
  "Decommissioned",
];

const CONDITIONS = ["Excellent", "Good", "Fair", "Damaged", "Needs Repair"];

const AssetManagement = () => {
  const [assets, setAssets] = useState([]);
  const [stats, setStats] = useState(null);
  const [shops, setShops] = useState([]);
  const [auditors, setAuditors] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCustodianTab, setActiveCustodianTab] = useState("all"); // 'all' | 'person' | 'shop' | 'unassigned'
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [conditionFilter, setConditionFilter] = useState("all");

  // Modals
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [isHandoverModalOpen, setIsHandoverModalOpen] = useState(false);
  const [selectedAssetForHandover, setSelectedAssetForHandover] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [assetToDelete, setAssetToDelete] = useState(null);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [selectedAssetForHistory, setSelectedAssetForHistory] = useState(null);

  // Form State
  const initialForm = {
    name: "",
    assetCode: "",
    category: "Coffee & Brewing",
    brand: "",
    modelNumber: "",
    serialNumber: "",
    purchaseDate: "",
    cost: "",
    warrantyExpiry: "",
    status: "In Use",
    condition: "Good",
    assignedType: "unassigned",
    assignedShop: "",
    assignedPerson: "",
    handoverNotes: "",
    assignedLocation: "",
    notes: "",
  };
  const [formData, setFormData] = useState(initialForm);

  // Handover Form State
  const [handoverData, setHandoverData] = useState({
    assignedType: "person",
    assignedShop: "",
    assignedPerson: "",
    handoverNotes: "",
    assignedLocation: "",
  });

  // Load Initial Data
  const fetchData = async () => {
    try {
      setLoading(true);
      const [assetsRes, statsRes, shopsRes, auditorsRes] = await Promise.all([
        getAssetsAPI({ limit: 200 }),
        getAssetStatsAPI(),
        getAllShops().catch(() => ({ data: [] })),
        getAllAuditors().catch(() => ({ data: [] })),
      ]);

      setAssets(assetsRes.data?.assets || []);
      setStats(statsRes.data || null);
      setShops(shopsRes.data || []);
      setAuditors(auditorsRes.data || []);
    } catch (err) {
      console.error("Failed to load asset data", err);
      toast.error(err.message || "Failed to load assets");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filtered Assets
  const filteredAssets = useMemo(() => {
    return assets.filter((asset) => {
      // Custodian / Who has that tab filter
      if (activeCustodianTab !== "all") {
        if (asset.assignedType !== activeCustodianTab) return false;
      }

      // Category filter
      if (categoryFilter !== "all" && asset.category !== categoryFilter) {
        return false;
      }

      // Status filter
      if (statusFilter !== "all" && asset.status !== statusFilter) {
        return false;
      }

      // Condition filter
      if (conditionFilter !== "all" && asset.condition !== conditionFilter) {
        return false;
      }

      // Search term
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchesName = (asset.name || "").toLowerCase().includes(q);
        const matchesCode = (asset.assetCode || "").toLowerCase().includes(q);
        const matchesBrand = (asset.brand || "").toLowerCase().includes(q);
        const matchesSerial = (asset.serialNumber || "").toLowerCase().includes(q);
        const matchesPerson = (asset.assignedPerson?.name || "").toLowerCase().includes(q);
        const matchesShop = (asset.assignedShop?.shopName || "").toLowerCase().includes(q);
        const matchesLocation = (asset.assignedLocation || "").toLowerCase().includes(q);

        return (
          matchesName ||
          matchesCode ||
          matchesBrand ||
          matchesSerial ||
          matchesPerson ||
          matchesShop ||
          matchesLocation
        );
      }

      return true;
    });
  }, [
    assets,
    activeCustodianTab,
    categoryFilter,
    statusFilter,
    conditionFilter,
    searchTerm,
  ]);

  // Open Add Modal
  const handleOpenAddModal = () => {
    setEditingAsset(null);
    setFormData(initialForm);
    setIsAddEditModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (asset) => {
    setEditingAsset(asset);
    setFormData({
      name: asset.name || "",
      assetCode: asset.assetCode || "",
      category: asset.category || "Other",
      brand: asset.brand || "",
      modelNumber: asset.modelNumber || "",
      serialNumber: asset.serialNumber || "",
      purchaseDate: asset.purchaseDate ? dayjs(asset.purchaseDate).format("YYYY-MM-DD") : "",
      cost: asset.cost != null ? asset.cost : "",
      warrantyExpiry: asset.warrantyExpiry ? dayjs(asset.warrantyExpiry).format("YYYY-MM-DD") : "",
      status: asset.status || "In Use",
      condition: asset.condition || "Good",
      assignedType: asset.assignedType || "unassigned",
      assignedShop: asset.assignedShop?._id || asset.assignedShop || "",
      assignedPerson: asset.assignedPerson?._id || asset.assignedPerson || "",
      handoverNotes: asset.handoverNotes || "",
      assignedLocation: asset.assignedLocation || "",
      notes: asset.notes || "",
    });
    setIsAddEditModalOpen(true);
  };

  // Open Handover / Custodian Reassign Modal
  const handleOpenHandoverModal = (asset) => {
    setSelectedAssetForHandover(asset);
    setHandoverData({
      assignedType: asset.assignedType === "unassigned" ? "person" : asset.assignedType,
      assignedShop: asset.assignedShop?._id || asset.assignedShop || "",
      assignedPerson: asset.assignedPerson?._id || asset.assignedPerson || "",
      handoverNotes: "",
      assignedLocation: asset.assignedLocation || "",
    });
    setIsHandoverModalOpen(true);
  };

  // Open History Modal
  const handleOpenHistoryModal = (asset) => {
    setSelectedAssetForHistory(asset);
    setIsHistoryModalOpen(true);
  };

  // Submit Add / Edit
  const handleSubmitAddEdit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      return toast.error("Please enter asset name");
    }

    try {
      const payload = {
        ...formData,
        cost: formData.cost ? Number(formData.cost) : 0,
      };

      if (payload.assignedType === "unassigned") {
        delete payload.assignedShop;
        delete payload.assignedPerson;
      } else if (payload.assignedType === "shop") {
        if (!payload.assignedShop) return toast.error("Please select a shop");
        delete payload.assignedPerson;
      } else if (payload.assignedType === "person") {
        if (!payload.assignedPerson) return toast.error("Please select an employee / auditor");
        delete payload.assignedShop;
      }

      if (editingAsset) {
        await updateAssetAPI(editingAsset._id, payload);
        toast.success("Asset updated successfully");
      } else {
        await createAssetAPI(payload);
        toast.success("Asset created successfully");
      }

      setIsAddEditModalOpen(false);
      fetchData();
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Failed to save asset");
    }
  };

  // Submit Handover / Reassign
  const handleSubmitHandover = async (e) => {
    e.preventDefault();
    if (!selectedAssetForHandover) return;

    if (handoverData.assignedType === "person" && !handoverData.assignedPerson) {
      return toast.error("Please select an employee / person");
    }
    if (handoverData.assignedType === "shop" && !handoverData.assignedShop) {
      return toast.error("Please select an outlet");
    }

    try {
      await assignAssetAPI(selectedAssetForHandover._id, handoverData);
      toast.success("Custodian updated successfully");
      setIsHandoverModalOpen(false);
      fetchData();
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Failed to transfer asset");
    }
  };

  // Delete Asset
  const handleDeleteAsset = async () => {
    if (!assetToDelete) return;
    try {
      await deleteAssetAPI(assetToDelete._id);
      toast.success("Asset deleted successfully");
      setIsDeleteModalOpen(false);
      setAssetToDelete(null);
      fetchData();
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Failed to delete asset");
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      "ASSET CODE",
      "ASSET NAME",
      "CATEGORY",
      "BRAND",
      "MODEL",
      "SERIAL NUMBER",
      "STATUS",
      "CONDITION",
      "CUSTODIAN TYPE",
      "ASSIGNED TO (WHO HAS THAT)",
      "ASSIGNED DATE",
      "LOCATION / NOTES",
      "COST",
      "WARRANTY EXPIRY",
    ];

    const rows = filteredAssets.map((a) => {
      let custodianName = "In Inventory / Stock";
      if (a.assignedType === "person") {
        custodianName = `${a.assignedPerson?.name || "Person"} (${a.assignedPerson?.role || "Staff"}) - Tel: ${a.assignedPerson?.phone || "—"}`;
      } else if (a.assignedType === "shop") {
        custodianName = `${a.assignedShop?.shopName || "Outlet"} (${a.assignedShop?.district || ""})`;
      }

      return [
        `"${a.assetCode || ""}"`,
        `"${(a.name || "").replace(/"/g, '""')}"`,
        `"${a.category || ""}"`,
        `"${a.brand || ""}"`,
        `"${a.modelNumber || ""}"`,
        `"${a.serialNumber || ""}"`,
        a.status || "",
        a.condition || "",
        a.assignedType || "",
        `"${custodianName.replace(/"/g, '""')}"`,
        a.assignedDate ? dayjs(a.assignedDate).format("YYYY-MM-DD") : "—",
        `"${(a.assignedLocation || a.handoverNotes || "").replace(/"/g, '""')}"`,
        a.cost || 0,
        a.warrantyExpiry ? dayjs(a.warrantyExpiry).format("YYYY-MM-DD") : "—",
      ];
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [
        ["CHITRA COFFEE - ASSET REGISTER & CUSTODIAN REPORT"],
        [`Generated On`, dayjs().format("YYYY-MM-DD HH:mm:ss")],
        [`Total Assets Exported`, filteredAssets.length],
        [""],
        headers,
        ...rows,
      ]
        .map((e) => e.join(","))
        .join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `CCB_Assets_Register_${dayjs().format("YYYYMMDD")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return <Loader />;
  }

  return (
    <div className=" min-h-screen text-slate-800 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-red-50 text-red-600 rounded-lg">
              <FaBoxes className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Asset & Machinery Management
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Track franchise equipment, brewing machinery, POS terminals, and see exactly{" "}
            <strong className="text-red-700">who currently holds each asset</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 shadow-2xs transition-colors cursor-pointer"
          >
            <FaFileCsv className="text-emerald-600 w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
          >
            <FaPlus className="w-3.5 h-3.5" />
            <span>Add New Asset</span>
          </button>
        </div>
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block">
            Total Assets
          </span>
          <div className="flex items-baseline justify-between mt-1.5">
            <span className="text-2xl font-bold text-slate-900">
              {stats?.totalAssets ?? assets.length}
            </span>
            <span className="p-1.5 bg-slate-100 text-slate-600 rounded-md text-xs">
              <FaBoxes />
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Registered in CCB</p>
        </div>

        <div
          onClick={() => setActiveCustodianTab("person")}
          className={`p-3.5 rounded-xl border transition-all cursor-pointer shadow-2xs ${activeCustodianTab === "person"
              ? "bg-purple-50/50 border-purple-400 ring-2 ring-purple-100"
              : "bg-white border-slate-200 hover:border-purple-300"
            }`}
        >
          <span className="text-[11px] font-medium text-purple-700 uppercase tracking-wider block">
            With Person
          </span>
          <div className="flex items-baseline justify-between mt-1.5">
            <span className="text-2xl font-bold text-purple-900">
              {stats?.assignmentBreakdown?.withPerson ??
                assets.filter((a) => a.assignedType === "person").length}
            </span>
            <span className="p-1.5 bg-purple-100 text-purple-700 rounded-md text-xs">
              <FaUserCheck />
            </span>
          </div>
          <p className="text-[10px] text-purple-600 font-medium mt-1">Held by Employee/Auditor</p>
        </div>

        <div
          onClick={() => setActiveCustodianTab("shop")}
          className={`p-3.5 rounded-xl border transition-all cursor-pointer shadow-2xs ${activeCustodianTab === "shop"
              ? "bg-blue-50/50 border-blue-400 ring-2 ring-blue-100"
              : "bg-white border-slate-200 hover:border-blue-300"
            }`}
        >
          <span className="text-[11px] font-medium text-blue-700 uppercase tracking-wider block">
            In Outlet / Shop
          </span>
          <div className="flex items-baseline justify-between mt-1.5">
            <span className="text-2xl font-bold text-blue-900">
              {stats?.assignmentBreakdown?.inShop ??
                assets.filter((a) => a.assignedType === "shop").length}
            </span>
            <span className="p-1.5 bg-blue-100 text-blue-700 rounded-md text-xs">
              <FaStore />
            </span>
          </div>
          <p className="text-[10px] text-blue-600 font-medium mt-1">Deployed in Cafes</p>
        </div>

        <div
          onClick={() => setActiveCustodianTab("unassigned")}
          className={`p-3.5 rounded-xl border transition-all cursor-pointer shadow-2xs ${activeCustodianTab === "unassigned"
              ? "bg-emerald-50/50 border-emerald-400 ring-2 ring-emerald-100"
              : "bg-white border-slate-200 hover:border-emerald-300"
            }`}
        >
          <span className="text-[11px] font-medium text-emerald-700 uppercase tracking-wider block">
            In Stock
          </span>
          <div className="flex items-baseline justify-between mt-1.5">
            <span className="text-2xl font-bold text-emerald-900">
              {stats?.assignmentBreakdown?.inStock ??
                assets.filter((a) => a.assignedType === "unassigned").length}
            </span>
            <span className="p-1.5 bg-emerald-100 text-emerald-700 rounded-md text-xs">
              <FaCheckCircle />
            </span>
          </div>
          <p className="text-[10px] text-emerald-600 font-medium mt-1">Ready for Handover</p>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-medium text-amber-700 uppercase tracking-wider block">
            Maintenance
          </span>
          <div className="flex items-baseline justify-between mt-1.5">
            <span className="text-2xl font-bold text-amber-900">
              {stats?.maintenanceCount ??
                assets.filter((a) => a.status === "Under Maintenance").length}
            </span>
            <span className="p-1.5 bg-amber-100 text-amber-700 rounded-md text-xs">
              <FaTools />
            </span>
          </div>
          <p className="text-[10px] text-amber-600 font-medium mt-1">Under Service / Repair</p>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-medium text-rose-700 uppercase tracking-wider block">
            Damaged / Attention
          </span>
          <div className="flex items-baseline justify-between mt-1.5">
            <span className="text-2xl font-bold text-rose-900">
              {stats?.damagedCount ??
                assets.filter((a) => a.status === "Damaged" || a.condition === "Damaged").length}
            </span>
            <span className="p-1.5 bg-rose-100 text-rose-700 rounded-md text-xs">
              <FaExclamationTriangle />
            </span>
          </div>
          <p className="text-[10px] text-rose-600 font-medium mt-1">Needs Replacement</p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
        {/* Custodian Segmented Tabs ("Who has that") */}
        <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-xs font-medium">
            <span className="text-[11px] text-slate-500 px-2 font-semibold uppercase">
              Custodian / Who has that:
            </span>
            {[
              { id: "all", label: `All Assets (${assets.length})` },
              {
                id: "person",
                label: `With Person (${assets.filter((a) => a.assignedType === "person").length})`,
              },
              {
                id: "shop",
                label: `In Shop (${assets.filter((a) => a.assignedType === "shop").length})`,
              },
              {
                id: "unassigned",
                label: `In Stock / Unassigned (${assets.filter((a) => a.assignedType === "unassigned").length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCustodianTab(tab.id)}
                className={`px-3 py-1 rounded-md text-xs transition-all cursor-pointer ${activeCustodianTab === tab.id
                    ? "bg-white text-slate-900 font-bold shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="text-xs text-slate-500">
            Showing <strong className="text-slate-800">{filteredAssets.length}</strong> of{" "}
            {assets.length} assets
          </span>
        </div>

        {/* Inputs & Dropdown Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {/* Search Box */}
          <div className="relative">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
            <input
              type="text"
              placeholder="Search code, name, serial, custodian..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 hover:bg-slate-100/80 focus:bg-white rounded-lg border border-slate-200 outline-none focus:ring-1 focus:ring-red-500 transition-all font-normal"
            />
          </div>

          {/* Category Dropdown */}
          <div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-1.5 text-xs bg-slate-50 rounded-lg border border-slate-200 outline-none focus:ring-1 focus:ring-red-500 cursor-pointer text-slate-700"
            >
              <option value="all">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Status Dropdown */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-1.5 text-xs bg-slate-50 rounded-lg border border-slate-200 outline-none focus:ring-1 focus:ring-red-500 cursor-pointer text-slate-700"
            >
              <option value="all">All Statuses</option>
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {/* Condition Dropdown */}
          <div className="flex items-center gap-1.5">
            <select
              value={conditionFilter}
              onChange={(e) => setConditionFilter(e.target.value)}
              className="w-full px-3 py-1.5 text-xs bg-slate-50 rounded-lg border border-slate-200 outline-none focus:ring-1 focus:ring-red-500 cursor-pointer text-slate-700"
            >
              <option value="all">All Conditions</option>
              {CONDITIONS.map((cond) => (
                <option key={cond} value={cond}>
                  {cond}
                </option>
              ))}
            </select>

            {(searchTerm ||
              activeCustodianTab !== "all" ||
              categoryFilter !== "all" ||
              statusFilter !== "all" ||
              conditionFilter !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm("");
                    setActiveCustodianTab("all");
                    setCategoryFilter("all");
                    setStatusFilter("all");
                    setConditionFilter("all");
                  }}
                  className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-medium transition-colors shrink-0 cursor-pointer"
                  title="Reset all filters"
                >
                  Reset
                </button>
              )}
          </div>
        </div>
      </div>

      {/* Asset Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 uppercase tracking-wider font-semibold text-[10px]">
                <th className="py-3 px-3">Asset Code & Name</th>
                <th className="py-3 px-3">Category & Brand</th>
                <th className="py-3 px-3">Serial / Model</th>
                <th className="py-3 px-3">
                  <span className="flex items-center gap-1 text-red-700">
                    <FaUserCheck className="w-3 h-3" /> Who Has That (Custodian)
                  </span>
                </th>
                <th className="py-3 px-3 text-center">Condition</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAssets.length > 0 ? (
                filteredAssets.map((asset) => {
                  const isWithPerson = asset.assignedType === "person";
                  const isWithShop = asset.assignedType === "shop";
                  const isUnassigned = asset.assignedType === "unassigned";

                  return (
                    <tr
                      key={asset._id}
                      className="hover:bg-slate-50/70 transition-colors group"
                    >
                      {/* Asset Code & Name */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <span className="px-1.5 py-0.5 rounded font-mono text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            {asset.assetCode}
                          </span>
                          <span className="font-semibold text-slate-900 group-hover:text-red-700 transition-colors">
                            {asset.name}
                          </span>
                        </div>
                        {asset.cost > 0 && (
                          <span className="text-[10px] text-slate-400 mt-0.5 block">
                            Value: ₹{Number(asset.cost).toLocaleString("en-IN")}
                          </span>
                        )}
                      </td>

                      {/* Category & Brand */}
                      <td className="py-3 px-3">
                        <span className="inline-block text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                          {asset.category}
                        </span>
                        {asset.brand && (
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Brand: <strong className="text-slate-700">{asset.brand}</strong>
                          </div>
                        )}
                      </td>

                      {/* Serial / Model */}
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-600">
                        {asset.serialNumber ? (
                          <span className="block truncate max-w-[130px]" title={asset.serialNumber}>
                            SN: {asset.serialNumber}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">No Serial</span>
                        )}
                        {asset.modelNumber && (
                          <span className="text-[10px] text-slate-400 block">
                            Mod: {asset.modelNumber}
                          </span>
                        )}
                      </td>

                      {/* WHO HAS THAT / CUSTODIAN */}
                      <td className="py-3 px-3">
                        {isWithPerson && (
                          <div className="flex items-start gap-2">
                            <span className="p-1.5 bg-purple-100 text-purple-700 rounded-md mt-0.5 shrink-0">
                              <FaUserCheck className="w-3.5 h-3.5" />
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <strong className="text-purple-900 font-semibold text-xs">
                                  {asset.assignedPerson?.name || "Assigned Person"}
                                </strong>
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold uppercase bg-purple-100 text-purple-800">
                                  {asset.assignedPerson?.role || "Staff"}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
                                {asset.assignedPerson?.phone && (
                                  <span>Tel: {asset.assignedPerson.phone}</span>
                                )}
                                {asset.assignedDate && (
                                  <span>
                                    Since: {dayjs(asset.assignedDate).format("DD MMM YYYY")}
                                  </span>
                                )}
                              </div>
                              {asset.handoverNotes && (
                                <p className="text-[10px] text-slate-400 italic truncate max-w-[200px]">
                                  "{asset.handoverNotes}"
                                </p>
                              )}
                            </div>
                          </div>
                        )}

                        {isWithShop && (
                          <div className="flex items-start gap-2">
                            <span className="p-1.5 bg-blue-100 text-blue-700 rounded-md mt-0.5 shrink-0">
                              <FaStore className="w-3.5 h-3.5" />
                            </span>
                            <div className="min-w-0">
                              <strong className="text-blue-900 font-semibold text-xs block">
                                {asset.assignedShop?.shopName || "Outlet Shop"}
                              </strong>
                              <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
                                {asset.assignedShop?.district && (
                                  <span className="bg-slate-100 px-1 rounded text-[10px]">
                                    {asset.assignedShop.district}
                                  </span>
                                )}
                                {asset.assignedLocation && (
                                  <span className="text-[10px] text-slate-600 font-medium">
                                    Loc: {asset.assignedLocation}
                                  </span>
                                )}
                              </div>
                              {asset.assignedDate && (
                                <span className="text-[10px] text-slate-400 block mt-0.5">
                                  Deployed: {dayjs(asset.assignedDate).format("DD MMM YYYY")}
                                </span>
                              )}
                            </div>
                          </div>
                        )}

                        {isUnassigned && (
                          <div className="flex items-center gap-2 text-slate-500">
                            <span className="p-1 bg-emerald-50 text-emerald-600 rounded">
                              <FaCheckCircle className="w-3.5 h-3.5" />
                            </span>
                            <div>
                              <span className="text-xs font-semibold text-emerald-800 block">
                                In Inventory / Stock
                              </span>
                              <span className="text-[10px] text-slate-400">
                                Available for Handover
                              </span>
                            </div>
                          </div>
                        )}
                      </td>

                      {/* Condition */}
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${asset.condition === "Excellent"
                              ? "bg-emerald-100 text-emerald-800"
                              : asset.condition === "Good"
                                ? "bg-blue-100 text-blue-800"
                                : asset.condition === "Fair"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-rose-100 text-rose-800"
                            }`}
                        >
                          {asset.condition}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${asset.status === "Operational" || asset.status === "In Use"
                              ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                              : asset.status === "In Stock"
                                ? "bg-blue-100 text-blue-800 border border-blue-300"
                                : asset.status === "Under Maintenance"
                                  ? "bg-amber-100 text-amber-800 border border-amber-300"
                                  : "bg-rose-100 text-rose-800 border border-rose-300"
                            }`}
                        >
                          {asset.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenHandoverModal(asset)}
                            className="p-1.5 text-purple-700 hover:text-purple-900 bg-purple-50 hover:bg-purple-100 rounded-md transition-colors cursor-pointer"
                            title="Handover / Reassign Custodian (Who has that)"
                          >
                            <FaExchangeAlt className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenHistoryModal(asset)}
                            className="p-1.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
                            title="View Handover History"
                          >
                            <FaCalendarAlt className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(asset)}
                            className="p-1.5 text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors cursor-pointer"
                            title="Edit Asset Details"
                          >
                            <FaEdit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAssetToDelete(asset);
                              setIsDeleteModalOpen(true);
                            }}
                            className="p-1.5 text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 rounded-md transition-colors cursor-pointer"
                            title="Delete Asset"
                          >
                            <FaTrash className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-400">
                    <FaBoxes className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <p className="text-sm font-medium">No assets found</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Try adjusting search filters or add a new asset to register.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Add / Edit Asset Modal ── */}
      {isAddEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {editingAsset ? "Edit Asset Details" : "Add New Asset & Assign Custodian"}
                </h3>
                <p className="text-xs text-slate-400">
                  Enter equipment specifications and designate who currently has custody.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleSubmitAddEdit} className="p-5 overflow-y-auto space-y-4 flex-1 custom-scrollbar">
              {/* Row 1: Asset Name & Code */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Asset Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Espresso Coffee Machine"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-1 focus:ring-red-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Asset Code / Tag
                  </label>
                  <input
                    type="text"
                    placeholder="Auto-generated if left empty"
                    value={formData.assetCode}
                    onChange={(e) => setFormData({ ...formData, assetCode: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 font-mono uppercase focus:ring-1 focus:ring-red-500 outline-none"
                  />
                </div>
              </div>

              {/* Row 2: Category & Brand */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-1 focus:ring-red-500 outline-none"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Brand</label>
                  <input
                    type="text"
                    placeholder="e.g. Nuova Simonelli, Samsung"
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-1 focus:ring-red-500 outline-none"
                  />
                </div>
              </div>

              {/* Row 3: Model & Serial Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Model Number</label>
                  <input
                    type="text"
                    placeholder="e.g. Appia Life 2G"
                    value={formData.modelNumber}
                    onChange={(e) => setFormData({ ...formData, modelNumber: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-1 focus:ring-red-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Serial Number</label>
                  <input
                    type="text"
                    placeholder="e.g. SN-9847291"
                    value={formData.serialNumber}
                    onChange={(e) => setFormData({ ...formData, serialNumber: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 font-mono focus:ring-1 focus:ring-red-500 outline-none"
                  />
                </div>
              </div>

              {/* CUSTODIAN / WHO HAS THAT SECTION */}
              <div className="bg-red-50/40 p-4 rounded-xl border border-red-200 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-red-900">
                  <FaUserCheck className="text-red-600" />
                  <span>WHO HAS THIS ASSET? (Custodian Assignment)</span>
                </div>

                <div className="flex items-center gap-4 text-xs font-medium text-slate-700 flex-wrap">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="assignedType"
                      value="person"
                      checked={formData.assignedType === "person"}
                      onChange={(e) => setFormData({ ...formData, assignedType: e.target.value })}
                      className="text-red-600 focus:ring-red-500"
                    />
                    <span>With Person (Employee / Auditor)</span>
                  </label>

                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="assignedType"
                      value="shop"
                      checked={formData.assignedType === "shop"}
                      onChange={(e) => setFormData({ ...formData, assignedType: e.target.value })}
                      className="text-red-600 focus:ring-red-500"
                    />
                    <span>In Outlet / Shop</span>
                  </label>

                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="assignedType"
                      value="unassigned"
                      checked={formData.assignedType === "unassigned"}
                      onChange={(e) => setFormData({ ...formData, assignedType: e.target.value })}
                      className="text-red-600 focus:ring-red-500"
                    />
                    <span>In Stock / Unassigned</span>
                  </label>
                </div>

                {formData.assignedType === "person" && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Select Employee / Auditor <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.assignedPerson}
                      onChange={(e) => setFormData({ ...formData, assignedPerson: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:ring-1 focus:ring-red-500 outline-none"
                    >
                      <option value="">-- Select Person --</option>
                      {auditors.map((aud) => (
                        <option key={aud._id} value={aud._id}>
                          {aud.name} ({aud.role}) - {aud.phone || aud.email}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {formData.assignedType === "shop" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Select Outlet / Shop <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={formData.assignedShop}
                        onChange={(e) => setFormData({ ...formData, assignedShop: e.target.value })}
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:ring-1 focus:ring-red-500 outline-none"
                      >
                        <option value="">-- Select Shop --</option>
                        {shops.map((s) => (
                          <option key={s._id} value={s._id}>
                            {s.shopName} ({s.district || s.taluk || "Outlet"})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Location Inside Shop
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Front Barista Counter"
                        value={formData.assignedLocation}
                        onChange={(e) =>
                          setFormData({ ...formData, assignedLocation: e.target.value })
                        }
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:ring-1 focus:ring-red-500 outline-none"
                      />
                    </div>
                  </div>
                )}

                {formData.assignedType !== "unassigned" && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Handover Notes / Condition at Assignment
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Handed over with power cord, cleaned and verified"
                      value={formData.handoverNotes}
                      onChange={(e) => setFormData({ ...formData, handoverNotes: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:ring-1 focus:ring-red-500 outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Status & Condition */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-1 focus:ring-red-500 outline-none"
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Condition</label>
                  <select
                    value={formData.condition}
                    onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-1 focus:ring-red-500 outline-none"
                  >
                    {CONDITIONS.map((cond) => (
                      <option key={cond} value={cond}>
                        {cond}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Purchase Date & Cost */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Purchase Date</label>
                  <input
                    type="date"
                    value={formData.purchaseDate}
                    onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-1 focus:ring-red-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Cost (₹)</label>
                  <input
                    type="number"
                    placeholder="e.g. 85000"
                    value={formData.cost}
                    onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-1 focus:ring-red-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Warranty Expiry</label>
                  <input
                    type="date"
                    value={formData.warrantyExpiry}
                    onChange={(e) => setFormData({ ...formData, warrantyExpiry: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-1 focus:ring-red-500 outline-none"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Additional Notes</label>
                <textarea
                  rows={2}
                  placeholder="Maintenance intervals, vendor contact, etc."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-1 focus:ring-red-500 outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddEditModalOpen(false)}
                  className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  {editingAsset ? "Save Changes" : "Create Asset"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Handover / Reassign Custodian Modal ── */}
      {isHandoverModalOpen && selectedAssetForHandover && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-purple-50">
              <div className="flex items-center gap-2">
                <span className="p-2 bg-purple-100 text-purple-700 rounded-lg">
                  <FaExchangeAlt />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-purple-900">
                    Handover & Reassign Custodian
                  </h3>
                  <p className="text-xs text-purple-700 font-mono">
                    {selectedAssetForHandover.assetCode} — {selectedAssetForHandover.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsHandoverModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleSubmitHandover} className="p-5 space-y-4">
              {/* Current Custodian Badge */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                <span className="text-slate-400 uppercase text-[10px] font-bold block">
                  Current Custodian:
                </span>
                <div className="mt-1 font-semibold text-slate-800">
                  {selectedAssetForHandover.assignedType === "person" && (
                    <span className="text-purple-800 flex items-center gap-1.5">
                      <FaUserCheck />
                      {selectedAssetForHandover.assignedPerson?.name} (
                      {selectedAssetForHandover.assignedPerson?.role})
                    </span>
                  )}
                  {selectedAssetForHandover.assignedType === "shop" && (
                    <span className="text-blue-800 flex items-center gap-1.5">
                      <FaStore />
                      {selectedAssetForHandover.assignedShop?.shopName}
                    </span>
                  )}
                  {selectedAssetForHandover.assignedType === "unassigned" && (
                    <span className="text-emerald-700 flex items-center gap-1.5">
                      <FaCheckCircle /> In Inventory / Stock
                    </span>
                  )}
                </div>
              </div>

              {/* New Custodian Type */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Transfer Custody To:
                </label>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {[
                    { id: "person", label: "Person (Staff)" },
                    { id: "shop", label: "Outlet / Shop" },
                    { id: "unassigned", label: "Return to Stock" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setHandoverData({ ...handoverData, assignedType: opt.id })}
                      className={`p-2.5 rounded-lg border text-center font-medium transition-all cursor-pointer ${handoverData.assignedType === opt.id
                          ? "bg-purple-600 text-white border-purple-600 shadow-xs"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Person Select */}
              {handoverData.assignedType === "person" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select New Employee / Custodian <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={handoverData.assignedPerson}
                    onChange={(e) =>
                      setHandoverData({ ...handoverData, assignedPerson: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:ring-1 focus:ring-purple-500 outline-none"
                  >
                    <option value="">-- Choose Employee / Auditor --</option>
                    {auditors.map((aud) => (
                      <option key={aud._id} value={aud._id}>
                        {aud.name} ({aud.role}) - {aud.phone || aud.email}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Shop Select */}
              {handoverData.assignedType === "shop" && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Select Outlet / Shop <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={handoverData.assignedShop}
                      onChange={(e) =>
                        setHandoverData({ ...handoverData, assignedShop: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:ring-1 focus:ring-purple-500 outline-none"
                    >
                      <option value="">-- Choose Shop --</option>
                      {shops.map((s) => (
                        <option key={s._id} value={s._id}>
                          {s.shopName} ({s.district || "Outlet"})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Placement Location
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Barista Counter, Billing Desk"
                      value={handoverData.assignedLocation}
                      onChange={(e) =>
                        setHandoverData({ ...handoverData, assignedLocation: e.target.value })
                      }
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 outline-none focus:ring-1 focus:ring-purple-500"
                    />
                  </div>
                </div>
              )}

              {/* Handover Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Handover Remarks / Transfer Reason
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Assigned for field audit, or replaced machine at counter..."
                  value={handoverData.handoverNotes}
                  onChange={(e) =>
                    setHandoverData({ ...handoverData, handoverNotes: e.target.value })
                  }
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 outline-none focus:ring-1 focus:ring-purple-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsHandoverModalOpen(false)}
                  className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-1.5 bg-purple-700 hover:bg-purple-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  Confirm Handover
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Handover History Modal ── */}
      {isHistoryModalOpen && selectedAssetForHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-xl border border-slate-200 overflow-hidden flex flex-col max-h-[80vh]">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <span className="p-2 bg-slate-100 text-slate-700 rounded-lg">
                  <FaCalendarAlt />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Handover & Custody History
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">
                    {selectedAssetForHistory.assetCode} — {selectedAssetForHistory.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsHistoryModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <FaTimes />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3 flex-1 custom-scrollbar">
              {(selectedAssetForHistory.assignmentHistory || []).length > 0 ? (
                selectedAssetForHistory.assignmentHistory.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg border border-slate-200 bg-white flex items-start justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800">
                          {item.assignedType === "person" && (
                            <span className="text-purple-800 flex items-center gap-1">
                              <FaUserCheck /> {item.assignedPerson?.name || "Employee"}
                            </span>
                          )}
                          {item.assignedType === "shop" && (
                            <span className="text-blue-800 flex items-center gap-1">
                              <FaStore /> {item.assignedShop?.shopName || "Outlet"}
                            </span>
                          )}
                          {item.assignedType === "unassigned" && "Inventory / Stock"}
                        </span>
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded capitalize">
                          {item.assignedType}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Assigned: {dayjs(item.assignedDate).format("DD MMM YYYY")}
                        {item.returnedDate && (
                          <span> • Returned: {dayjs(item.returnedDate).format("DD MMM YYYY")}</span>
                        )}
                      </p>
                      {item.notes && (
                        <p className="text-[11px] text-slate-600 italic mt-0.5">"{item.notes}"</p>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-slate-400">
                  <FaInfoCircle className="w-6 h-6 mx-auto mb-1 text-slate-300" />
                  <p className="text-xs">No prior handover history recorded for this asset.</p>
                </div>
              )}
            </div>

            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 text-right">
              <button
                type="button"
                onClick={() => setIsHistoryModalOpen(false)}
                className="px-4 py-1.5 bg-slate-800 text-white text-xs font-semibold rounded-lg hover:bg-slate-900 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Confirmation Modal ── */}
      {isDeleteModalOpen && assetToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <span className="p-2.5 bg-rose-50 rounded-xl">
                <FaTrash className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Delete Asset</h3>
                <p className="text-xs text-slate-400">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-slate-600">
              Are you sure you want to remove{" "}
              <strong className="text-slate-900">{assetToDelete.name}</strong> (
              <span className="font-mono text-slate-700">{assetToDelete.assetCode}</span>)?
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAsset}
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AssetManagement;
