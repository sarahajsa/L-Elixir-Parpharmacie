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
const MyOrdersPage = lazy(() => import("./pages/MyOrdersPage.tsx"));
const MyCouponsPage = lazy(() => import("./pages/MyCouponsPage.tsx"));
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

const ClientApp = () => (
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
                    <Route path="/mes-coupons" element={<MyCouponsPage />} />
                    <Route path="/pack-cadeau" element={<PackCadeauPage />} />
                    <Route path="/faq" element={<FaqPage />} />
                    <Route path="/aide/livraison" element={<ShippingPage />} />
                    <Route path="/aide/retours" element={<ReturnsPage />} />
                    <Route path="/aide/confidentialite" element={<PrivacyPage />} />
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

export default ClientApp;
