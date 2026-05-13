import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";
import heroImage from "@/assets/hero-skincare.jpg";

const HeroSection = () => {
  return (
    <section className="relative overflow-hidden">
      <div className="gradient-hero">
        <div className="container mx-auto px-4 py-12 md:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            {/* Text */}
            <div className="space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-card/60 backdrop-blur-sm text-sm font-medium text-primary">
                <Sparkles size={16} />
                Nouvelle collection printemps 2026
              </div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-serif font-bold leading-tight text-foreground">
                Révélez votre
                <span className="text-gradient block">beauté naturelle</span>
              </h1>
              <p className="text-muted-foreground text-base md:text-lg max-w-md mx-auto lg:mx-0 leading-relaxed">
                Découvrez notre sélection de soins premium pour une peau éclatante. Des formules douces, naturelles et efficaces.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
                <Link to="/boutique">
                  <Button size="lg" className="rounded-full px-8 text-base font-semibold shadow-lg hover:shadow-xl transition-all">
                    Découvrir la boutique
                    <ArrowRight size={18} className="ml-2" />
                  </Button>
                </Link>
                <Link to="/categories">
                  <Button variant="outline" size="lg" className="rounded-full px-8 text-base border-primary/30 hover:bg-primary/5">
                    Nos catégories
                  </Button>
                </Link>
              </div>
            </div>

            {/* Image */}
            <div className="relative">
              <div className="rounded-3xl overflow-hidden shadow-2xl shadow-primary/10">
                <img
                  src={heroImage}
                  alt="Collection de soins L'Elixir"
                  width={1920}
                  height={1080}
                  className="w-full h-auto object-cover"
                />
              </div>
              {/* Floating card */}
              <div className="absolute -bottom-4 -left-4 md:bottom-6 md:-left-6 glass-card p-4 shadow-lg animate-fade-in">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-lg">
                    🌿
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">100% Naturel</p>
                    <p className="text-xs text-muted-foreground">Formules clean</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
