import React, { useEffect } from 'react';
import { Routes, Route, useLocation, Navigate, Outlet } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import Home from './pages/Home';
import Services from './pages/Services';
import ServiceDetail from './pages/ServiceDetail';
import About from './pages/About';
import Contact from './pages/Contact';

// Admin Module Imports
import { AdminAuthProvider } from './admin/context/AdminAuthContext';
import AdminProtectedRoute from './admin/components/AdminProtectedRoute';
import AdminLayout from './admin/components/AdminLayout';
import AdminLogin from './admin/pages/AdminLogin';
import AdminDashboard from './admin/pages/AdminDashboard';
import AdminBillingHome from './admin/pages/billing/AdminBillingHome';
import AdminCreateBill from './admin/pages/billing/AdminCreateBill';
import AdminAllInvoices from './admin/pages/billing/AdminAllInvoices';
import AdminBillingPayments from './admin/pages/billing/AdminBillingPayments';
import AdminFinanceHome from './admin/pages/finance/AdminFinanceHome';
import AdminFinanceOverview from './admin/pages/finance/AdminFinanceOverview';
import AdminFinanceWorkspace from './admin/pages/finance/AdminFinanceWorkspace';
import AdminFinanceIncome from './admin/pages/finance/AdminFinanceIncome';
import AdminFinanceExpenses from './admin/pages/finance/AdminFinanceExpenses';
import AdminFinanceProfitLoss from './admin/pages/finance/AdminFinanceProfitLoss';
import AdminFinanceProductsStock from './admin/pages/finance/AdminFinanceProductsStock';
import AdminStaffHome from './admin/pages/staff/AdminStaffHome';
import AdminStaffDetails from './admin/pages/staff/AdminStaffDetails';
import AdminStaffAttendanceSalary from './admin/pages/staff/AdminStaffAttendanceSalary';
import AdminAppointments from './admin/pages/customers/AdminAppointments';
import AdminServicesHome from './admin/pages/services/AdminServicesHome';
import AdminServiceRecords from './admin/pages/services/AdminServiceRecords';
import AdminSettingsHome from './admin/pages/settings/AdminSettingsHome';
import AdminSettingsSection from './admin/pages/settings/AdminSettingsSection';
import AdminAccountUsers from './admin/pages/settings/AdminAccountUsers';
import AdminBusinessSettings from './admin/pages/settings/AdminBusinessSettings';
import './styles/admin.css';

// Helper to scroll to top automatically on route change
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

export default function App() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  // Dedicated Admin Portal Layout & Protected Subsystem
  if (isAdminRoute) {
    return (
      <AdminAuthProvider>
        <ScrollToTop />
        <Routes>
          {/* Public Admin Login route */}
          <Route path="/admin/login" element={<AdminLogin />} />

          {/* Protected Admin Shell */}
          <Route
            path="/admin"
            element={
              <AdminProtectedRoute>
                <AdminLayout />
              </AdminProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route
              path="dashboard"
              element={
                <AdminProtectedRoute requiredPermission="dashboard">
                  <AdminDashboard />
                </AdminProtectedRoute>
              }
            />

            {/* Category 2: Billing & Invoices (Three Sections) */}
            <Route
              path="billing"
              element={
                <AdminProtectedRoute requiredPermission="billing">
                  <Outlet />
                </AdminProtectedRoute>
              }
            >
              <Route index element={<AdminBillingHome />} />
              <Route path="create" element={<AdminCreateBill />} />
              <Route path="invoices" element={<AdminAllInvoices />} />
              <Route path="payments" element={<AdminBillingPayments />} />
            </Route>

            {/* Category 3: Financial Management (Owner-Only, Three Cards: Overview, Finance, Products & Stock) */}
            <Route
              path="finance"
              element={
                <AdminProtectedRoute ownerOnly>
                  <Outlet />
                </AdminProtectedRoute>
              }
            >
              <Route index element={<AdminFinanceHome />} />
              <Route path="overview" element={<AdminFinanceOverview />} />
              <Route path="finance" element={<AdminFinanceWorkspace initialTab="income" />} />
              <Route path="income" element={<AdminFinanceIncome />} />
              <Route path="expenses" element={<AdminFinanceExpenses />} />
              <Route path="profit-loss" element={<AdminFinanceProfitLoss />} />
              <Route path="products-stock" element={<AdminFinanceProductsStock />} />
              <Route path="*" element={<Navigate to="/admin/finance" replace />} />
            </Route>

            {/* Category 4: Staff Management (Two Cards: Staff Details & Attendance & Salary) */}
            <Route path="staff">
              <Route
                index
                element={
                  <AdminProtectedRoute requiredPermission="staffDetails">
                    <AdminStaffHome />
                  </AdminProtectedRoute>
                }
              />
              <Route
                path="details"
                element={
                  <AdminProtectedRoute requiredPermission="staffDetails">
                    <AdminStaffDetails />
                  </AdminProtectedRoute>
                }
              />
              <Route
                path="overview"
                element={
                  <AdminProtectedRoute requiredPermission="staffDetails">
                    <AdminStaffDetails />
                  </AdminProtectedRoute>
                }
              />
              <Route
                path="records"
                element={
                  <AdminProtectedRoute requiredPermission="staffDetails">
                    <AdminStaffDetails />
                  </AdminProtectedRoute>
                }
              />
              <Route
                path="attendance-salary"
                element={
                  <AdminProtectedRoute ownerOnly>
                    <AdminStaffAttendanceSalary initialTab="attendance" />
                  </AdminProtectedRoute>
                }
              />
              <Route
                path="attendance"
                element={
                  <AdminProtectedRoute ownerOnly>
                    <AdminStaffAttendanceSalary initialTab="attendance" />
                  </AdminProtectedRoute>
                }
              />
              <Route
                path="salary"
                element={
                  <AdminProtectedRoute ownerOnly>
                    <AdminStaffAttendanceSalary initialTab="salary" />
                  </AdminProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/admin/staff" replace />} />
            </Route>

            {/* Category 5: Appointments (Direct Navigation) */}
            <Route
              path="appointments"
              element={
                <AdminProtectedRoute requiredPermission="appointments">
                  <AdminAppointments />
                </AdminProtectedRoute>
              }
            />
            <Route path="customers/*" element={<Navigate to="/admin/appointments" replace />} />

            {/* Category 6: Services Management */}
            <Route
              path="services"
              element={
                <AdminProtectedRoute requiredPermission="servicesView">
                  <Outlet />
                </AdminProtectedRoute>
              }
            >
              <Route index element={<AdminServicesHome />} />
              <Route path=":categorySlug" element={<AdminServiceRecords />} />
              <Route path="*" element={<Navigate to="/admin/services" replace />} />
            </Route>

            {/* Category 7: Settings (Owner-Only) */}
            <Route
              path="settings"
              element={
                <AdminProtectedRoute ownerOnly>
                  <Outlet />
                </AdminProtectedRoute>
              }
            >
              <Route index element={<AdminSettingsHome />} />
              <Route path="accounts" element={<AdminAccountUsers />} />
              <Route path="business" element={<AdminBusinessSettings />} />
              <Route path=":sectionSlug" element={<AdminSettingsSection />} />
              <Route path="*" element={<Navigate to="/admin/settings" replace />} />
            </Route>

            <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
          </Route>
        </Routes>
      </AdminAuthProvider>
    );
  }

  // Customer-facing website completely unchanged
  return (
    <div className="app-root">
      <ScrollToTop />
      <Header />
      <main className="app-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/services" element={<Services />} />
          <Route path="/services/:serviceId" element={<ServiceDetail />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          {/* Fallback to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
