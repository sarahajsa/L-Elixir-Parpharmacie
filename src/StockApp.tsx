import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AdminProvider } from "@/context/AdminContext";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import StockLayout from "@/pages/stock/StockLayout.tsx";
import StockLoginPage from "@/pages/stock/StockLoginPage.tsx";

const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard.tsx"));
const AdminStock = lazy(() => import("./pages/admin/AdminStock.tsx"));
const AdminProducts = lazy(() => import("./pages/admin/AdminProducts.tsx"));
const AdminSuppliers = lazy(() => import("./pages/admin/AdminSuppliers.tsx"));
const AdminDeliveries = lazy(() => import("./pages/admin/AdminDeliveries.tsx"));
const AdminAlerts = lazy(() => import("./pages/admin/AdminAlerts.tsx"));
const AdminOrders = lazy(() => import("./pages/admin/AdminOrders.tsx"));
const StockReturns = lazy(() => import("./pages/stock/StockReturns.tsx"));

const queryClient = new QueryClient();

const PageFallback = () => (
  <div className="min-h-[40vh] flex items-center justify-center text-muted-foreground text-sm">Chargement…</div>
);

/** Accès magasin : compte Django avec is_staff (ex. superutilisateur). */
const StockProtected = () => {
  const { isAuthenticated, user, ready } = useAuth();
  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground text-sm p-8">
        Vérification de la session…
      </div>
    );
  }
  if (!isAuthenticated || !user?.is_staff) {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
};

const StockApp = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AdminProvider>
        <HashRouter>
          <AuthProvider>
            <Toaster />
            <Sonner />
            <Routes>
              <Route path="/login" element={<StockLoginPage />} />
              <Route element={<StockProtected />}>
                <Route path="/" element={<StockLayout />}>
                  <Route
                    index
                    element={
                      <Suspense fallback={<PageFallback />}>
                        <AdminDashboard />
                      </Suspense>
                    }
                  />
                  <Route
                    path="stock"
                    element={
                      <Suspense fallback={<PageFallback />}>
                        <AdminStock />
                      </Suspense>
                    }
                  />
                  <Route
                    path="produits"
                    element={
                      <Suspense fallback={<PageFallback />}>
                        <AdminProducts />
                      </Suspense>
                    }
                  />
                  <Route
                    path="commandes"
                    element={
                      <Suspense fallback={<PageFallback />}>
                        <AdminOrders />
                      </Suspense>
                    }
                  />
                  <Route
                    path="retours"
                    element={
                      <Suspense fallback={<PageFallback />}>
                        <StockReturns />
                      </Suspense>
                    }
                  />
                  <Route
                    path="fournisseurs"
                    element={
                      <Suspense fallback={<PageFallback />}>
                        <AdminSuppliers />
                      </Suspense>
                    }
                  />
                  <Route
                    path="livraisons"
                    element={
                      <Suspense fallback={<PageFallback />}>
                        <AdminDeliveries />
                      </Suspense>
                    }
                  />
                  <Route
                    path="alertes"
                    element={
                      <Suspense fallback={<PageFallback />}>
                        <AdminAlerts />
                      </Suspense>
                    }
                  />
                </Route>
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AuthProvider>
        </HashRouter>
      </AdminProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default StockApp;
