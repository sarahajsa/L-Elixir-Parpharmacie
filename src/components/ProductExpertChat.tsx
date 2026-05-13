import { useState, useRef, useEffect } from "react";
import { Send, Bot, User, Sparkles } from "lucide-react";
import { formatPrice } from "@/data/products";
import { useCart } from "@/context/CartContext";
import { Link } from "react-router-dom";

interface BackendProduct {
  id: number;
  name: string;
  price: number;
  slug?: string;
  image?: string;
  images?: { image: string }[];
  brand?: string;
}

interface Message {
  role: "bot" | "user";
  text: string;
  products?: BackendProduct[];
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

type Props = {
  productId: number;
  productName: string;
};

const ProductExpertChat = ({ productId, productName }: Props) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "bot",
      text: `Je connais bien **${productName}**. Posez-moi comment l’utiliser, à qui il convient, la composition, ou demandez des alternatives — je m’appuie sur notre catalogue et la fiche produit.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { addToCart } = useCart();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const serializeImage = (product: BackendProduct) => {
    const src = product.images?.[0]?.image || product.image || "";
    if (!src) return "";
    return src.startsWith("http") ? src : `${API_BASE_URL}${src}`;
  };

  const addBotMessage = (text: string, products?: BackendProduct[]) => {
    setMessages((prev) => [...prev, { role: "bot", text, products }]);
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    const q = input;
    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setInput("");
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/chatbot/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: q, product_id: productId }),
      });
      if (!response.ok) throw new Error("chatbot");
      const data = (await response.json()) as { message: string; recommendations?: BackendProduct[] };
      addBotMessage(data.message, data.recommendations);
    } catch {
      addBotMessage("Service momentanément indisponible. Réessayez dans un instant.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-card flex flex-col overflow-hidden rounded-2xl border border-border/60 h-[min(520px,70vh)] lg:sticky lg:top-28">
      <div className="gradient-pink p-3 flex items-center gap-2 shrink-0">
        <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center">
          <Sparkles size={18} className="text-primary" />
        </div>
        <div>
          <h3 className="font-serif font-bold text-foreground text-sm">Assistante produit (IA)</h3>
          <p className="text-[10px] text-muted-foreground">Conseils selon la fiche &amp; le catalogue</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-sm">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-2 ${msg.role === "user" ? "justify-end" : ""}`}>
            {msg.role === "bot" && (
              <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                <Bot size={12} className="text-primary" />
              </div>
            )}
            <div className={`max-w-[88%] ${msg.role === "user" ? "order-first" : ""}`}>
              <div
                className={`rounded-2xl px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground rounded-tr-sm"
                    : "bg-muted text-foreground rounded-tl-sm"
                }`}
              >
                {msg.text.replace(/\*\*(.+?)\*\*/g, "$1")}
              </div>
              {msg.products && msg.products.length > 0 && (
                <div className="mt-2 space-y-1.5">
                  {msg.products.map((p) => (
                    <div key={p.id} className="bg-card border border-border rounded-lg p-2 flex gap-2">
                      <img src={serializeImage(p)} alt="" className="w-10 h-10 rounded-md object-cover" />
                      <div className="flex-1 min-w-0">
                        <Link to={`/produit/${p.id}`} className="text-xs font-medium truncate hover:text-primary block">
                          {p.name}
                        </Link>
                        <div className="flex items-center justify-between mt-0.5 gap-1">
                          <span className="text-[10px] font-bold">{formatPrice(Number(p.price))}</span>
                          <button
                            type="button"
                            onClick={() => addToCart(p as never)}
                            className="text-[10px] px-2 py-0.5 rounded-full bg-primary text-primary-foreground"
                          >
                            + Panier
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {msg.role === "user" && (
              <div className="w-6 h-6 rounded-full bg-accent flex items-center justify-center shrink-0 mt-0.5">
                <User size={12} className="text-accent-foreground" />
              </div>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-2 border-t border-border shrink-0">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void handleSend()}
            placeholder="Ex. Comment l’utiliser le soir ?"
            className="flex-1 px-3 py-2 rounded-xl bg-muted border-none text-xs outline-none focus:ring-2 focus:ring-primary/30"
          />
          <button
            type="button"
            onClick={() => void handleSend()}
            disabled={!input.trim() || loading}
            className="w-9 h-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center disabled:opacity-50"
          >
            <Send size={14} />
          </button>
        </div>
        <div className="flex gap-1 mt-1.5 overflow-x-auto pb-0.5">
          {["Mode d’emploi", "Ingrédients", "Pour quelle peau ?", "Produits similaires"].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setInput(q)}
              className="px-2 py-0.5 rounded-full bg-muted/80 text-[10px] text-muted-foreground hover:bg-primary/15 whitespace-nowrap"
            >
              {q}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ProductExpertChat;
