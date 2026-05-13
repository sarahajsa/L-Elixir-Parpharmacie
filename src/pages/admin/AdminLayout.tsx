import { NavLink, Outlet, useNavigate, Navigate } from "react-router-dom";
import { LayoutDashboard, Package, Boxes, ShoppingCart, Truck, Users, Bell, LogOut, Sparkles, Eye, Settings, Star } from "lucide-react";
import { useAdmin } from "@/context/AdminContext";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";

const navItems = [
  { to: "/admin", label: "Tableau de bord", icon: LayoutDashboard, end: true },
  { to: "/admin/produits", label: "Produits", icon: Package },
  { to: "/admin/stock", label: "Stock", icon: Boxes },
  { to: "/admin/commandes", label: "Commandes", icon: ShoppingCart },
  { to: "/admin/avis", label: "Avis clients", icon: Star },
  { to: "/admin/fournisseurs", label: "Fournisseurs", icon: Users },
  { to: "/admin/livraisons", label: "Livraisons", icon: Truck },
  { to: "/admin/alertes", label: "Alertes", icon: Bell },
  { to: "/admin/django-admin", label: "Admin Django", icon: Settings },
];

const AdminLayout = () => {
  const { isAdmin, logout, alerts } = useAdmin();
  const { user, isAuthenticated, ready } = useAuth();
  const navigate = useNavigate();
  const unreadCount = alerts.filter((a) => !a.lue).length;

  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";
  const adminDjangoUrl = API_BASE_URL ? `${API_BASE_URL}/admin/` : "http://127.0.0.1:8000/admin/";

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground text-sm">
        Chargement…
      </div>
    );
  }

  const canAccess = isAdmin || (isAuthenticated && !!user?.is_staff);
  if (!canAccess) return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-cream via-background to-rose-light/30">
      {/* Sidebar */}
      <aside className="w-64 bg-card/70 backdrop-blur-xl border-r border-border/50 flex flex-col sticky top-0 h-screen">
        <div className="p-6 border-b border-border/50">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl gradient-pink flex items-center justify-center">
              <Sparkles className="text-primary" size={20} />
            </div>
            <div>
              <h1 className="font-serif text-lg font-bold text-gradient leading-tight">L'Elixir</h1>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Admin Panel</p>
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
              {item.to === "/admin/alertes" && unreadCount > 0 && (
                <span className="bg-destructive text-destructive-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-border/50 space-y-2">
          <a
            href={adminDjangoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-start w-full px-4 py-2.5 rounded-xl text-sm font-medium text-primary hover:bg-primary/10 transition-all"
          >
            <Settings size={16} className="mr-2" />
            Admin Django
          </a>
          <Button variant="ghost" size="sm" className="w-full justify-start rounded-xl" onClick={() => navigate("/")}>
            <Eye size={16} className="mr-2" />
            Voir le site client
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start rounded-xl text-destructive hover:text-destructive hover:bg-destructive/10"
            onClick={() => {
              logout();
              navigate("/");
            }}
          >
            <LogOut size={16} className="mr-2" />
            Déconnexion
          </Button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-x-auto">
        <div className="p-8 max-w-[1400px] mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
