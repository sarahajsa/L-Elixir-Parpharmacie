import { useState } from "react";
import { Link } from "react-router-dom";
import { ShoppingBag, Heart, Search, Menu, X, User, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useAuth } from "@/context/AuthContext";

const Header = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { totalItems } = useCart();
  const { totalItems: wishlistCount } = useWishlist();
  const { user, isAuthenticated, logout, ready } = useAuth();

  const navLinks = [
    { label: "Accueil", href: "/" },
    { label: "Boutique", href: "/boutique" },
    { label: "Catégories", href: "/categories" },
    { label: "Promotions", href: "/boutique?sort=promo" },
    { label: "Packs", href: "/pack-cadeau" },
    ...(ready && isAuthenticated
      ? [
          { label: "Mes commandes", href: "/mes-commandes" },
          { label: "Mes coupons", href: "/mes-coupons" },
        ]
      : []),
  ];

  return (
    <header className="sticky top-0 z-40 bg-card/90 backdrop-blur-md border-b border-border/50">
      <div className="gradient-pink text-center py-2 px-4">
        <p className="text-sm font-medium text-foreground/80">
          ✨ Livraison gratuite à partir de 300&nbsp;DH (frais 20&nbsp;DH sinon) · Code : <span className="font-bold">ELIXIR20</span> ✨
        </p>
      </div>

      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16 md:h-20">
          <button type="button" className="md:hidden p-2 text-foreground" onClick={() => setMobileOpen(!mobileOpen)}>
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>

          <Link to="/" className="flex items-center gap-2">
            <span className="text-2xl md:text-3xl font-serif font-bold text-gradient">L'Elixir</span>
          </Link>

          <nav className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                className="text-sm font-medium text-foreground/70 hover:text-primary transition-colors relative after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-full after:scale-x-0 after:h-0.5 after:bg-primary after:transition-transform after:duration-300 hover:after:scale-x-100"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1 md:gap-3">
            <button type="button" onClick={() => setSearchOpen(!searchOpen)} className="p-2 text-foreground/70 hover:text-primary transition-colors">
              <Search size={20} />
            </button>
            <Link to="/favoris" className="p-2 text-foreground/70 hover:text-primary transition-colors relative">
              <Heart size={20} />
              {wishlistCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-primary text-primary-foreground text-[10px] font-bold rounded-full flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </Link>
            <Link to="/panier" className="p-2 text-foreground/70 hover:text-primary transition-colors relative">
              <ShoppingBag size={20} />
              {totalItems > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-primary text-primary-foreground text-[10px] font-bold rounded-full flex items-center justify-center">
                  {totalItems}
                </span>
              )}
            </Link>
            {ready && isAuthenticated && user ? (
              <div className="hidden md:flex items-center gap-2 max-w-[200px]">
                <span className="text-xs text-muted-foreground truncate" title={user.email}>
                  {user.first_name || user.email}
                </span>
                <Button variant="ghost" size="sm" className="text-foreground/70 shrink-0 px-2" onClick={() => logout()} title="Déconnexion">
                  <LogOut size={16} />
                </Button>
              </div>
            ) : (
              <Link to="/connexion" className="hidden md:block">
                <Button variant="ghost" size="sm" className="text-foreground/70 hover:text-primary">
                  <User size={18} className="mr-1" />
                  Connexion
                </Button>
              </Link>
            )}
          </div>
        </div>

        {searchOpen && (
          <div className="pb-4 animate-fade-in">
            <div className="relative">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Rechercher un produit, une marque..."
                className="w-full pl-12 pr-4 py-3 rounded-2xl bg-muted border-none outline-none text-sm focus:ring-2 focus:ring-primary/30 transition-all"
                autoFocus
              />
            </div>
          </div>
        )}
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-card border-t border-border animate-fade-in">
          <nav className="flex flex-col p-4 gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                onClick={() => setMobileOpen(false)}
                className="py-3 px-4 text-foreground/80 hover:text-primary hover:bg-muted rounded-xl transition-colors font-medium"
              >
                {link.label}
              </Link>
            ))}
            {ready && isAuthenticated && user ? (
              <div className="py-3 px-4 flex flex-col gap-2 border-t border-border mt-2 pt-3">
                <span className="text-xs text-muted-foreground truncate">{user.email}</span>
                <Button variant="outline" size="sm" className="rounded-xl" onClick={() => { logout(); setMobileOpen(false); }}>
                  <LogOut size={16} className="mr-2" />
                  Déconnexion
                </Button>
              </div>
            ) : (
              <Link
                to="/connexion"
                onClick={() => setMobileOpen(false)}
                className="py-3 px-4 text-foreground/80 hover:text-primary hover:bg-muted rounded-xl transition-colors font-medium flex items-center gap-2"
              >
                <User size={18} />
                Connexion
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};

export default Header;
