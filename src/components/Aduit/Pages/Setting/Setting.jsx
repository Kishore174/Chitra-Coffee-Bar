import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  TagIcon,
  BuildingStorefrontIcon,
  ArchiveBoxIcon,
  SparklesIcon,
  CakeIcon,
} from "@heroicons/react/24/outline";

const Setting = () => {
  const navigate = useNavigate();

  const settings = [
    {
      name: "Snacks & Bakery Products",
      tag: "SKU Catalog",
      description: "Register and manage bakery SKUs mapped to franchise brands.",
      icon: CakeIcon,
      path: "/backeryproducts",
    },
    {
      name: "Brand Name",
      tag: "Brand Master",
      description: "Configure approved product brands for store audits and stock checks.",
      icon: TagIcon,
      path: "/brandname",
    },
    {
      name: "Live Snacks",
      tag: "Kitchen Menu",
      description: "Manage live counter snack items evaluated during outlet inspections.",
      icon: SparklesIcon,
      path: "/livesnackname",
    },
    {
      name: "Branches",
      tag: "Locations",
      description: "Add and maintain regional work locations and office branches.",
      icon: BuildingStorefrontIcon,
      path: "/branches",
    },
    {
      name: "Asset Management",
      tag: "Equipment",
      description: "Track brewing machinery, POS terminals, and franchise assets.",
      icon: ArchiveBoxIcon,
      path: "/assets",
    },
  ];

  return (
    <div className="min-h-screen poppins-regular text-slate-700 text-xs pb-10 font-sans">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* ── 1. Top Operations Header ── */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-3.5 rounded-lg border border-slate-200/80 shadow-xs">
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="h-2 w-2 rounded-full bg-red-600 animate-pulse"></span>
              <span className="text-[10px] font-medium uppercase tracking-wider text-red-600">
                SYSTEM CONFIGURATION & MASTER DATA
              </span>
              <span className="px-1.5 py-0.2 rounded bg-slate-100 text-[9px] font-medium text-slate-500 border border-slate-200">
                {settings.length} Modules
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-semibold text-slate-800 tracking-tight mt-0.5">
              System Settings & Master Catalog
            </h1>
            <p className="text-[11px] text-slate-400 mt-0.5 font-normal">
              Manage master data tables, product catalogs, brand registries, branches, and equipment assets.
            </p>
          </div>

          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors shadow-xs self-start sm:self-auto"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
        </div>

        {/* ── 2. Settings Module Grid ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {settings.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                to={item.path}
                key={item.name}
                className="bg-white rounded-lg border border-slate-200/80 shadow-xs hover:shadow-md hover:border-red-200 p-4 flex flex-col justify-between transition-all duration-150 group"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="p-2.5 rounded-lg bg-red-50 text-red-600 border border-red-100 group-hover:bg-red-600 group-hover:text-white transition-colors">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-medium border border-slate-200">
                      {item.tag}
                    </span>
                  </div>

                  <h2 className="text-sm font-semibold text-slate-800 group-hover:text-red-600 transition-colors mt-3">
                    {item.name}
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-500 group-hover:text-red-600 transition-colors">
                  <span>Configure Module</span>
                  <ArrowRightIcon className="w-3.5 h-3.5 transform group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Setting;
