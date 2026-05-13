import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { products as initialProducts, type Product } from "@/data/products";

export interface StockMovement {
  id: number;
  productId: number;
  productName: string;
  type: "ENTREE" | "SORTIE" | "AJUSTEMENT";
  quantity: number;
  date: string;
  motif: string;
}

export interface Supplier {
  id: number;
  nom: string;
  contact: string;
  email: string;
  telephone: string;
  adresse: string;
}

export interface SupplierDelivery {
  id: number;
  supplierId: number;
  supplierName: string;
  date: string;
  statut: "EN_ATTENTE" | "VALIDEE";
  montantTotal: number;
  produits: { productId: number; productName: string; quantite: number; prixAchat: number }[];
}

export interface AdminOrder {
  id: number;
  clientNom: string;
  clientEmail: string;
  date: string;
  montantTotal: number;
  statut: "EN_ATTENTE" | "EN_PREPARATION" | "EXPEDIEE" | "LIVREE" | "ANNULEE";
  paiement: "COD" | "CARTE";
  adresseLivraison: string;
  lignes: { productId: number; productName: string; quantite: number; prixUnitaire: number }[];
}

export interface AdminAlert {
  id: number;
  type: "STOCK_FAIBLE" | "COMMANDE_EN_ATTENTE" | "PAIEMENT_NON_VALIDE";
  message: string;
  date: string;
  lue: boolean;
}

interface AdminContextType {
  // auth
  isAdmin: boolean;
  login: (username: string, password: string) => boolean;
  logout: () => void;
  // products
  adminProducts: (Product & { stock: number; seuilAlerte: number; supplierId?: number })[];
  addProduct: (p: Omit<Product, "id"> & { stock: number; seuilAlerte: number; supplierId?: number; barcode?: string }) => void;
  updateProduct: (id: number, data: Partial<Product & { stock: number; seuilAlerte: number; supplierId?: number; barcode?: string }>) => void;
  deleteProduct: (id: number) => void;
  decrementStock: (productId: number, qty: number) => void;
  // movements
  movements: StockMovement[];
  // suppliers
  suppliers: Supplier[];
  addSupplier: (s: Omit<Supplier, "id">) => void;
  updateSupplier: (id: number, data: Partial<Supplier>) => void;
  deleteSupplier: (id: number) => void;
  // deliveries
  deliveries: SupplierDelivery[];
  addDelivery: (d: Omit<SupplierDelivery, "id" | "supplierName">) => void;
  validateDelivery: (id: number) => void;
  // orders
  orders: AdminOrder[];
  addOrder: (o: Omit<AdminOrder, "id">) => void;
  updateOrderStatus: (id: number, statut: AdminOrder["statut"]) => void;
  // alerts
  alerts: AdminAlert[];
  markAlertRead: (id: number) => void;
}

const AdminContext = createContext<AdminContextType | undefined>(undefined);

const seedSuppliers: Supplier[] = [
  { id: 1, nom: "Pharma Distrib Maroc", contact: "Karim Benali", email: "k.benali@pharmadistrib.ma", telephone: "+212 522 445 678", adresse: "Zone Industrielle Sidi Bernoussi, Casablanca" },
  { id: 2, nom: "BeautyImport SARL", contact: "Sara Alaoui", email: "contact@beautyimport.ma", telephone: "+212 537 998 112", adresse: "Avenue Mohammed V, Rabat" },
  { id: 3, nom: "K-Beauty Maroc", contact: "Lina Ouazzani", email: "lina@kbeautyma.com", telephone: "+212 524 332 109", adresse: "Gueliz, Marrakech" },
];

const seedOrders: AdminOrder[] = [
  {
    id: 1001, clientNom: "Amina Berrada", clientEmail: "amina.b@email.com",
    date: "2026-04-20", montantTotal: 278, statut: "EN_ATTENTE", paiement: "COD",
    adresseLivraison: "12 Rue Tarik, Casablanca",
    lignes: [
      { productId: 1, productName: "CeraVe Gel moussant hydratant", quantite: 1, prixUnitaire: 129 },
      { productId: 2, productName: "Bioderma Sensibio H2O", quantite: 1, prixUnitaire: 149 },
    ],
  },
  {
    id: 1002, clientNom: "Yassine El Mansouri", clientEmail: "y.mansouri@email.com",
    date: "2026-04-19", montantTotal: 219, statut: "EN_PREPARATION", paiement: "CARTE",
    adresseLivraison: "45 Bd Anfa, Casablanca",
    lignes: [{ productId: 12, productName: "La Roche-Posay Anthelios XL SPF 50+ Fluide", quantite: 1, prixUnitaire: 219 }],
  },
  {
    id: 1003, clientNom: "Salma Tazi", clientEmail: "salma.t@email.com",
    date: "2026-04-18", montantTotal: 199, statut: "LIVREE", paiement: "COD",
    adresseLivraison: "8 Rue Hassan II, Rabat",
    lignes: [{ productId: 7, productName: "Vichy Minéral 89", quantite: 1, prixUnitaire: 199 }],
  },
];

export const AdminProvider = ({ children }: { children: ReactNode }) => {
  const [isAdmin, setIsAdmin] = useState<boolean>(() => sessionStorage.getItem("admin_logged") === "1");

  const defaultStocks = [30, 45, 20, 25, 40, 18, 35, 12, 22, 28, 24, 50];
  const [adminProducts, setAdminProducts] = useState(() =>
    initialProducts.map((p, i) => ({
      ...p,
      stock: defaultStocks[i] ?? 20,
      seuilAlerte: 10,
      supplierId: (i % 3) + 1,
    }))
  );
  const [movements, setMovements] = useState<StockMovement[]>([
    { id: 1, productId: 2, productName: "Bioderma Sensibio H2O", type: "ENTREE", quantity: 24, date: "2026-04-15", motif: "Réception fournisseur" },
    { id: 2, productId: 10, productName: "Bioderma Sébium Gel moussant", type: "SORTIE", quantity: 6, date: "2026-04-18", motif: "Vente client" },
  ]);
  const [suppliers, setSuppliers] = useState<Supplier[]>(seedSuppliers);
  const [deliveries, setDeliveries] = useState<SupplierDelivery[]>([
    { id: 1, supplierId: 1, supplierName: "Pharma Distrib Maroc", date: "2026-04-15", statut: "VALIDEE", montantTotal: 4200, produits: [{ productId: 2, productName: "Bioderma Sensibio H2O", quantite: 24, prixAchat: 95 }] },
    { id: 2, supplierId: 3, supplierName: "K-Beauty Maroc", date: "2026-04-22", statut: "EN_ATTENTE", montantTotal: 3600, produits: [{ productId: 7, productName: "Vichy Minéral 89", quantite: 18, prixAchat: 120 }] },
  ]);
  const [orders, setOrders] = useState<AdminOrder[]>(seedOrders);
  const [alerts, setAlerts] = useState<AdminAlert[]>([]);

  // auto-generate stock alerts
  useEffect(() => {
    const stockAlerts: AdminAlert[] = adminProducts
      .filter((p) => p.stock <= p.seuilAlerte)
      .map((p) => ({
        id: 1000 + p.id,
        type: "STOCK_FAIBLE",
        message: `Stock faible : ${p.name} (${p.stock} unités restantes)`,
        date: new Date().toISOString().slice(0, 10),
        lue: false,
      }));
    const orderAlerts: AdminAlert[] = orders
      .filter((o) => o.statut === "EN_ATTENTE")
      .map((o) => ({
        id: 2000 + o.id,
        type: "COMMANDE_EN_ATTENTE",
        message: `Commande #${o.id} en attente de traitement`,
        date: o.date,
        lue: false,
      }));
    setAlerts([...stockAlerts, ...orderAlerts]);
  }, [adminProducts, orders]);

  const login = (username: string, password: string) => {
    if (username === "admin" && password === "admin123") {
      setIsAdmin(true);
      sessionStorage.setItem("admin_logged", "1");
      return true;
    }
    return false;
  };

  const logout = () => {
    setIsAdmin(false);
    sessionStorage.removeItem("admin_logged");
  };

  const addProduct: AdminContextType["addProduct"] = (p) => {
    const newId = Math.max(...adminProducts.map((x) => x.id)) + 1;
    setAdminProducts((prev) => [...prev, { ...p, id: newId, supplierId: p.supplierId ?? 1 }]);
    setMovements((prev) => [
      ...prev,
      { id: prev.length + 1, productId: newId, productName: p.name, type: "ENTREE", quantity: p.stock, date: new Date().toISOString().slice(0, 10), motif: "Création initiale" },
    ]);
  };

  const updateProduct: AdminContextType["updateProduct"] = (id, data) => {
    setAdminProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...data } : p)));
  };

  const deleteProduct = (id: number) => {
    setAdminProducts((prev) => prev.filter((p) => p.id !== id));
  };

  const decrementStock = (productId: number, qty: number) => {
    setAdminProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, stock: Math.max(0, p.stock - qty), inStock: p.stock - qty > 0 } : p))
    );
    const product = adminProducts.find((p) => p.id === productId);
    if (product) {
      setMovements((prev) => [
        ...prev,
        { id: prev.length + 1, productId, productName: product.name, type: "SORTIE", quantity: qty, date: new Date().toISOString().slice(0, 10), motif: "Vente client" },
      ]);
    }
  };

  const addSupplier: AdminContextType["addSupplier"] = (s) => {
    const newId = Math.max(0, ...suppliers.map((x) => x.id)) + 1;
    setSuppliers((prev) => [...prev, { ...s, id: newId }]);
  };
  const updateSupplier: AdminContextType["updateSupplier"] = (id, data) => {
    setSuppliers((prev) => prev.map((s) => (s.id === id ? { ...s, ...data } : s)));
  };
  const deleteSupplier = (id: number) => {
    setSuppliers((prev) => prev.filter((s) => s.id !== id));
  };

  const addDelivery: AdminContextType["addDelivery"] = (d) => {
    const supplier = suppliers.find((s) => s.id === d.supplierId);
    const newId = Math.max(0, ...deliveries.map((x) => x.id)) + 1;
    setDeliveries((prev) => [...prev, { ...d, id: newId, supplierName: supplier?.nom ?? "—" }]);
  };
  const validateDelivery = (id: number) => {
    const delivery = deliveries.find((d) => d.id === id);
    if (!delivery || delivery.statut === "VALIDEE") return;
    setDeliveries((prev) => prev.map((d) => (d.id === id ? { ...d, statut: "VALIDEE" } : d)));
    delivery.produits.forEach((line) => {
      setAdminProducts((prev) => prev.map((p) => (p.id === line.productId ? { ...p, stock: p.stock + line.quantite, inStock: true } : p)));
      setMovements((prev) => [
        ...prev,
        { id: prev.length + 1, productId: line.productId, productName: line.productName, type: "ENTREE", quantity: line.quantite, date: new Date().toISOString().slice(0, 10), motif: `Réception fournisseur #${id}` },
      ]);
    });
  };

  const addOrder: AdminContextType["addOrder"] = (o) => {
    const newId = Math.max(...orders.map((x) => x.id)) + 1;
    setOrders((prev) => [{ ...o, id: newId }, ...prev]);
  };

  const updateOrderStatus: AdminContextType["updateOrderStatus"] = (id, statut) => {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, statut } : o)));
  };

  const markAlertRead = (id: number) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, lue: true } : a)));
  };

  return (
    <AdminContext.Provider
      value={{
        isAdmin, login, logout,
        adminProducts, addProduct, updateProduct, deleteProduct, decrementStock,
        movements,
        suppliers, addSupplier, updateSupplier, deleteSupplier,
        deliveries, addDelivery, validateDelivery,
        orders, addOrder, updateOrderStatus,
        alerts, markAlertRead,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
};

export const useAdmin = () => {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used within AdminProvider");
  return ctx;
};
