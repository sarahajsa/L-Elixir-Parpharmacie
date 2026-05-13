import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock, Sparkles, Boxes } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";

const StockLoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { login, logout, isAuthenticated, user, ready } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (!ready || !isAuthenticated || !user) return;
    if (!user.is_staff) {
      toast({
        title: "Accès refusé",
        description: "Ce compte n’a pas les autorisations nécessaires.",
        variant: "destructive",
      });
      logout();
    }
  }, [ready, isAuthenticated, user, logout, toast]);

  if (ready && isAuthenticated && user?.is_staff) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const me = await login(email, password);
      if (!me.is_staff) {
        logout();
        toast({
          title: "Compte non autorisé",
          description: "Ce compte n’a pas les autorisations nécessaires.",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Bienvenue", description: "Interface gestion magasin" });
      navigate("/");
    } catch {
      toast({ title: "Connexion impossible", description: "E-mail ou mot de passe incorrect.", variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-cream via-background to-rose-light/30 p-4">
      <div className="w-full max-w-md rounded-2xl border border-border/50 bg-card/80 backdrop-blur-xl shadow-xl overflow-hidden">
        <div className="gradient-pink p-8 text-center">
          <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-card/80 flex items-center justify-center">
            <Boxes className="text-primary" size={28} />
          </div>
          <h1 className="font-serif text-2xl font-bold flex items-center justify-center gap-2">
            Gestion magasin <Sparkles size={18} className="text-primary" />
          </h1>
          <p className="text-sm text-muted-foreground mt-2">Connexion à l’espace de gestion.</p>
        </div>
        <form onSubmit={(e) => void handleSubmit(e)} className="p-8 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="su">E-mail</Label>
            <Input
              id="su"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-xl"
              required
              autoFocus
              autoComplete="username"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sp">Mot de passe</Label>
            <Input
              id="sp"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-xl"
              required
              autoComplete="current-password"
            />
          </div>
          <Button type="submit" className="w-full rounded-xl gap-2">
            <Lock size={16} />
            Connexion
          </Button>
        </form>
      </div>
    </div>
  );
};

export default StockLoginPage;
