import { useState, useRef, useEffect } from "react";
import { MessageCircle, X, Send, Bot, User, Sparkles } from "lucide-react";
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

const ChatbotWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "bot",
      text: "Bonjour ! 🌸 Je suis l'assistante beauté de L'Elixir. Décrivez-moi votre type de peau ou vos préoccupations, et je vous recommanderai les meilleurs produits !",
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
    const botMsg: Message = { role: "bot", text, products };
    setMessages((prev) => [...prev, botMsg]);
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMsg: Message = { role: "user", text: input };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/chatbot/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: input }),
      });

      if (!response.ok) {
        throw new Error("Erreur service chatbot");
      }

      const data = await response.json();
      addBotMessage(data.message, data.recommendations);
    } catch (error) {
      addBotMessage(
        "Désolé, le service de recommandation est momentanément indisponible. Décrivez votre problème et je ferai de mon mieux.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Toggle button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full shadow-xl flex items-center justify-center transition-all duration-300 ${
          isOpen ? "bg-foreground text-background rotate-0" : "bg-primary text-primary-foreground animate-bounce"
        }`}
        style={{ animationIterationCount: 3 }}
      >
        {isOpen ? <X size={24} /> : <MessageCircle size={24} />}
      </button>

      {/* Chat window */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 z-50 w-[360px] max-w-[calc(100vw-2rem)] h-[500px] max-h-[70vh] glass-card shadow-2xl flex flex-col animate-fade-in overflow-hidden">
          {/* Header */}
          <div className="gradient-pink p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
              <Sparkles size={20} className="text-primary" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-foreground text-sm">Assistante Beauté</h3>
              <p className="text-xs text-muted-foreground">L'Elixir · En ligne</p>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg, i) => (
              <div key={i} className={`flex gap-2 ${msg.role === "user" ? "justify-end" : ""}`}>
                {msg.role === "bot" && (
                  <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-1">
                    <Bot size={14} className="text-primary" />
                  </div>
                )}
                <div className={`max-w-[80%] ${msg.role === "user" ? "order-first" : ""}`}>
                  <div
                    className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground rounded-tr-sm"
                        : "bg-muted text-foreground rounded-tl-sm"
                    }`}
                  >
                    {msg.text}
                  </div>
                  {/* Product recommendations */}
                  {msg.products && (
                    <div className="mt-2 space-y-2">
                      {msg.products.map((p) => (
                        <div key={p.id} className="bg-card border border-border rounded-xl p-3 flex gap-3">
                          <img src={serializeImage(p)} alt={p.name} className="w-12 h-12 rounded-lg object-cover" />
                          <div className="flex-1 min-w-0">
                            <Link to={`/produit/${p.id}`} onClick={() => setIsOpen(false)}>
                              <p className="text-xs font-medium text-foreground truncate hover:text-primary">{p.name}</p>
                            </Link>
                            {p.brand && <p className="text-xs text-muted-foreground">{p.brand}</p>}
                            <div className="flex items-center justify-between mt-1">
                              <span className="text-xs font-bold">{formatPrice(p.price)}</span>
                              <button
                                onClick={() => addToCart(p as any)}
                                className="text-[10px] px-2 py-1 rounded-full bg-primary text-primary-foreground font-medium"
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
                  <div className="w-7 h-7 rounded-full bg-accent flex items-center justify-center shrink-0 mt-1">
                    <User size={14} className="text-accent-foreground" />
                  </div>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-3 border-t border-border">
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder="Décrivez votre peau..."
                className="flex-1 px-4 py-2.5 rounded-xl bg-muted border-none text-sm outline-none focus:ring-2 focus:ring-primary/30"
              />
              <button
                onClick={handleSend}
                disabled={!input.trim()}
                className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center disabled:opacity-50 transition-opacity"
              >
                <Send size={16} />
              </button>
            </div>
            <div className="flex gap-1.5 mt-2 overflow-x-auto">
              {["Peau sèche", "Acné", "Anti-âge", "Solaire"].map((q) => (
                <button
                  key={q}
                  onClick={() => { setInput(q); }}
                  className="px-3 py-1 rounded-full bg-muted text-xs text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors whitespace-nowrap"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ChatbotWidget;
