import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { type Product } from "@/data/products";
import { parseProductList } from "@/lib/api";
import { decorateCategoriesForShop, fetchCategoriesApi, type ApiCategory } from "@/lib/categoriesApi";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

function resolveUrlCatToSlug(catParam: string, apiCategories: ApiCategory[]): string {
  if (!catParam) return "";
  if (apiCategories.some((c) => c.slug === catParam)) return catParam;
  const byName = apiCategories.find((c) => c.name === catParam);
  return byName?.slug ?? catParam;
}

const ShopPage = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [apiCategories, setApiCategories] = useState<ApiCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [sortBy, setSortBy] = useState("default");
  const [showFilters, setShowFilters] = useState(false);

  const sortParam = searchParams.get("sort");
  const catParam = searchParams.get("cat") || "";

  const categoryTiles = useMemo(() => decorateCategoriesForShop(apiCategories), [apiCategories]);

  const selectedCategorySlug = useMemo(
    () => resolveUrlCatToSlug(catParam, apiCategories),
    [catParam, apiCategories]
  );

  const selectedCategoryLabel = useMemo(() => {
    if (!selectedCategorySlug) return "";
    return apiCategories.find((c) => c.slug === selectedCategorySlug)?.name ?? selectedCategorySlug;
  }, [selectedCategorySlug, apiCategories]);

  useEffect(() => {
    if (sortParam === "promo") setSortBy("promo");
  }, [sortParam]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [prodRes, catRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/products/`),
          fetch(`${API_BASE_URL}/api/products/categories/`),
        ]);
        if (!prodRes.ok) {
          const snippet = (await prodRes.text()).slice(0, 200);
          throw new Error(
            `Produits (${prodRes.status}). ${snippet || prodRes.statusText}. Lancez le backend : python manage.py runserver`
          );
        }
        if (!catRes.ok) {
          const snippet = (await catRes.text()).slice(0, 200);
          throw new Error(`Catégories (${catRes.status}). ${snippet || catRes.statusText}`);
        }
        const [prodData, catData] = await Promise.all([prodRes.json(), catRes.json()]);
        setProducts(parseProductList(prodData));
        setApiCategories(Array.isArray(catData) ? catData : []);
      } catch (err) {
        if (err instanceof TypeError) {
          setError(
            "Connexion refusée à l’API. Lancez Django (backend) sur le port configuré dans VITE_API_BASE_URL, puis rechargez."
          );
        } else {
          setError((err as Error).message);
        }
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const brandOptions = useMemo(() => {
    const s = new Set(products.map((p) => p.brand).filter(Boolean));
    return Array.from(s).sort((a, b) => a.localeCompare(b, "fr"));
  }, [products]);

  const filtered = useMemo(() => {
    let result = [...products];

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (p) => p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q)
      );
    }
    if (selectedCategorySlug) {
      const nameForSlug = apiCategories.find((c) => c.slug === selectedCategorySlug)?.name;
      result = result.filter((p) => {
        if (p.category_slug) return p.category_slug === selectedCategorySlug;
        if (nameForSlug) return p.category === nameForSlug;
        return p.category === selectedCategorySlug;
      });
    }
    if (selectedBrand) {
      result = result.filter((p) => p.brand === selectedBrand);
    }

    switch (sortBy) {
      case "price-asc":
        result.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        result.sort((a, b) => b.price - a.price);
        break;
      case "rating":
        result.sort((a, b) => b.rating - a.rating);
        break;
      case "promo":
        result = result.filter((p) => p.oldPrice);
        break;
    }

    return result;
  }, [products, search, selectedCategorySlug, selectedBrand, sortBy, apiCategories]);

  const setCategoryFilter = (slug: string) => {
    if (!slug) {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ cat: slug }, { replace: true });
    }
  };

  const clearFilters = () => {
    setSearch("");
    setSearchParams({}, { replace: true });
    setSelectedBrand("");
    setSortBy("default");
  };

  const hasFilters = search || selectedCategorySlug || selectedBrand || sortBy !== "default";

  if (loading) {
    return (
      <div className="min-h-screen">
        <Header />
        <main className="container mx-auto px-4 py-20 text-center">
          <p className="text-lg font-medium text-foreground">Chargement des produits...</p>
        </main>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen">
        <Header />
        <main className="container mx-auto px-4 py-20 text-center">
          <p className="text-lg font-medium text-destructive">Impossible de charger les produits.</p>
          <p className="text-muted-foreground mt-2">{error}</p>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground">
            {selectedCategoryLabel || "Tous nos produits"}
          </h1>
          <p className="text-muted-foreground mt-2">
            {filtered.length} produit{filtered.length > 1 ? "s" : ""}
          </p>
        </div>

        <div className="flex gap-3 mb-6">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un produit..."
              className="w-full pl-12 pr-4 py-3 rounded-2xl bg-muted border-none outline-none text-sm focus:ring-2 focus:ring-primary/30 transition-all"
            />
          </div>
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            className="rounded-2xl border-primary/30 gap-2"
          >
            <SlidersHorizontal size={16} />
            <span className="hidden sm:inline">Filtres</span>
          </Button>
        </div>

        {showFilters && (
          <div className="glass-card p-6 mb-6 animate-fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Catégorie</label>
                <select
                  value={selectedCategorySlug}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-muted border-none text-sm outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option value="">Toutes</option>
                  {categoryTiles.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name} ({c.product_count})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Marque</label>
                <select
                  value={selectedBrand}
                  onChange={(e) => setSelectedBrand(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-muted border-none text-sm outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option value="">Toutes</option>
                  {brandOptions.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Trier par</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-muted border-none text-sm outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option value="default">Par défaut</option>
                  <option value="price-asc">Prix croissant</option>
                  <option value="price-desc">Prix décroissant</option>
                  <option value="rating">Meilleures notes</option>
                  <option value="promo">Promotions</option>
                </select>
              </div>
            </div>
            {hasFilters && (
              <button
                onClick={clearFilters}
                className="mt-4 text-sm text-primary hover:underline flex items-center gap-1"
              >
                <X size={14} /> Effacer les filtres
              </button>
            )}
          </div>
        )}

        <div className="flex gap-2 mb-8 overflow-x-auto pb-2 scrollbar-hide">
          <button
            onClick={() => setCategoryFilter("")}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
              !selectedCategorySlug
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-primary/10"
            }`}
          >
            Tous
          </button>
          {categoryTiles.map((c) => (
            <button
              key={c.slug}
              onClick={() => setCategoryFilter(c.slug === selectedCategorySlug ? "" : c.slug)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                selectedCategorySlug === c.slug
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-primary/10"
              }`}
            >
              {c.icon} {c.name}
              <span className="opacity-80 text-xs ml-1">({c.product_count})</span>
            </button>
          ))}
        </div>

        {filtered.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {filtered.map((product, i) => (
              <div key={product.id} className="animate-fade-in" style={{ animationDelay: `${i * 60}ms` }}>
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <p className="text-4xl mb-4">🔍</p>
            <p className="text-lg font-medium text-foreground">Aucun produit trouvé</p>
            <p className="text-muted-foreground text-sm mt-1">Essayez d&apos;ajuster vos filtres</p>
            <Button onClick={clearFilters} variant="outline" className="mt-4 rounded-full">
              Réinitialiser
            </Button>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default ShopPage;
