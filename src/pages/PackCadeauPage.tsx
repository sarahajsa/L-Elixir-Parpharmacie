import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { fetchProductsApi, type ApiProduct } from "@/lib/api";
import { formatPrice } from "@/data/products";
import { Package, Star, ShoppingCart } from "lucide-react";

interface PackItem {
  id: number;
  product_name: string;
  quantity: number;
}

interface PackProduct extends ApiProduct {
  is_pack: boolean;
  pack_items?: PackItem[];
}

const PackCadeauPage = () => {
  const { data: products = [], isLoading, error } = useQuery({
    queryKey: ["packs"],
    queryFn: fetchProductsApi,
    select: (data: ApiProduct[]) => data.filter((product: any) => product.is_pack) as PackProduct[],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen">
        <Header />
        <main className="container mx-auto px-4 py-10">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Chargement des packs...</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen">
        <Header />
        <main className="container mx-auto px-4 py-10">
          <div className="text-center">
            <p className="text-destructive">Erreur lors du chargement des packs.</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container mx-auto px-4 py-10">
        <div className="text-center mb-10">
          <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground mb-3">Packs Spéciaux</h1>
          <p className="text-muted-foreground">
            Des ensembles de produits avec prix avantageux pour une routine complète.
          </p>
        </div>

        {products.length === 0 ? (
          <div className="text-center py-10">
            <Package className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Aucun pack disponible pour le moment.</p>
            <Link to="/boutique" className="mt-4 inline-block">
              <Button className="rounded-full px-8">Voir tous les produits</Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
              {products.map((pack) => (
                <div key={pack.id} className="glass-card p-6 rounded-3xl hover:shadow-lg transition-shadow">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <span className="inline-block px-3 py-1 bg-primary/10 text-primary text-xs font-semibold rounded-full mb-2">
                        Pack
                      </span>
                      <h2 className="font-serif font-bold text-xl text-foreground mb-2">{pack.name || 'Pack sans nom'}</h2>
                      <p className="text-sm text-muted-foreground leading-relaxed mb-3">{pack.description || 'Description non disponible'}</p>
                    </div>
                    {pack.image && (
                      <img 
                        src={pack.image} 
                        alt={pack.name || 'Pack'} 
                        className="w-20 h-20 object-cover rounded-xl ml-4"
                      />
                    )}
                  </div>
                  
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      {pack.oldPrice && (
                        <span className="text-sm text-muted-foreground line-through">
                          {formatPrice(pack.oldPrice)}
                        </span>
                      )}
                      <div className="text-2xl font-bold text-foreground">
                        {formatPrice(pack.price)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center text-sm text-muted-foreground">
                        <Star className="w-4 h-4 fill-yellow-400 text-yellow-400 mr-1" />
                        {pack.rating || 0}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {pack.reviews || 0} avis
                      </div>
                    </div>
                  </div>

                  {pack.pack_items && pack.pack_items.length > 0 && (
                    <div className="mb-4 p-3 bg-muted/30 rounded-xl">
                      <p className="text-xs font-semibold text-muted-foreground mb-2">Contenu du pack :</p>
                      <ul className="text-xs text-muted-foreground space-y-1">
                        {pack.pack_items.map((item) => (
                          <li key={item.id} className="flex items-center">
                            <span className="w-2 h-2 bg-primary rounded-full mr-2"></span>
                            {item.product_name || 'Produit'} x{item.quantity || 1}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      {(pack.count_in_stock || 0) > 0 ? (
                        <span className="text-green-600">En stock ({pack.count_in_stock || 0})</span>
                      ) : (
                        <span className="text-red-600">Rupture de stock</span>
                      )}
                    </div>
                    <Link to={`/produit/${pack.id}`}>
                      <Button 
                        size="sm" 
                        className="rounded-full"
                        disabled={(pack.count_in_stock || 0) === 0}
                      >
                        <ShoppingCart className="w-4 h-4 mr-2" />
                        {(pack.count_in_stock || 0) > 0 ? "Voir le pack" : "Indisponible"}
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            <div className="text-center mt-10">
              <Link to="/boutique">
                <Button variant="outline" className="rounded-full px-8">
                  Voir tous les produits individuels
                </Button>
              </Link>
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default PackCadeauPage;

