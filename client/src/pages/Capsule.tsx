import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Briefcase,
  Sparkles,
  Loader2,
  Plus,
  Trash2,
  ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import type { Capsule, WardrobeItem } from "@shared/schema";

const styles = [
  "Minimalist",
  "Classic",
  "Casual",
  "Professional",
  "Bohemian",
  "Sporty",
];

const seasons = ["Spring", "Summer", "Fall", "Winter", "All Seasons"];

export default function CapsulePage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedCapsule, setSelectedCapsule] = useState<Capsule | null>(null);
  const [capsuleName, setCapsuleName] = useState("");
  const [capsuleStyle, setCapsuleStyle] = useState("Minimalist");
  const [capsuleSeason, setCapsuleSeason] = useState("All Seasons");
  const { toast } = useToast();

  // Check for celebrity params in URL
  const urlParams = new URLSearchParams(window.location.search);
  const celebrityId = urlParams.get('celebrityId');
  const celebrityName = urlParams.get('celebrityName');

  const { data: capsules, isLoading: capsulesLoading } = useQuery<Capsule[]>({
    queryKey: ["/api/capsules"],
  });

  const { data: wardrobeItems = [] } = useQuery<WardrobeItem[]>({
    queryKey: ["/api/wardrobe"],
  });

  // Auto-open dialog if coming from celebrity page
  useEffect(() => {
    if (celebrityId && celebrityName) {
      setCapsuleName(`В стиле ${decodeURIComponent(celebrityName)}`);
      setIsDialogOpen(true);
    }
  }, [celebrityId, celebrityName]);

  const generateMutation = useMutation({
    mutationFn: async (data: { name: string; style: string; season: string }) => {
      return await apiRequest("POST", "/api/capsules/generate", {
        ...data,
        celebrityId: celebrityId || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/capsules"] });
      setIsDialogOpen(false);
      setCapsuleName("");
      // Clear URL params
      if (celebrityId) {
        window.history.replaceState({}, '', '/capsule');
      }
      toast({
        title: "Капсула создана",
        description: "Ваш капсульный гардероб сгенерирован!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка",
        description: error.message || "Не удалось создать капсулу",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/capsules/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/capsules"] });
      setSelectedCapsule(null);
      toast({
        title: "Deleted",
        description: "Capsule removed.",
      });
    },
  });

  const getItemById = (id: string) => wardrobeItems?.find((item) => item.id === id);

  const handleGenerate = () => {
    if (!capsuleName.trim()) {
      toast({
        title: "Name Required",
        description: "Please enter a name for your capsule.",
        variant: "destructive",
      });
      return;
    }
    generateMutation.mutate({
      name: capsuleName,
      style: capsuleStyle,
      season: capsuleSeason,
    });
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="font-display uppercase text-sm tracking-widest text-primary">
            Curated Collections
          </p>
          <h1 className="font-serif text-3xl font-bold" data-testid="text-page-title">
            Capsule Wardrobe
          </h1>
        </div>
        <Button onClick={() => setIsDialogOpen(true)} data-testid="button-create">
          <Plus className="w-4 h-4 mr-2" />
          Create Capsule
        </Button>
      </div>

      <p className="text-muted-foreground max-w-2xl">
        A capsule wardrobe is a curated collection of 20-30 essential items that
        work together seamlessly. Let AI analyze your wardrobe and create the
        perfect capsule for you.
      </p>

      {capsulesLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-lg" />
          ))}
        </div>
      ) : capsules && capsules.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {capsules.map((capsule) => (
            <Card
              key={capsule.id}
              className="cursor-pointer transition-shadow hover:shadow-md"
              onClick={() => setSelectedCapsule(capsule)}
              data-testid={`card-capsule-${capsule.id}`}
            >
              <div className="aspect-video bg-muted relative">
                <div className="grid grid-cols-4 h-full p-2 gap-1">
                  {capsule.itemIds.slice(0, 8).map((itemId, idx) => {
                    const item = getItemById(itemId);
                    return item ? (
                      <div key={idx} className="rounded overflow-hidden bg-background">
                        <img
                          src={item.imageUrl}
                          alt={item.name || "Item"}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div key={idx} className="rounded bg-background" />
                    );
                  })}
                </div>
                <Badge className="absolute bottom-2 right-2">
                  {capsule.itemIds.length} items
                </Badge>
              </div>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display font-semibold">{capsule.name}</h3>
                    <div className="flex gap-2 mt-1">
                      {capsule.style && (
                        <span className="text-xs text-muted-foreground">
                          {capsule.style}
                        </span>
                      )}
                      {capsule.season && (
                        <span className="text-xs text-muted-foreground">
                          {capsule.season}
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-dashed" data-testid="card-empty">
          <CardContent className="py-16 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 mx-auto mb-4 flex items-center justify-center">
              <Briefcase className="w-8 h-8 text-primary" />
            </div>
            <h3 className="font-serif text-xl font-semibold mb-2">
              No Capsules Yet
            </h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Create your first capsule wardrobe and let AI select the
              perfect combination of items.
            </p>
            <Button onClick={() => setIsDialogOpen(true)} data-testid="button-create-first">
              <Sparkles className="w-4 h-4 mr-2" />
              Create Your First Capsule
            </Button>
          </CardContent>
        </Card>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">Create Capsule Wardrobe</DialogTitle>
            <DialogDescription>
              AI will analyze your wardrobe and select 20-30 items that work together.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-display uppercase tracking-wider text-muted-foreground mb-2 block">
                Capsule Name
              </label>
              <Input
                value={capsuleName}
                onChange={(e) => setCapsuleName(e.target.value)}
                placeholder="e.g., Work Essentials, Weekend Casual"
                data-testid="input-capsule-name"
              />
            </div>

            <div>
              <label className="text-sm font-display uppercase tracking-wider text-muted-foreground mb-2 block">
                Style
              </label>
              <Select value={capsuleStyle} onValueChange={setCapsuleStyle}>
                <SelectTrigger data-testid="select-style">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {styles.map((style) => (
                    <SelectItem key={style} value={style}>
                      {style}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-display uppercase tracking-wider text-muted-foreground mb-2 block">
                Season
              </label>
              <Select value={capsuleSeason} onValueChange={setCapsuleSeason}>
                <SelectTrigger data-testid="select-season">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {seasons.map((season) => (
                    <SelectItem key={season} value={season}>
                      {season}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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

      <Dialog open={!!selectedCapsule} onOpenChange={() => setSelectedCapsule(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-y-auto">
          {selectedCapsule && (
            <>
              <DialogHeader>
                <DialogTitle className="font-serif text-2xl flex items-center justify-between">
                  {selectedCapsule.name}
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteMutation.mutate(selectedCapsule.id)}
                    data-testid="button-delete-capsule"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </DialogTitle>
                <div className="flex gap-2">
                  {selectedCapsule.style && (
                    <Badge variant="secondary">{selectedCapsule.style}</Badge>
                  )}
                  {selectedCapsule.season && (
                    <Badge variant="outline">{selectedCapsule.season}</Badge>
                  )}
                  <Badge>{selectedCapsule.itemIds.length} items</Badge>
                </div>
              </DialogHeader>

              {selectedCapsule.aiReasoning && (
                <div className="bg-muted/50 rounded-lg p-4 mb-4">
                  <h4 className="font-display font-semibold mb-2">AI Analysis</h4>
                  <p className="text-sm text-muted-foreground">
                    {selectedCapsule.aiReasoning}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-4 gap-3">
                {selectedCapsule.itemIds.map((itemId) => {
                  const item = getItemById(itemId);
                  return item ? (
                    <div key={itemId} className="rounded-lg overflow-hidden">
                      <img
                        src={item.imageUrl}
                        alt={item.name || "Item"}
                        className="aspect-square object-cover"
                      />
                      <div className="p-2 bg-card">
                        <p className="text-xs font-medium truncate">
                          {item.name || item.category}
                        </p>
                      </div>
                    </div>
                  ) : null;
                })}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}