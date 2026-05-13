import { useState } from "react";
import { Link } from "react-router-dom";
import { Instagram, Facebook, Mail, MapPin, Phone } from "lucide-react";
import AdminLoginModal from "@/components/AdminLoginModal";

const showAdminShortcut = import.meta.env.VITE_APP_SHELL !== "client";

const Footer = () => {
  const [adminOpen, setAdminOpen] = useState(false);
  return (
    <footer className="bg-muted/50 border-t border-border mt-20">
      <div className="container mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div>
            <h3 className="text-2xl font-serif font-bold text-gradient mb-4">L'Elixir</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Votre parapharmacie en ligne. Des produits de beauté et de soin sélectionnés avec amour pour sublimer votre peau.
            </p>
            <div className="flex gap-3 mt-5">
              <a href="#" className="w-10 h-10 rounded-full bg-primary/10 hover:bg-primary hover:text-primary-foreground text-primary flex items-center justify-center transition-all">
                <Instagram size={18} />
              </a>
              <a href="#" className="w-10 h-10 rounded-full bg-primary/10 hover:bg-primary hover:text-primary-foreground text-primary flex items-center justify-center transition-all">
                <Facebook size={18} />
              </a>
              <a href="#" className="w-10 h-10 rounded-full bg-primary/10 hover:bg-primary hover:text-primary-foreground text-primary flex items-center justify-center transition-all">
                <Mail size={18} />
              </a>
            </div>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-serif font-semibold text-foreground mb-4">Boutique</h4>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li><Link to="/boutique" className="hover:text-primary transition-colors">Tous les produits</Link></li>
              <li><Link to="/categories" className="hover:text-primary transition-colors">Catégories</Link></li>
              <li><Link to="/boutique?sort=promo" className="hover:text-primary transition-colors">Promotions</Link></li>
              <li><Link to="/pack-cadeau" className="hover:text-primary transition-colors">Pack cadeau</Link></li>
            </ul>
          </div>

          {/* Help */}
          <div>
            <h4 className="font-serif font-semibold text-foreground mb-4">Aide</h4>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li><Link to="/faq" className="hover:text-primary transition-colors">FAQ</Link></li>
              <li><Link to="/aide/livraison" className="hover:text-primary transition-colors">Livraison</Link></li>
              <li><Link to="/aide/retours" className="hover:text-primary transition-colors">Retours</Link></li>
              <li><Link to="/aide/confidentialite" className="hover:text-primary transition-colors">Politique de confidentialité</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-serif font-semibold text-foreground mb-4">Contact</h4>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <MapPin size={16} className="text-primary shrink-0" />
                Casablanca, Maroc
              </li>
              <li className="flex items-center gap-2">
                <Phone size={16} className="text-primary shrink-0" />
                +212 522 123 456
              </li>
              <li className="flex items-center gap-2">
                <Mail size={16} className="text-primary shrink-0" />
                contact@lelixir.ma
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-border/50 text-center text-xs text-muted-foreground">
          {showAdminShortcut ? (
            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              className="hover:text-primary transition-colors cursor-pointer"
              aria-label="Espace administrateur"
              title="Espace administrateur"
            >
              ©
            </button>
          ) : (
            <span>©</span>
          )}{" "}
          2026 L'Elixir. Tous droits réservés.
        </div>
      </div>
      {showAdminShortcut && <AdminLoginModal open={adminOpen} onOpenChange={setAdminOpen} />}
    </footer>
  );
};

export default Footer;
