import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock, Sparkles } from "lucide-react";
import { useAdmin } from "@/context/AdminContext";
import { useToast } from "@/hooks/use-toast";

interface AdminLoginModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const AdminLoginModal = ({ open, onOpenChange }: AdminLoginModalProps) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const { login } = useAdmin();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (login(username, password)) {
      toast({ title: "Bienvenue ✨", description: "Connexion administrateur réussie" });
      onOpenChange(false);
      const shell = import.meta.env.VITE_APP_SHELL ?? "full";
      if (shell === "stock") navigate("/");
      else navigate("/admin");
    } else {
      toast({ title: "Erreur d'authentification", description: "Identifiants invalides", variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md border-0 p-0 overflow-hidden">
        <div className="gradient-pink p-6 text-center">
          <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-card/80 backdrop-blur flex items-center justify-center shadow-sm">
            <Lock className="text-primary" size={24} />
          </div>
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl text-foreground flex items-center gap-2 justify-center">
              Espace Administrateur <Sparkles size={18} className="text-primary" />
            </DialogTitle>
            <DialogDescription className="text-foreground/70 mt-1">
              Accès réservé à la gestion de stock
            </DialogDescription>
          </DialogHeader>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="username">Nom d'utilisateur</Label>
            <Input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              autoFocus
              required
              className="rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Mot de passe</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="rounded-xl"
            />
          </div>
          <p className="text-xs text-muted-foreground text-center bg-muted/50 rounded-lg py-2 px-3">
            Démo : <span className="font-mono font-semibold">admin / admin123</span>
          </p>
          <Button type="submit" className="w-full rounded-xl bg-primary hover:bg-primary/90">
            Se connecter
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AdminLoginModal;
