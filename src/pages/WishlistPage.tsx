import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { useWishlist } from "@/context/WishlistContext";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const WishlistPage = () => {
  const { items } = useWishlist();

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-serif font-bold text-foreground mb-8">
          Mes favoris <span className="text-muted-foreground text-lg font-normal">({items.length})</span>
        </h1>

        {items.length === 0 ? (
          <div className="text-center py-20">
            <Heart size={64} className="mx-auto text-muted-foreground/30 mb-6" />
            <h2 className="text-xl font-medium text-foreground mb-2">Aucun favori pour le moment</h2>
            <p className="text-muted-foreground mb-6 text-sm">Explorez nos produits et ajoutez vos coups de cœur</p>
            <Link to="/boutique">
              <Button className="rounded-full px-8">Découvrir nos produits</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default WishlistPage;
