import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { decorateCategoriesForShop, fetchCategoriesApi, type CategoryTile } from "@/lib/categoriesApi";

const CategoriesSection = () => {
  const [categories, setCategories] = useState<CategoryTile[]>([]);

  useEffect(() => {
    void fetchCategoriesApi()
      .then((list) => setCategories(decorateCategoriesForShop(list)))
      .catch(() => setCategories([]));
  }, []);

  if (categories.length === 0) {
    return null;
  }

  return (
    <section className="container mx-auto px-4 py-16">
      <div className="text-center mb-10">
        <p className="text-sm font-medium text-primary uppercase tracking-wider mb-2">Explorer</p>
        <h2 className="text-3xl md:text-4xl font-serif font-bold text-foreground">Nos catégories</h2>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {categories.map((cat, i) => (
          <Link
            key={cat.slug}
            to={`/boutique?cat=${encodeURIComponent(cat.slug)}`}
            className="group hover-lift gradient-pink rounded-2xl p-6 text-center cursor-pointer animate-fade-in"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <div className="text-3xl mb-3">{cat.icon}</div>
            <h3 className="font-medium text-foreground text-sm mb-1">{cat.name}</h3>
            <p className="text-xs text-muted-foreground">{cat.product_count} produits</p>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default CategoriesSection;
