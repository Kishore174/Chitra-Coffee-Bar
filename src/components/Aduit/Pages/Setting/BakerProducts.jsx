import React, { useEffect, useState, useMemo, useCallback } from "react";
import Select from "react-select";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeftIcon,
  PlusCircleIcon,
  MagnifyingGlassIcon,
  TagIcon,
  CubeIcon,
  ArrowPathIcon,
  XMarkIcon,
  FunnelIcon,
} from "@heroicons/react/24/outline";
import { createProduct, getBrand, getProducts } from "../../../../API/settings";

const BakerProducts = () => {
  const [brandName, setBrandName] = useState(null);
  const [productName, setProductName] = useState("");
  const [submissions, setSubmissions] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterBrand, setFilterBrand] = useState("all");

  const navigate = useNavigate();

  const fetchBrands = useCallback(async () => {
    try {
      const res = await getBrand();
      if (res.success) {
        const dynamicBrandOptions = (res.data || []).map((brand) => ({
          value: brand._id,
          label: brand.name,
        }));
        setBrands(dynamicBrandOptions);
      } else {
        toast.error("Failed to fetch brands");
      }
    } catch (error) {
      toast.error("Error fetching brands");
    }
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getProducts();
      if (res.success) {
        const productsData = (res.data || []).map((product) => ({
          _id: product._id,
          brandName: product.brand?.name || "Unbranded",
          productName: product.name,
        }));
        setSubmissions(productsData);
      } else {
        toast.error("Failed to fetch products");
      }
    } catch (error) {
      toast.error("Error fetching products");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBrands();
    fetchProducts();
  }, [fetchBrands, fetchProducts]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!brandName || !productName.trim()) {
      toast.error("Please select a brand and enter a product name");
      return;
    }

    setSubmitting(true);
    try {
      const res = await createProduct({
        brand: brandName.value,
        name: productName.trim(),
      });
      toast.success(res.message || "Product added successfully");
      setSubmissions((prev) => [
        {
          _id: res.data?._id || Date.now().toString(),
          brandName: brandName.label,
          productName: productName.trim(),
        },
        ...prev,
      ]);
      setBrandName(null);
      setProductName("");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create product");
    } finally {
      setSubmitting(false);
    }
  };

  const distinctBrands = useMemo(() => {
    const set = new Set(submissions.map((s) => s.brandName).filter(Boolean));
    return Array.from(set).sort();
  }, [submissions]);

  const filteredProducts = useMemo(() => {
    return submissions.filter((item) => {
      if (filterBrand !== "all" && item.brandName !== filterBrand) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.productName?.toLowerCase().includes(q) ||
          item.brandName?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [submissions, filterBrand, searchQuery]);

  const selectStyles = {
    control: (base, state) => ({
      ...base,
      minHeight: "36px",
      fontSize: "12px",
      backgroundColor: "#f8fafc",
      borderColor: state.isFocused ? "#dc2626" : "#e2e8f0",
      boxShadow: "none",
      borderRadius: "0.375rem",
      "&:hover": { borderColor: "#cbd5e1" },
    }),
    menu: (base) => ({
      ...base,
      fontSize: "12px",
      zIndex: 30,
    }),
    option: (base, state) => ({
      ...base,
      backgroundColor: state.isSelected
        ? "#dc2626"
        : state.isFocused
        ? "#fef2f2"
        : "white",
      color: state.isSelected ? "white" : "#334155",
    }),
  };

  return (
    <div className="min-h-screen poppins-regular text-slate-700 text-xs pb-10 font-sans">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* ── 1. Top Operations Header ── */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-3.5 rounded-lg border border-slate-200/80 shadow-xs">
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="h-2 w-2 rounded-full bg-red-600 animate-pulse"></span>
              <span className="text-[10px] font-medium uppercase tracking-wider text-red-600">
                SETTINGS & MASTER CATALOG
              </span>
              <span className="px-1.5 py-0.2 rounded bg-slate-100 text-[9px] font-medium text-slate-500 border border-slate-200">
                Bakery SKUs
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-semibold text-slate-800 tracking-tight mt-0.5">
              Bakery Product Entry & Catalog
            </h1>
            <p className="text-[11px] text-slate-400 mt-0.5 font-normal">
              Register bakery items under franchise brands for store audits and stock checks.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                fetchBrands();
                fetchProducts();
              }}
              className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-red-600 transition-colors bg-white shadow-xs"
              title="Refresh Catalog"
            >
              <ArrowPathIcon className={`w-4 h-4 ${loading ? "animate-spin text-red-600" : ""}`} />
            </button>
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors shadow-xs"
            >
              <ArrowLeftIcon className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          </div>
        </div>

        {/* ── 2. KPI Summary Ribbon ── */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                Total Products
              </span>
              <span className="p-1.5 rounded-md bg-red-50 text-red-600">
                <CubeIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <h3 className="text-xl font-semibold text-slate-800 mt-1">{submissions.length}</h3>
            <p className="text-[10px] text-slate-400">Registered bakery items</p>
          </div>

          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-blue-600 uppercase tracking-wider">
                Active Brands
              </span>
              <span className="p-1.5 rounded-md bg-blue-50 text-blue-600">
                <TagIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <h3 className="text-xl font-semibold text-blue-700 mt-1">{brands.length}</h3>
            <p className="text-[10px] text-slate-400">Available brand groups</p>
          </div>

          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-emerald-600 uppercase tracking-wider">
                Showing
              </span>
              <span className="p-1.5 rounded-md bg-emerald-50 text-emerald-600">
                <FunnelIcon className="w-3.5 h-3.5" />
              </span>
            </div>
            <h3 className="text-xl font-semibold text-emerald-700 mt-1">
              {filteredProducts.length}
            </h3>
            <p className="text-[10px] text-slate-400">Matching active filters</p>
          </div>
        </div>

        {/* ── 3. Main Two-Column Workspace ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Entry Form Card */}
          <div className="lg:col-span-4 bg-white rounded-lg border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="px-4 py-3 bg-slate-50/80 border-b border-slate-200 flex items-center gap-2">
              <PlusCircleIcon className="w-4 h-4 text-red-600" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-800">
                Add New Bakery Product
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="p-4 space-y-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Brand Name <span className="text-red-500">*</span>
                </label>
                <Select
                  value={brandName}
                  onChange={setBrandName}
                  options={brands}
                  isSearchable
                  placeholder="Select a brand..."
                  styles={selectStyles}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  Product Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="e.g. Ragi Biscuit, Butter Bun..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500 transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2 px-4 bg-red-600 hover:bg-red-700 disabled:bg-slate-300 text-white font-semibold rounded-md transition-colors flex items-center justify-center gap-1.5 shadow-xs text-xs"
              >
                <PlusCircleIcon className="w-4 h-4" />
                <span>{submitting ? "Adding..." : "Add Product"}</span>
              </button>
            </form>
          </div>

          {/* Right: Submitted Products Table Card */}
          <div className="lg:col-span-8 bg-white rounded-lg border border-slate-200/80 shadow-xs overflow-hidden">
            {/* Search & Brand Filter Header */}
            <div className="p-3.5 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-slate-50/40">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-800">
                Submitted Products ({filteredProducts.length})
              </h3>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={filterBrand}
                  onChange={(e) => setFilterBrand(e.target.value)}
                  className="bg-white border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-red-500"
                >
                  <option value="all">All Brands</option>
                  {distinctBrands.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>

                <div className="relative min-w-[180px]">
                  <MagnifyingGlassIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search products..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-md pl-8 pr-7 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-red-500"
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

            {/* Table */}
            {loading ? (
              <div className="p-10 text-center text-slate-400">Loading bakery products...</div>
            ) : filteredProducts.length === 0 ? (
              <div className="p-10 text-center text-slate-400">
                <CubeIcon className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                No bakery products found.
              </div>
            ) : (
              <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50/80 text-slate-500 font-semibold text-[11px] uppercase tracking-wider border-b border-slate-200 sticky top-0">
                    <tr>
                      <th className="px-4 py-2.5 w-12">#</th>
                      <th className="px-4 py-2.5">Brand Name</th>
                      <th className="px-4 py-2.5">Product Name</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {filteredProducts.map((item, idx) => (
                      <tr
                        key={item._id || idx}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="px-4 py-2.5 text-slate-400 font-normal">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-red-50 text-red-700 border border-red-200">
                            {item.brandName}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 font-medium text-slate-800">
                          {item.productName}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BakerProducts;
