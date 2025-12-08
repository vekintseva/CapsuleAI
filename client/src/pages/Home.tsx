import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { 
  MessageCircle, 
  Shirt, 
  Sparkles, 
  ShoppingBag, 
  TrendingUp,
  Plus,
  ArrowRight
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import type { WardrobeItem, Outfit } from "@shared/schema";

export default function Home() {
  const { user } = useAuth();

  const { data: wardrobeItems, isLoading: itemsLoading } = useQuery<WardrobeItem[]>({
    queryKey: ["/api/wardrobe"],
  });

  const { data: outfits, isLoading: outfitsLoading } = useQuery<Outfit[]>({
    queryKey: ["/api/outfits"],
  });

  const stats = [
    {
      label: "Items in Wardrobe",
      value: wardrobeItems?.length || 0,
      icon: Shirt,
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
    {
      label: "Saved Outfits",
      value: outfits?.length || 0,
      icon: Sparkles,
      color: "text-chart-2",
      bgColor: "bg-chart-2/10",
    },
    {
      label: "Style Score",
      value: "A+",
      icon: TrendingUp,
      color: "text-chart-3",
      bgColor: "bg-chart-3/10",
    },
  ];

  const quickActions = [
    {
      title: "Chat with Stylist",
      description: "Get personalized advice",
      icon: MessageCircle,
      href: "/chat",
      primary: true,
    },
    {
      title: "Add Items",
      description: "Scan your wardrobe",
      icon: Plus,
      href: "/wardrobe",
    },
    {
      title: "Generate Outfit",
      description: "Create new looks",
      icon: Sparkles,
      href: "/outfits",
    },
    {
      title: "Stop-Purchase",
      description: "Check before buying",
      icon: ShoppingBag,
      href: "/stop-purchase",
    },
  ];

  return (
    <div className="p-6 space-y-8 max-w-6xl mx-auto">
      <div className="space-y-2">
        <p className="font-display uppercase text-sm tracking-widest text-primary">
          Welcome back
        </p>
        <h1 className="font-serif text-4xl font-bold" data-testid="text-welcome">
          Hello, {user?.firstName || "Fashionista"}
        </h1>
        <p className="text-muted-foreground">
          Your personal style journey continues. What would you like to do today?
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {stats.map((stat, index) => (
          <Card key={stat.label} data-testid={`card-stat-${index}`}>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-lg ${stat.bgColor} flex items-center justify-center`}>
                  <stat.icon className={`w-6 h-6 ${stat.color}`} />
                </div>
                <div>
                  {itemsLoading || outfitsLoading ? (
                    <Skeleton className="h-8 w-16 mb-1" />
                  ) : (
                    <p className="text-3xl font-serif font-bold" data-testid={`text-stat-value-${index}`}>
                      {stat.value}
                    </p>
                  )}
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="space-y-4">
        <h2 className="font-serif text-2xl font-semibold">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((action, index) => (
            <Link key={action.title} href={action.href}>
              <Card 
                className={`h-full cursor-pointer transition-all duration-200 hover:shadow-md ${
                  action.primary ? "border-primary bg-primary/5" : ""
                }`}
                data-testid={`card-action-${index}`}
              >
                <CardContent className="p-6 flex flex-col h-full">
                  <div className={`w-12 h-12 rounded-lg mb-4 flex items-center justify-center ${
                    action.primary ? "bg-primary" : "bg-muted"
                  }`}>
                    <action.icon className={`w-6 h-6 ${
                      action.primary ? "text-primary-foreground" : "text-muted-foreground"
                    }`} />
                  </div>
                  <h3 className="font-display font-semibold mb-1">{action.title}</h3>
                  <p className="text-sm text-muted-foreground flex-1">{action.description}</p>
                  <div className="flex items-center gap-1 text-primary text-sm font-medium mt-4">
                    <span>Go</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      {wardrobeItems && wardrobeItems.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-semibold">Recent Items</h2>
            <Link href="/wardrobe">
              <Button variant="ghost" size="sm" data-testid="button-view-all-items">
                View All
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {wardrobeItems.slice(0, 5).map((item) => (
              <Card 
                key={item.id} 
                className="overflow-hidden"
                data-testid={`card-item-${item.id}`}
              >
                <div className="aspect-square relative bg-muted">
                  <img
                    src={item.imageUrl}
                    alt={item.name || "Wardrobe item"}
                    className="w-full h-full object-cover"
                  />
                </div>
                <CardContent className="p-3">
                  <p className="font-medium text-sm truncate">{item.name || item.category}</p>
                  <p className="text-xs text-muted-foreground">{item.category}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {(!wardrobeItems || wardrobeItems.length === 0) && !itemsLoading && (
        <Card className="border-dashed" data-testid="card-empty-wardrobe">
          <CardContent className="py-12 text-center">
            <div className="w-16 h-16 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
              <Shirt className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="font-serif text-xl font-semibold mb-2">Your Wardrobe is Empty</h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Start by adding items to your virtual wardrobe. Take photos of your clothes 
              and let AI organize them for you.
            </p>
            <Link href="/wardrobe">
              <Button data-testid="button-add-first-item">
                <Plus className="w-4 h-4 mr-2" />
                Add Your First Item
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
