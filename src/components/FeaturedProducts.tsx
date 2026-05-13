import { useEffect, useState } from "react";
import ProductCard from "@/components/ProductCard";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { parseProductList } from "@/lib/api";
import type { Product } from "@/data/products";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

/** Même source que la boutique (API) pour que les IDs produits correspondent aux fiches détail. */
const FeaturedProducts = () => {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const r = await fetch(`${API_BASE}/api/products/`);
        if (!r.ok) return;
        const data = await r.json();
        if (!cancelled) setProducts(parseProductList(data).slice(0, 8));
      } catch {
        /* page d’accueil reste utilisable sans API */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (products.length === 0) {
    return null;
  }

  return (
    <section className="container mx-auto px-4 py-16">
      <div className="flex items-end justify-between mb-10">
        <div>
          <p className="text-sm font-medium text-primary uppercase tracking-wider mb-2">Sélection</p>
          <h2 className="text-3xl md:text-4xl font-serif font-bold text-foreground">Nos best-sellers</h2>
        </div>
        <Link to="/boutique">
          <Button variant="ghost" className="text-primary hover:bg-primary/5 hidden md:flex">
            Voir tout
            <ArrowRight size={16} className="ml-1" />
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
        {products.map((product, i) => (
          <div key={product.id} className="animate-fade-in-up" style={{ animationDelay: `${i * 100}ms` }}>
            <ProductCard product={product} />
          </div>
        ))}
      </div>

      <div className="mt-8 text-center md:hidden">
        <Link to="/boutique">
          <Button variant="outline" className="rounded-full border-primary/30">
            Voir tous les produits
            <ArrowRight size={16} className="ml-1" />
          </Button>
        </Link>
      </div>
    </section>
  );
};

export default FeaturedProducts;
