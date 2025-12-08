import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { 
  Sparkles, 
  Plus, 
  Heart, 
  Loader2, 
  Trash2,
  Calendar,
  Sun,
  Cloud,
  Snowflake,
  Leaf
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Outfit, WardrobeItem } from "@shared/schema";

const occasions = [
  "Casual",
  "Work",
  "Date Night",
  "Party",
  "Formal",
  "Sport",
  "Travel",
];

const seasons = [
  { value: "spring", label: "Spring", icon: Leaf },
  { value: "summer", label: "Summer", icon: Sun },
  { value: "fall", label: "Fall", icon: Cloud },
  { value: "winter", label: "Winter", icon: Snowflake },
];

export default function Outfits() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedOccasion, setSelectedOccasion] = useState("Casual");
  const [selectedSeason, setSelectedSeason] = useState("spring");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: outfits, isLoading: outfitsLoading } = useQuery<Outfit[]>({
    queryKey: ["/api/outfits"],
  });

  const { data: wardrobeItems } = useQuery<WardrobeItem[]>({
    queryKey: ["/api/wardrobe"],
  });

  const generateMutation = useMutation({
    mutationFn: async (data: { occasion: string; season: string }) => {
      return await apiRequest("POST", "/api/outfits/generate", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/outfits"] });
      setIsDialogOpen(false);
      toast({
        title: "Outfit Created",
        description: "Your new outfit has been generated!",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to generate outfit. Make sure you have items in your wardrobe.",
        variant: "destructive",
      });
    },
  });

  const toggleFavoriteMutation = useMutation({
    mutationFn: async ({ id, isFavorite }: { id: string; isFavorite: boolean }) => {
      return await apiRequest("PATCH", `/api/outfits/${id}`, { isFavorite });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/outfits"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/outfits/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/outfits"] });
      toast({
        title: "Deleted",
        description: "Outfit removed.",
      });
    },
  });

  const getItemById = (id: string) => wardrobeItems?.find((item) => item.id === id);

  const handleGenerate = () => {
    generateMutation.mutate({
      occasion: selectedOccasion,
      season: selectedSeason,
    });
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="font-display uppercase text-sm tracking-widest text-primary">
            Styling
          </p>
          <h1 className="font-serif text-3xl font-bold" data-testid="text-page-title">
            My Outfits
          </h1>
        </div>
        <Button onClick={() => setIsDialogOpen(true)} data-testid="button-generate">
          <Sparkles className="w-4 h-4 mr-2" />
          Generate Outfit
        </Button>
      </div>

      {outfitsLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-80 rounded-lg" />
          ))}
        </div>
      ) : outfits && outfits.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {outfits.map((outfit) => (
            <Card key={outfit.id} className="overflow-hidden" data-testid={`card-outfit-${outfit.id}`}>
              <div className="aspect-[4/3] bg-muted relative">
                <div className="grid grid-cols-3 h-full p-2 gap-2">
                  {outfit.itemIds.slice(0, 3).map((itemId, idx) => {
                    const item = getItemById(itemId);
                    return item ? (
                      <div key={idx} className="rounded-lg overflow-hidden bg-background">
                        <img
                          src={item.imageUrl}
                          alt={item.name || "Item"}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div key={idx} className="rounded-lg bg-background" />
                    );
                  })}
                </div>
                <div className="absolute top-2 right-2 flex gap-1">
                  <Button
                    variant="secondary"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() =>
                      toggleFavoriteMutation.mutate({
                        id: outfit.id,
                        isFavorite: !outfit.isFavorite,
                      })
                    }
                    data-testid={`button-favorite-${outfit.id}`}
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        outfit.isFavorite ? "fill-primary text-primary" : ""
                      }`}
                    />
                  </Button>
                  <Button
                    variant="secondary"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => deleteMutation.mutate(outfit.id)}
                    data-testid={`button-delete-${outfit.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-display font-semibold">
                    {outfit.name || "Outfit"}
                  </h3>
                  <span className="text-xs text-muted-foreground">
                    {outfit.itemIds.length} items
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {outfit.occasion && (
                    <Badge variant="secondary">
                      <Calendar className="w-3 h-3 mr-1" />
                      {outfit.occasion}
                    </Badge>
                  )}
                  {outfit.season && (
                    <Badge variant="outline">
                      {seasons.find((s) => s.value === outfit.season)?.label || outfit.season}
                    </Badge>
                  )}
                </div>
                {outfit.aiRecommendation && (
                  <p className="text-sm text-muted-foreground mt-3 line-clamp-2">
                    {outfit.aiRecommendation}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-dashed" data-testid="card-empty">
          <CardContent className="py-16 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 mx-auto mb-4 flex items-center justify-center">
              <Sparkles className="w-8 h-8 text-primary" />
            </div>
            <h3 className="font-serif text-xl font-semibold mb-2">
              No Outfits Yet
            </h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Let AI create stunning outfit combinations from your wardrobe.
            </p>
            <Button onClick={() => setIsDialogOpen(true)} data-testid="button-create-first">
              <Sparkles className="w-4 h-4 mr-2" />
              Generate Your First Outfit
            </Button>
          </CardContent>
        </Card>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">Generate Outfit</DialogTitle>
            <DialogDescription>
              AI will create a stylish outfit from your wardrobe based on your preferences.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-display uppercase tracking-wider text-muted-foreground mb-2 block">
                Occasion
              </label>
              <Select value={selectedOccasion} onValueChange={setSelectedOccasion}>
                <SelectTrigger data-testid="select-occasion">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {occasions.map((occ) => (
                    <SelectItem key={occ} value={occ}>
                      {occ}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-display uppercase tracking-wider text-muted-foreground mb-2 block">
                Season
              </label>
              <div className="grid grid-cols-4 gap-2">
                {seasons.map((season) => (
                  <Button
                    key={season.value}
                    variant={selectedSeason === season.value ? "default" : "outline"}
                    className="flex-col h-auto py-3"
                    onClick={() => setSelectedSeason(season.value)}
                    data-testid={`button-season-${season.value}`}
                  >
                    <season.icon className="w-5 h-5 mb-1" />
                    <span className="text-xs">{season.label}</span>
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setIsDialogOpen(false)} data-testid="button-cancel">
                Cancel
              </Button>
              <Button
                onClick={handleGenerate}
                disabled={generateMutation.isPending || !wardrobeItems?.length}
                data-testid="button-confirm-generate"
              >
                {generateMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
