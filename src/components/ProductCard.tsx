import { useEffect, useState } from "react";
import { Heart, ShoppingBag, Star } from "lucide-react";
import type { Product } from "@/data/products";
import { formatPrice } from "@/data/products";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { Link } from "react-router-dom";
import { imageFallbackUrl, resolveProductImageSrc } from "@/lib/productImage";

interface ProductCardProps {
  product: Product;
}

const ProductCard = ({ product }: ProductCardProps) => {
  const { addToCart } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const wishlisted = isInWishlist(product.id);
  const [imgSrc, setImgSrc] = useState(() => resolveProductImageSrc(product));

  useEffect(() => {
    setImgSrc(resolveProductImageSrc(product));
  }, [product.id, product.image, product.slug]);

  return (
    <div className="group hover-lift rounded-3xl bg-card overflow-hidden border border-border/30">
      <Link to={`/produit/${product.id}`}>
        <div className="relative aspect-square overflow-hidden bg-muted/30">
          <img
            src={imgSrc}
            alt={product.name}
            loading="lazy"
            width={800}
            height={800}
            onError={() => setImgSrc(imageFallbackUrl(product))}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          {product.badge && (
            <span className={`absolute top-3 left-3 px-3 py-1 text-xs font-semibold rounded-full ${
              product.badge === "Promo"
                ? "bg-destructive text-destructive-foreground"
                : product.badge === "Best-seller"
                ? "bg-gold text-primary-foreground"
                : "bg-accent text-accent-foreground"
            }`}>
              {product.badge}
            </span>
          )}
          <div className="absolute inset-0 bg-foreground/0 group-hover:bg-foreground/5 transition-colors duration-300" />
        </div>
      </Link>

      {/* Hover actions */}
      <div className="absolute top-3 right-3 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-x-2 group-hover:translate-x-0" style={{ position: "relative", top: "-100%", float: "right", marginRight: "12px" }}>
        <button
          onClick={() => wishlisted ? removeFromWishlist(product.id) : addToWishlist(product)}
          className={`w-9 h-9 rounded-full shadow-md flex items-center justify-center transition-colors ${
            wishlisted ? "bg-primary text-primary-foreground" : "bg-card/90 backdrop-blur-sm text-foreground/70 hover:text-primary"
          }`}
        >
          <Heart size={16} fill={wishlisted ? "currentColor" : "none"} />
        </button>
        <button
          onClick={() => addToCart(product)}
          className="w-9 h-9 rounded-full bg-primary text-primary-foreground shadow-md flex items-center justify-center hover:bg-primary/90 transition-colors"
        >
          <ShoppingBag size={16} />
        </button>
      </div>

      <div className="p-4">
        <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1">
          {product.brand}
        </p>
        <Link to={`/produit/${product.id}`}>
          <h3 className="font-medium text-foreground text-sm leading-snug mb-2 line-clamp-2 hover:text-primary transition-colors">
            {product.name}
          </h3>
        </Link>
        <div className="flex items-center gap-1 mb-2">
          <Star size={13} className="fill-gold text-gold" />
          <span className="text-xs font-medium text-foreground">{product.rating}</span>
          <span className="text-xs text-muted-foreground">({product.reviews})</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-bold text-foreground">{formatPrice(product.price)}</span>
          {product.oldPrice && (
            <span className="text-sm text-muted-foreground line-through">
              {formatPrice(product.oldPrice)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
