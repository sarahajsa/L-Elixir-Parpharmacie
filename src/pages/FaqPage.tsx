import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Link } from "react-router-dom";

const Card = ({ title, desc, to }: { title: string; desc: string; to: string }) => (
  <Link to={to} className="glass-card p-7 rounded-3xl hover-lift transition-all block">
    <h2 className="font-serif font-bold text-xl text-foreground mb-2">{title}</h2>
    <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
  </Link>
);

const FaqPage = () => {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="container mx-auto px-4 py-10">
        <div className="text-center mb-10">
          <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground mb-3">FAQ &amp; Aide</h1>
          <p className="text-muted-foreground">Les réponses aux questions fréquentes</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
          <Card
            title="Livraison"
            desc="Délais, frais, suivi et zones de livraison au Maroc."
            to="/aide/livraison"
          />
          <Card
            title="Retours"
            desc="Conditions de retour, remboursement et échanges."
            to="/aide/retours"
          />
          <Card
            title="Politique de confidentialité"
            desc="Données personnelles, cookies et sécurité."
            to="/aide/confidentialite"
          />
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default FaqPage;

