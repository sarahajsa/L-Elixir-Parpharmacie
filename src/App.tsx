import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Route, Routes, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { AdminProvider } from "@/context/AdminContext";
import { AuthProvider } from "@/context/AuthContext";
import Index from "./pages/Index.tsx";
import ScrollToTop from "@/components/ScrollToTop";

const ShopPage = lazy(() => import("./pages/ShopPage.tsx"));
const ProductDetailPage = lazy(() => import("./pages/ProductDetailPage.tsx"));
const CartPage = lazy(() => import("./pages/CartPage.tsx"));
const CheckoutPage = lazy(() => import("./pages/CheckoutPage.tsx"));
const AuthPage = lazy(() => import("./pages/AuthPage.tsx"));
const WishlistPage = lazy(() => import("./pages/WishlistPage.tsx"));
const CategoriesPage = lazy(() => import("./pages/CategoriesPage.tsx"));
const NotFound = lazy(() => import("./pages/NotFound.tsx"));
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout.tsx"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard.tsx"));
const AdminProducts = lazy(() => import("./pages/admin/AdminProducts.tsx"));
const AdminStock = lazy(() => import("./pages/admin/AdminStock.tsx"));
const AdminOrders = lazy(() => import("./pages/admin/AdminOrders.tsx"));
const AdminSuppliers = lazy(() => import("./pages/admin/AdminSuppliers.tsx"));
const AdminDeliveries = lazy(() => import("./pages/admin/AdminDeliveries.tsx"));
const AdminAlerts = lazy(() => import("./pages/admin/AdminAlerts.tsx"));
const AdminDjangoPanel = lazy(() => import("./pages/admin/AdminDjangoPanel.tsx"));
const AdminReviews = lazy(() => import("./pages/admin/AdminReviews.tsx"));
const MyOrdersPage = lazy(() => import("./pages/MyOrdersPage.tsx"));
const PackCadeauPage = lazy(() => import("./pages/PackCadeauPage.tsx"));
const FaqPage = lazy(() => import("./pages/FaqPage.tsx"));
const ShippingPage = lazy(() => import("./pages/help/ShippingPage.tsx"));
const ReturnsPage = lazy(() => import("./pages/help/ReturnsPage.tsx"));
const PrivacyPage = lazy(() => import("./pages/help/PrivacyPage.tsx"));

const ChatbotWidget = lazy(() => import("@/components/ChatbotWidget"));

const queryClient = new QueryClient();

const PageFallback = () => (
  <div className="min-h-[50vh] flex items-center justify-center text-muted-foreground text-sm">Chargement…</div>
);

const ConditionalChatbot = () => {
  const { pathname } = useLocation();
  if (pathname.startsWith("/admin")) return null;
  if (pathname.startsWith("/produit/")) return null;
  return (
    <Suspense fallback={null}>
      <ChatbotWidget />
    </Suspense>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AdminProvider>
        <HashRouter>
          <ScrollToTop />
          <AuthProvider>
            <CartProvider>
              <WishlistProvider>
                <Toaster />
                <Sonner />
                <Suspense fallback={<PageFallback />}>
                  <Routes>
                    <Route path="/" element={<Index />} />
                    <Route path="/boutique" element={<ShopPage />} />
                    <Route path="/produit/:id" element={<ProductDetailPage />} />
                    <Route path="/panier" element={<CartPage />} />
                    <Route path="/checkout" element={<CheckoutPage />} />
                    <Route path="/connexion" element={<AuthPage />} />
                    <Route path="/favoris" element={<WishlistPage />} />
                    <Route path="/categories" element={<CategoriesPage />} />
                    <Route path="/mes-commandes" element={<MyOrdersPage />} />
                    <Route path="/pack-cadeau" element={<PackCadeauPage />} />
                    <Route path="/faq" element={<FaqPage />} />
                    <Route path="/aide/livraison" element={<ShippingPage />} />
                    <Route path="/aide/retours" element={<ReturnsPage />} />
                    <Route path="/aide/confidentialite" element={<PrivacyPage />} />
                    <Route path="/admin" element={<AdminLayout />}>
                      <Route index element={<AdminDashboard />} />
                      <Route path="produits" element={<AdminProducts />} />
                      <Route path="stock" element={<AdminStock />} />
                      <Route path="commandes" element={<AdminOrders />} />
                      <Route path="fournisseurs" element={<AdminSuppliers />} />
                      <Route path="livraisons" element={<AdminDeliveries />} />
                      <Route path="alertes" element={<AdminAlerts />} />
                      <Route path="django-admin" element={<AdminDjangoPanel />} />
                      <Route path="avis" element={<AdminReviews />} />
                    </Route>
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
                <ConditionalChatbot />
              </WishlistProvider>
            </CartProvider>
          </AuthProvider>
        </HashRouter>
      </AdminProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
