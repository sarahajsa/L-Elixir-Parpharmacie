import { useParams, Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { formatPrice, type Product } from "@/data/products";
import { parseProductList } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { fetchProductReviewsApi, postProductReviewApi, type ApiProductReviewPublic } from "@/lib/reviewsApi";
import { imageFallbackUrl, resolveProductImageSrc } from "@/lib/productImage";
import { Button } from "@/components/ui/button";
import { Heart, ShoppingBag, Star, Minus, Plus, Truck, Shield } from "lucide-react";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

const ProductDetailPage = () => {
  const { id } = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { addToCart } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const { isAuthenticated, ready } = useAuth();
  const { toast } = useToast();
  const [qty, setQty] = useState(1);
  const [activeTab, setActiveTab] = useState<"description" | "ingredients" | "avis">("description");
  const [reviewsList, setReviewsList] = useState<ApiProductReviewPublic[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [detailImg, setDetailImg] = useState("");

  const reviewStats = useMemo(() => {
    if (reviewsList.length === 0) {
      return { count: 0, avg: null as number | null };
    }
    const sum = reviewsList.reduce((acc, r) => acc + r.rating, 0);
    return {
      count: reviewsList.length,
      avg: Math.round((sum / reviewsList.length) * 10) / 10,
    };
  }, [reviewsList]);

  useEffect(() => {
    const fetchProduct = async () => {
      const productId = Number(id);
      if (!productId) {
        setError("ID de produit invalide.");
        setLoading(false);
        return;
      }

      try {
        const [productResponse, allResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/api/products/${productId}/`),
          fetch(`${API_BASE_URL}/api/products/`),
        ]);

        if (!productResponse.ok) {
          const t = await productResponse.text();
          throw new Error(
            `Produit (${productResponse.status}) : ${t.slice(0, 160)} Vérifiez que Django tourne : python manage.py runserver dans backend.`
          );
        }
        if (!allResponse.ok) {
          const t = await allResponse.text();
          throw new Error(`Liste produits (${allResponse.status}) : ${t.slice(0, 160)}`);
        }

        const productData = await productResponse.json();
        const allProducts = parseProductList(await allResponse.json());

        setProduct(productData);
        setRelated(
          allProducts
            .filter((item: Product) => item.category === productData.category && item.id !== productData.id)
            .slice(0, 4)
        );
      } catch (err) {
        if (err instanceof TypeError) {
          setError("Impossible de joindre l'API. Lancez le serveur Django (dossier backend) : python manage.py runserver");
        } else {
          setError((err as Error).message);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  useEffect(() => {
    if (product) {
      setDetailImg(resolveProductImageSrc(product));
    }
  }, [product]);

  useEffect(() => {
    const pid = Number(id);
    if (!pid) return;
    setReviewsLoading(true);
    void fetchProductReviewsApi(pid)
      .then(setReviewsList)
      .catch(() => setReviewsList([]))
      .finally(() => setReviewsLoading(false));
  }, [id]);

  const submitReview = async () => {
    if (!product) return;
    if (!isAuthenticated) {
      toast({ title: "Connexion requise", description: "Connectez-vous pour noter ce produit.", variant: "destructive" });
      return;
    }
    setReviewSubmitting(true);
    try {
      await postProductReviewApi(product.id, { rating: reviewRating, comment: reviewComment.trim() });
      toast({
        title: "Merci !",
        description: "Votre avis sera publié après validation par notre équipe.",
      });
      setReviewComment("");
      setReviewsList(await fetchProductReviewsApi(product.id));
    } catch (e) {
      toast({
        title: "Impossible d’envoyer l’avis",
        description: e instanceof Error ? e.message : "Réessayez plus tard.",
        variant: "destructive",
      });
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <Header />
        <main className="container mx-auto px-4 py-20 text-center">
          <p className="text-lg font-medium text-foreground">Chargement du produit...</p>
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
          <p className="text-lg font-medium text-destructive">Impossible de charger le produit.</p>
          <p className="text-muted-foreground mt-2">{error}</p>
          <Link to="/boutique">
            <Button className="mt-6 rounded-full">Retour à la boutique</Button>
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center">
          <p className="text-4xl mb-4">😢</p>
          <h1 className="text-2xl font-serif font-bold">Produit non trouvé</h1>
          <Link to="/boutique">
            <Button className="mt-6 rounded-full">Retour à la boutique</Button>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const wishlisted = isInWishlist(product.id);

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-8">
          <Link to="/" className="hover:text-primary transition-colors">Accueil</Link>
          <span>/</span>
          <Link to="/boutique" className="hover:text-primary transition-colors">Boutique</Link>
          <span>/</span>
          <span className="text-foreground">{product.name}</span>
        </div>

        <div className="grid grid-cols-1 gap-8 items-start">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 min-w-0">
          {/* Image */}
          <div className="rounded-3xl overflow-hidden bg-muted/30 aspect-square">
            <img
              src={detailImg || resolveProductImageSrc(product)}
              alt={product.name}
              className="w-full h-full object-cover"
              width={800}
              height={800}
              onError={() => setDetailImg(imageFallbackUrl(product))}
            />
          </div>

          {/* Info */}
          <div className="space-y-6">
            {product.badge && (
              <span className={`inline-block px-3 py-1 text-xs font-semibold rounded-full ${
                product.badge === "Promo" ? "bg-destructive text-destructive-foreground"
                : product.badge === "Best-seller" ? "bg-gold text-primary-foreground"
                : "bg-accent text-accent-foreground"
              }`}>
                {product.badge}
              </span>
            )}
            <p className="text-sm font-medium text-primary uppercase tracking-wider">{product.brand}</p>
            <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground">{product.name}</h1>

            <div className="flex flex-wrap items-center gap-2">
              {reviewStats.avg != null ? (
                <>
                  <div className="flex">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        size={18}
                        className={s <= Math.round(reviewStats.avg!) ? "fill-gold text-gold" : "text-border"}
                      />
                    ))}
                  </div>
                  <span className="text-sm font-medium">{reviewStats.avg}</span>
                  <span className="text-sm text-muted-foreground">
                    ({reviewStats.count} avis publié{reviewStats.count > 1 ? "s" : ""})
                  </span>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Aucun avis client publié pour l’instant — la note catalogue ({product.rating}) est indicative tant qu’il
                  n’y a pas d’avis validés.
                </p>
              )}
            </div>

            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold text-foreground">{formatPrice(product.price)}</span>
              {product.oldPrice && (
                <span className="text-lg text-muted-foreground line-through">{formatPrice(product.oldPrice)}</span>
              )}
              {product.oldPrice && (
                <span className="px-2 py-0.5 bg-destructive/10 text-destructive text-sm font-semibold rounded-full">
                  -{Math.round((1 - product.price / product.oldPrice) * 100)}%
                </span>
              )}
            </div>

            <p className="text-muted-foreground leading-relaxed">{product.description}</p>

            {/* Quantity + add to cart */}
            <div className="flex items-center gap-4">
              <div className="flex items-center bg-muted rounded-full">
                <button onClick={() => setQty(Math.max(1, qty - 1))} className="p-3 text-foreground/70 hover:text-foreground">
                  <Minus size={16} />
                </button>
                <span className="w-10 text-center font-medium">{qty}</span>
                <button onClick={() => setQty(qty + 1)} className="p-3 text-foreground/70 hover:text-foreground">
                  <Plus size={16} />
                </button>
              </div>
              <Button
                size="lg"
                className="rounded-full flex-1 text-base font-semibold shadow-lg"
                onClick={() => addToCart(product, qty)}
              >
                <ShoppingBag size={18} className="mr-2" />
                Ajouter au panier
              </Button>
              <button
                onClick={() => wishlisted ? removeFromWishlist(product.id) : addToWishlist(product)}
                className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all ${
                  wishlisted ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary hover:text-primary"
                }`}
              >
                <Heart size={20} fill={wishlisted ? "currentColor" : "none"} />
              </button>
            </div>

            {/* Shipping info */}
            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-border">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Truck size={16} className="text-primary" />
                Livraison 24-48h
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Shield size={16} className="text-primary" />
                Retour gratuit 14j
              </div>
            </div>
          </div>
          </div>

        </div>

        {/* Tabs */}
        <div className="mt-16">
          <div className="flex gap-1 border-b border-border">
            {(["description", "ingredients", "avis"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-3 text-sm font-medium border-b-2 transition-all capitalize ${
                  activeTab === tab ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab === "avis" ? `Avis (${reviewStats.count})` : tab}
              </button>
            ))}
          </div>

          <div className="py-8">
            {activeTab === "description" && (
              <p className="text-muted-foreground leading-relaxed max-w-2xl">{product.description}</p>
            )}
            {activeTab === "ingredients" && (
              <p className="text-muted-foreground leading-relaxed max-w-2xl">{product.ingredients || "Informations non disponibles."}</p>
            )}
            {activeTab === "avis" && (
              <div className="space-y-8 max-w-2xl">
                <div className="glass-card p-5 space-y-3">
                  <h3 className="font-serif font-semibold text-foreground">Laisser un avis</h3>
                  <p className="text-xs text-muted-foreground">
                    Réservé aux clients connectés ayant déjà commandé ce produit. Les avis sont modérés avant publication.
                  </p>
                  {!ready ? null : !isAuthenticated ? (
                    <Link to="/connexion">
                      <Button variant="outline" size="sm" className="rounded-xl">
                        Se connecter pour noter
                      </Button>
                    </Link>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setReviewRating(s)}
                            className="p-0.5 rounded"
                            aria-label={`${s} sur 5`}
                          >
                            <Star size={22} className={s <= reviewRating ? "fill-gold text-gold" : "text-border"} />
                          </button>
                        ))}
                      </div>
                      <textarea
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="Votre retour d’expérience…"
                        className="w-full min-h-[100px] rounded-xl bg-muted border-none p-3 text-sm outline-none focus:ring-2 focus:ring-primary/30"
                      />
                      <Button
                        type="button"
                        size="sm"
                        className="rounded-xl"
                        disabled={reviewSubmitting || reviewComment.trim().length < 3}
                        onClick={() => void submitReview()}
                      >
                        {reviewSubmitting ? "Envoi…" : "Envoyer pour modération"}
                      </Button>
                    </div>
                  )}
                </div>
                {reviewsLoading ? (
                  <p className="text-sm text-muted-foreground">Chargement des avis…</p>
                ) : reviewsList.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Pas encore d’avis publiés pour ce produit.</p>
                ) : (
                  <ul className="space-y-4">
                    {reviewsList.map((r) => (
                      <li key={r.id} className="glass-card p-5">
                        <div className="flex items-center justify-between mb-2 gap-2">
                          <span className="font-medium text-foreground">{r.author_label}</span>
                          <span className="text-xs text-muted-foreground">
                            {new Date(r.created_at).toLocaleDateString("fr-FR", {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                            })}
                          </span>
                        </div>
                        <div className="flex mb-2">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star key={s} size={14} className={s <= r.rating ? "fill-gold text-gold" : "text-border"} />
                          ))}
                        </div>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">{r.comment || "—"}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Related */}
        {related.length > 0 && (
          <div className="mt-12">
            <h2 className="text-2xl font-serif font-bold text-foreground mb-6">Produits similaires</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default ProductDetailPage;
