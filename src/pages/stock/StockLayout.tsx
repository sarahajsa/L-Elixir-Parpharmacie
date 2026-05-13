import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Package,
  Boxes,
  Bell,
  LogOut,
  Sparkles,
  ExternalLink,
  Users,
  Truck,
  ShoppingCart,
  RotateCcw,
} from "lucide-react";
import { useAdmin } from "@/context/AdminContext";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { fetchPendingReturnsApi } from "@/lib/ordersApi";
import { getStoredAccessToken } from "@/lib/authApi";

const navItems = [
  { to: "/", label: "Tableau de bord", icon: LayoutDashboard, end: true },
  { to: "/stock", label: "Stock & scanner", icon: Boxes },
  { to: "/produits", label: "Produits", icon: Package },
  { to: "/commandes", label: "Commandes", icon: ShoppingCart },
  { to: "/retours", label: "Retours", icon: RotateCcw },
  { to: "/fournisseurs", label: "Fournisseurs", icon: Users },
  { to: "/livraisons", label: "Livraisons", icon: Truck },
  { to: "/alertes", label: "Alertes", icon: Bell },
];

const StockLayout = () => {
  const { logout: adminLogout, alerts } = useAdmin();
  const { logout: authLogout, user, ready } = useAuth();
  const navigate = useNavigate();
  const unreadCount = alerts.filter((a) => !a.lue).length;
  const hasJwt = !!getStoredAccessToken();
  const canLoadReturns = ready && hasJwt && user?.is_staff === true;
  const { data: pendingReturnsCount = 0 } = useQuery({
    queryKey: ["pendingReturns"],
    queryFn: fetchPendingReturnsApi,
    enabled: canLoadReturns,
    staleTime: 30_000,
    select: (list) => list.length,
  });
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";
  const djangoAdminUrl = API_BASE_URL ? `${API_BASE_URL}/admin/` : "http://127.0.0.1:8000/admin/";

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-cream via-background to-rose-light/30">
      <aside className="w-64 bg-card/70 backdrop-blur-xl border-r border-border/50 flex flex-col sticky top-0 h-screen">
        <div className="p-6 border-b border-border/50">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl gradient-pink flex items-center justify-center">
              <Sparkles className="text-primary" size={20} />
            </div>
            <div>
              <h1 className="font-serif text-lg font-bold text-gradient leading-tight">L&apos;Elixir</h1>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Stock magasin</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-foreground/70 hover:bg-muted hover:text-foreground"
                }`
              }
            >
              <item.icon size={18} />
              <span className="flex-1">{item.label}</span>
              {item.to === "/alertes" && unreadCount > 0 && (
                <span className="bg-destructive text-destructive-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {unreadCount}
                </span>
              )}
              {item.to === "/retours" && pendingReturnsCount > 0 && (
                <span className="bg-amber-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[1.25rem] text-center">
                  {pendingReturnsCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-border/50 space-y-2 text-xs text-muted-foreground">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full justify-start rounded-xl"
            onClick={() => window.open("http://localhost:8080/#/", "_blank", "noopener,noreferrer")}
          >
            Visiter le site client
          </Button>
          <a
            href={djangoAdminUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-primary hover:underline"
          >
            <ExternalLink size={14} />
            Admin Django (superutilisateur)
          </a>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start rounded-xl text-destructive hover:text-destructive hover:bg-destructive/10"
            onClick={() => {
              authLogout();
              adminLogout();
              navigate("/login");
            }}
          >
            <LogOut size={16} className="mr-2" />
            Déconnexion
          </Button>
        </div>
      </aside>

      <main className="flex-1 overflow-x-auto">
        <div className="p-8 max-w-[1400px] mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default StockLayout;
