export interface Product {
  id: number;
  name: string;
  slug?: string;
  brand: string;
  price: number;
  oldPrice?: number;
  image: string;
  category: string;
  /** Slug catégorie (API Django) — préféré pour filtrer la boutique */
  category_slug?: string;
  rating: number;
  reviews: number;
  badge?: string;
  inStock: boolean;
  description: string;
  ingredients?: string;
  /** Code-barres EAN / interne — aligné avec l’API Django après seed */
  barcode?: string;
}

/** Données locales pour la gestion (AdminContext) ; la boutique charge l’API. */
export const products: Product[] = [
  {
    id: 1,
    name: "CeraVe Gel moussant hydratant",
    brand: "CeraVe",
    price: 129,
    barcode: "3337875597187",
    image: "https://images.unsplash.com/photo-1556228578-8c89e6adf883?auto=format&fit=crop&w=800&q=80",
    category: "Nettoyant",
    rating: 4.8,
    reviews: 512,
    badge: "Best-seller",
    inStock: true,
    description: "Nettoyant visage et corps aux 3 céramides essentiels. Respecte la barrière cutanée.",
    ingredients: "Céramides NP, AP, EOP, acide hyaluronique, niacinamide",
  },
  {
    id: 2,
    name: "Bioderma Sensibio H2O",
    brand: "Bioderma",
    price: 149,
    oldPrice: 169,
    barcode: "3401392477265",
    image: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80",
    category: "Nettoyant",
    rating: 4.9,
    reviews: 890,
    badge: "Promo",
    inStock: true,
    description: "Solution micellaire démaquillante pour peaux sensibles. Sans rinçage.",
    ingredients: "Eau micellaire, micelles, extrait de rhubarbe",
  },
  {
    id: 3,
    name: "Vichy Capital Soleil UV Age Daily SPF 50",
    brand: "Vichy",
    price: 239,
    barcode: "3433425795414",
    image: "https://images.unsplash.com/photo-1526947425960-945c224e3484?auto=format&fit=crop&w=800&q=80",
    category: "Solaire",
    rating: 4.7,
    reviews: 156,
    badge: "Nouveau",
    inStock: true,
    description: "Fluide anti-âge SPF 50 pour une protection quotidienne contre les UV et la pollution.",
    ingredients: "Eau thermale de Vichy, filtres UVA/UVB, niacinamide",
  },
  {
    id: 4,
    name: "La Roche-Posay Effaclar Duo+",
    brand: "La Roche-Posay",
    price: 189,
    barcode: "3337872413015",
    image: "https://images.unsplash.com/photo-1570194065650-d99fb4b38b14?auto=format&fit=crop&w=800&q=80",
    category: "Soin visage",
    rating: 4.6,
    reviews: 423,
    inStock: true,
    description: "Soin correcteur anti-imperfections pour peaux grasses à tendance acnéique.",
    ingredients: "Niacinamide, LHA, zinc PCA, eau thermale",
  },
  {
    id: 5,
    name: "CeraVe Crème hydratante visage et corps",
    brand: "CeraVe",
    price: 119,
    barcode: "3337875597040",
    image: "https://images.unsplash.com/photo-1571875257727-256c39da42af?auto=format&fit=crop&w=800&q=80",
    category: "Soin visage",
    rating: 4.8,
    reviews: 670,
    inStock: true,
    description: "Crème riche pour restaurer la barrière cutanée. Peaux sèches à très sèches.",
    ingredients: "3 céramides, acide hyaluronique",
  },
  {
    id: 6,
    name: "Bioderma Atoderm PP Baume",
    brand: "Bioderma",
    price: 175,
    oldPrice: 199,
    barcode: "3401350238638",
    image: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=800&q=80",
    category: "Soin visage",
    rating: 4.7,
    reviews: 210,
    badge: "Promo",
    inStock: true,
    description: "Baume anti-grattage pour peaux très sèches et atopiques.",
    ingredients: "Vitamine PP, émollients, D.A.F. breveté",
  },
  {
    id: 7,
    name: "Vichy Minéral 89",
    brand: "Vichy",
    price: 199,
    barcode: "3433422405009",
    image: "https://images.unsplash.com/photo-1629198688000-71f23e745b6c?auto=format&fit=crop&w=800&q=80",
    category: "Sérum",
    rating: 4.8,
    reviews: 340,
    badge: "Best-seller",
    inStock: true,
    description: "Booster quotidien fortifiant et repulpant pour toutes les peaux.",
    ingredients: "89 % eau volcanique de Vichy, acide hyaluronique",
  },
  {
    id: 8,
    name: "Eucerin Hyaluron-Filler Soin de jour SPF 30",
    brand: "Eucerin",
    price: 259,
    barcode: "4005800873250",
    image: "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80",
    category: "Soin visage",
    rating: 4.5,
    reviews: 98,
    inStock: true,
    description: "Soin anti-rides jour avec protection UVA/UVB pour peaux normales à mixtes.",
    ingredients: "Acide hyaluronique, glycine saponine, filtres UV",
  },
  {
    id: 9,
    name: "Avène Cicalfate+ Crème réparatrice",
    brand: "Avène",
    price: 139,
    barcode: "3282770209706",
    image: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80",
    category: "Soin visage",
    rating: 4.6,
    reviews: 267,
    inStock: true,
    description: "Crème apaisante et réparatrice pour peaux irritées ou fragilisées.",
    ingredients: "Eau thermale Avène, C+-Restore, sulfate de cuivre-zinc",
  },
  {
    id: 10,
    name: "Bioderma Sébium Gel moussant",
    brand: "Bioderma",
    price: 109,
    barcode: "3401350216077",
    image: "https://images.unsplash.com/photo-1515377905703-c4788e51af15?auto=format&fit=crop&w=800&q=80",
    category: "Nettoyant",
    rating: 4.5,
    reviews: 312,
    inStock: true,
    description: "Gel nettoyant purifiant pour peaux mixtes à grasses.",
    ingredients: "Fluidactiv breveté, zinc, cuivre",
  },
  {
    id: 11,
    name: "Vichy Aqualia Thermal Gel-crème",
    brand: "Vichy",
    price: 169,
    barcode: "3433420480048",
    image: "https://images.unsplash.com/photo-1617897903246-719242758050?auto=format&fit=crop&w=800&q=80",
    category: "Soin visage",
    rating: 4.4,
    reviews: 145,
    inStock: true,
    description: "Hydratation 48h, texture gel-crème fraîche pour peaux déshydratées.",
    ingredients: "Eau thermale, acide hyaluronique, sugars mannose",
  },
  {
    id: 12,
    name: "La Roche-Posay Anthelios XL SPF 50+ Fluide",
    brand: "La Roche-Posay",
    price: 219,
    oldPrice: 249,
    barcode: "3337875543456",
    image: "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=800&q=80",
    category: "Solaire",
    rating: 4.8,
    reviews: 501,
    badge: "Promo",
    inStock: true,
    description: "Très haute protection solaire visage, texture invisible, peaux sensibles.",
    ingredients: "Mexoryl XL, filtres UVA/UVB, eau thermale",
  },
];

/** Ordre d’affichage des catégories (slug API). Les compteurs viennent de l’API. */
export const SHOP_CATEGORY_SLUG_ORDER = [
  "soin-visage",
  "serum",
  "nettoyant",
  "solaire",
  "masque",
  "levres",
] as const;

export const CATEGORY_ICONS: Record<string, string> = {
  "soin-visage": "✨",
  serum: "💧",
  nettoyant: "🫧",
  solaire: "☀️",
  masque: "🧖‍♀️",
  levres: "💋",
};

/** Noms exacts des catégories (formulaires admin alignés sur le backend). */
export const ADMIN_CATEGORY_NAMES = [
  "Soin visage",
  "Sérum",
  "Nettoyant",
  "Solaire",
  "Masque",
  "Lèvres",
  "Pack",
];

export const formatPrice = (price: number) => price.toLocaleString("fr-MA", { maximumFractionDigits: 2 }) + " DH";
