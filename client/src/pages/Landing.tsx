import { Sparkles, Shirt, Camera, ShoppingBag, Star, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const features = [
  {
    icon: Camera,
    title: "Wardrobe Scanning",
    description: "Upload photos of your clothes and let AI categorize them automatically by style, color, and season.",
  },
  {
    icon: Sparkles,
    title: "AI Styling Advice",
    description: "Get personalized outfit recommendations and style tips from your virtual fashion consultant.",
  },
  {
    icon: ShoppingBag,
    title: "Stop-Purchase Check",
    description: "Before buying, check if you already have something similar. Save money and reduce clutter.",
  },
  {
    icon: Briefcase,
    title: "Capsule Wardrobe",
    description: "AI analyzes your collection and creates a perfect 20-30 piece wardrobe that works together.",
  },
  {
    icon: Star,
    title: "Celebrity Style",
    description: "Get inspired by your favorite celebrities and influencers. Recreate their signature looks.",
  },
  {
    icon: Shirt,
    title: "Outfit Generator",
    description: "Create stunning outfit combinations from your wardrobe for any occasion or season.",
  },
];

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="font-serif text-2xl font-semibold tracking-tight" data-testid="text-logo">
              StyleAI
            </span>
          </div>
          <Button onClick={handleLogin} data-testid="button-login">
            Sign In
          </Button>
        </div>
      </header>

      <main>
        <section className="py-20 px-4">
          <div className="max-w-4xl mx-auto text-center">
            <p className="font-display uppercase text-sm tracking-widest text-primary mb-4">
              Your Personal Fashion Assistant
            </p>
            <h1 className="font-serif text-5xl md:text-6xl lg:text-7xl font-bold leading-tight mb-6">
              Elevate Your Style with{" "}
              <span className="text-primary">AI</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
              Transform your wardrobe management with intelligent styling recommendations, 
              smart shopping decisions, and personalized fashion advice.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <Button size="lg" onClick={handleLogin} data-testid="button-get-started">
                Get Started Free
              </Button>
              <Button variant="outline" size="lg" onClick={handleLogin} data-testid="button-learn-more">
                Learn More
              </Button>
            </div>
          </div>
        </section>

        <section className="py-16 px-4 bg-card/50">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-12">
              <p className="font-display uppercase text-sm tracking-widest text-primary mb-2">
                Features
              </p>
              <h2 className="font-serif text-3xl md:text-4xl font-bold">
                Everything You Need
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((feature, index) => (
                <Card 
                  key={feature.title} 
                  className="border-0 bg-card shadow-sm"
                  data-testid={`card-feature-${index}`}
                >
                  <CardContent className="p-6">
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                      <feature.icon className="w-6 h-6 text-primary" />
                    </div>
                    <h3 className="font-display font-semibold text-lg mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 px-4">
          <div className="max-w-4xl mx-auto text-center">
            <p className="font-display uppercase text-sm tracking-widest text-primary mb-2">
              Get Started Today
            </p>
            <h2 className="font-serif text-3xl md:text-4xl font-bold mb-6">
              Ready to Transform Your Wardrobe?
            </h2>
            <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
              Join thousands of fashion-forward individuals who have elevated their style 
              with our AI-powered platform.
            </p>
            <Button size="lg" onClick={handleLogin} data-testid="button-join-now">
              Join Now
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t py-8 px-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            <span className="font-serif font-semibold">StyleAI</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Your personal AI fashion stylist
          </p>
        </div>
      </footer>
    </div>
  );
}
