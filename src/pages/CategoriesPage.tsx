import { useEffect, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Link } from "react-router-dom";
import { decorateCategoriesForShop, fetchCategoriesApi, type CategoryTile } from "@/lib/categoriesApi";

const CategoriesPage = () => {
  const [categories, setCategories] = useState<CategoryTile[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetchCategoriesApi()
      .then((list) => {
        setCategories(decorateCategoriesForShop(list));
        setError(null);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Erreur de chargement"));
  }, []);

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="text-center mb-12">
          <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground mb-3">Nos Catégories</h1>
          <p className="text-muted-foreground">Trouvez exactement ce dont votre peau a besoin</p>
        </div>

        {error && (
          <p className="text-center text-destructive text-sm mb-6">
            {error} — vérifiez que l&apos;API Django est démarrée.
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-4xl mx-auto">
          {categories.map((cat, i) => (
            <Link
              key={cat.slug}
              to={`/boutique?cat=${encodeURIComponent(cat.slug)}`}
              className="group hover-lift gradient-pink rounded-3xl p-8 text-center animate-fade-in"
              style={{ animationDelay: `${i * 100}ms` }}
            >
              <div className="text-5xl mb-4">{cat.icon}</div>
              <h2 className="text-lg font-serif font-bold text-foreground mb-1">{cat.name}</h2>
              <p className="text-sm text-muted-foreground">{cat.product_count} produits</p>
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default CategoriesPage;
