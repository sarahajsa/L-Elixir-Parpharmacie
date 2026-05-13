import { Button } from "@/components/ui/button";

const NewsletterSection = () => {
  return (
    <section className="container mx-auto px-4 py-16">
      <div className="gradient-pink rounded-3xl p-8 md:p-12 text-center">
        <h2 className="text-2xl md:text-3xl font-serif font-bold text-foreground mb-3">
          Rejoignez la communauté L'Elixir
        </h2>
        <p className="text-muted-foreground mb-6 max-w-md mx-auto text-sm">
          Inscrivez-vous pour recevoir nos offres exclusives et conseils beauté.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
          <input
            type="email"
            placeholder="Votre adresse email"
            className="flex-1 px-5 py-3 rounded-full bg-card border border-border text-sm outline-none focus:ring-2 focus:ring-primary/30"
          />
          <Button className="rounded-full px-6 shadow-md">
            S'inscrire
          </Button>
        </div>
      </div>
    </section>
  );
};

export default NewsletterSection;
