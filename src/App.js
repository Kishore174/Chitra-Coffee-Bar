import React, { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import Dashboard from "./components/Dashboard";
import "./App.css"; // Ensure this includes your flex layout sty
import MyShop from "./components/Shps/MyShop";
import AddShop from "./components/Shps/AddShop";
import Main from "./components/Main";
import Table from "./components/Aduit/Table";
import Profile from "./components/Profile";
import Login from "./components/Login";
// import Signup from "./components/Signup";
import AddAduit from "./components/Aduit/Pages/AddAduit";
import TeaAduit from "./components/Aduit/Pages/audit/TeaAduit";
import PerformAuditV2 from "./components/Aduit/Pages/audit/PerformAuditV2";
import Coffee from "./components/Aduit/Pages/audit/Coffee";
import LiveSnacks from "./components/Aduit/Pages/audit/LiveSnacks";
import Bunzo from "./components/Aduit/Pages/audit/Bunzo";
import Bakshanam from "./components/Aduit/Form/Bakshanam";
// import Next01 from './components/Aduit/Pages/Next01';
// import InsideKitichen from "./components/Aduit/Pages/InsideKitichen";
// import OutSideShop from './components/Aduit/Pages/OutSideShop';
// import Brandings from './components/Aduit/Pages/Brandings';
import Employees from "./components/Aduit/Pages/Employees/Employees";
import AddEmployee from "./components/Aduit/Pages/Employees/AddEmployee";
import Setting from "./components/Aduit/Pages/Setting/Setting";
import Rotes from "./components/Aduit/Pages/Setting/Rotes";
import SetRoutes from "./components/Aduit/Pages/Setting/SetRoutes";
import Employee from "./components/Aduit/Pages/Employee/Employee";
import Stock from "./components/Aduit/Pages/Stock&Store/Stock";
import { WallPainting } from "./components/Aduit/Pages/WallPanting/WallPanting";
import Recording from "./components/Aduit/Pages/Recording/Recording";
import AuditReport from "./components/Report/AuditReport";
import AuditReportV2 from "./components/Report/AuditReportV2";
import BakerProducts from "./components/Aduit/Pages/Setting/BakerProducts";
import Dressing from "./components/Aduit/Pages/Dressing/Dressing";
import BrandName from "./components/Aduit/Pages/Setting/BrandName";
import Branches from "./components/Aduit/Pages/Setting/Branches";
import AuditConfigBuilder from "./components/Aduit/Pages/Setting/AuditConfigBuilder";
import AssetManagement from "./components/Assets/AssetManagement";
import { Toaster } from "react-hot-toast";
import InsideKitchens from "./components/Aduit/Pages/Kitchen/InsideKitchens";
import LiveSnacksName from "./components/Aduit/Pages/Setting/LiveSnacksName";
import InsideShop from "./components/Aduit/Pages/insideall/InsideShop";
import OutSideShop from "./components/Aduit/Pages/Outsideall/OutSideShop";
import Branding from "./components/Aduit/Pages/Branding/Branding";
import AuthProvider from "./context/AuthProvider";
import Page404 from "./components/Page404";
import ProtectedRoute from "./components/ProtectedRoute";
import ShopAudits from "./components/Aduit/ShopAduits";
import Reports from "./components/Aduit/Reports";
import Attendance from "./components/Attendance/Attendance";
import AttendanceManagement from "./components/Attendance/AttendanceManagement";
import MyRequests from "./components/Leave/MyRequests";
import ManageRequests from "./components/Leave/ManageRequests";
import LeaveRequest from "./components/Leave/LeaveRequest";
import LeaveManagement from "./components/Leave/LeaveManagement";
import PayrollManagement from "./components/Payroll/PayrollManagement";
import MyPayroll from "./components/Payroll/MyPayroll";
import DeviceManagement from "./components/Devices/DeviceManagement";
import ScheduleAudit from "./components/Aduit/ScheduleAudit";
import ComplaintManagement from "./components/Complaints/Complaints";
import MyComplaints from "./components/Complaints/MyComplaints";
import AddComplaint from "./components/Complaints/AddComplaint";

function App() {
  useEffect(() => {
    const images = document.querySelectorAll("img");
    images.forEach((img) => {
      img.setAttribute("loading", "lazy");
    });
  }, []);

  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />

        {/* <div className="flex    min-h-screen">
        <SideMenu />
        <div className="flex-1 flex flex-col">
          <div className="">
            <Navbar />
          </div>
          <main className="flex-1 p-4"> */}
        <Routes>
          <Route path="/" element={<Login />} />
          {/* <Route path="signup" element={<Signup />} /> */}
          <Route path="*" element={<Page404 />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<Main />}>
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="audit" element={<Table />} />
              <Route path="add-audit/:id" element={<AddAduit />} />
              <Route path="perform-audit/:auditId" element={<PerformAuditV2 />} />
              <Route path="profile" element={<Profile />} />
              <Route path="tea/:auditId" element={<TeaAduit />} />
              <Route path="coffee/:auditId" element={<Coffee />} />
              <Route path="livesnacks/:auditId" element={<LiveSnacks />} />
              <Route path="bunzo/:auditId" element={<Bunzo />} />
              <Route path="bakshanm" element={<Bakshanam />} />
              <Route path="insideshop/:auditId" element={<InsideShop />} />
              <Route path="routes" element={<Rotes />} />
              <Route path="set-routes" element={<SetRoutes />} />
              <Route path="addshop" element={<AddShop />} />
              <Route path="myshop" element={<MyShop />} />
              <Route path="myshop/:shopId" element={<ShopAudits />} />

              {/* <Route path="nextProcess" element={<Next01/>} /> */}
              {/* <Route path="Kitchenarea" element={<InsideKitichen />} /> */}
              {/* <Route path="Outsideshop/:auditId" element={<OutSideShop/>} /> */}
              <Route path="branding/:auditId" element={<Branding />} />
              <Route path="employee/:auditId" element={<Employee />} />
              <Route path="Stock/:auditId" element={<Stock />} />
              <Route path="wallpanting/:auditId" element={<WallPainting />} />
              <Route path="recording" element={<Recording />} />
              <Route path="report/:auditId" element={<AuditReport />} />
              <Route path="report-v2/:auditId" element={<AuditReportV2 />} />
              <Route path="audit-v2/detail/:auditId" element={<AuditReportV2 />} />
              <Route path="dressing/:auditId" element={<Dressing />} />
              <Route path="outsideshop/:auditId" element={<OutSideShop />} />
              <Route path="kitchen/:auditId" element={<InsideKitchens />} />
              <Route path="schedule-audit" element={<ScheduleAudit />} />
              <Route path="complaint-request" element={<MyComplaints />} />
              <Route path="complaint-management" element={<ComplaintManagement />} />
              <Route path="add-complaint" element={<AddComplaint />} />
              <Route path="edit-complaint/:id" element={<AddComplaint />} />
              <Route path="attendance" element={<Attendance />} />
              <Route path="leave-request" element={<MyRequests />} />
              <Route path="my-requests" element={<MyRequests />} />
              <Route path="leave-management" element={<ManageRequests />} />
              <Route path="manage-requests" element={<ManageRequests />} />
              <Route path="my-payroll" element={<MyPayroll />} />
              <Route path="payroll-management" element={<PayrollManagement />} />
              <Route path="setting" element={<Setting />} />
              <Route path="employees" element={<Employees />} />
              <Route path="add-employees" element={<AddEmployee />} />
              <Route path="reports" element={<Reports />} />
              <Route path="backeryproducts" element={<BakerProducts />} />
              <Route path="brandName" element={<BrandName />} />
              <Route path="audit-config" element={<AuditConfigBuilder />} />
              <Route path="livesnackname" element={<LiveSnacksName />} />
              <Route path="branches" element={<Branches />} />
              <Route path="attendance-management" element={<AttendanceManagement />} />
              <Route path="leave-management" element={<LeaveManagement />} />
              <Route path="devices" element={<DeviceManagement />} />
              <Route path="assets" element={<AssetManagement />} />
            </Route>
          </Route>
          {/* <Route path="/login" */}

          {/* Add other routes here */}
        </Routes>
        {/* </main>
        </div>
      </div> */}
        <Toaster
          position="top-right"
          containerStyle={{
            top: 10,
          }}
          toastOptions={{
            className: "",
            style: {
              background: "#575555",
              color: "white",
            },
          }}
        />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
const ScrollToTop = () => {
  const location = useLocation();

  useEffect(() => {
    // Scroll to top whenever the route changes
    window.scrollTo(0, 0);
  }, [location]);

  return null;
};