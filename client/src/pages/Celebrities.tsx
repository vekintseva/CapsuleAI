import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { 
  Star, 
  Search,
  Plus,
  Loader2,
  Sparkles,
  ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Celebrity } from "@shared/schema";

const defaultCelebrities = [
  {
    name: "Victoria Beckham",
    imageUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400",
    styleKeywords: ["Minimalist", "Elegant", "Tailored"],
  },
  {
    name: "Harry Styles",
    imageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400",
    styleKeywords: ["Bold", "Eclectic", "Vintage"],
  },
  {
    name: "Zendaya",
    imageUrl: "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=400",
    styleKeywords: ["Glamorous", "Trendsetting", "Versatile"],
  },
];

export default function Celebrities() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCelebrity, setSelectedCelebrity] = useState<Celebrity | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [celebrityName, setCelebrityName] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: celebrities, isLoading } = useQuery<Celebrity[]>({
    queryKey: ["/api/celebrities"],
  });

  const analyzeMutation = useMutation({
    mutationFn: async (name: string) => {
      return await apiRequest("POST", "/api/celebrities/analyze", { name });
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/celebrities"] });
      setIsAddDialogOpen(false);
      setCelebrityName("");
      toast({
        title: "Celebrity Added",
        description: `${data.name}'s style has been analyzed!`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to analyze celebrity style.",
        variant: "destructive",
      });
    },
  });

  const filteredCelebrities = celebrities?.filter((celeb) =>
    celeb.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddCelebrity = () => {
    if (!celebrityName.trim()) {
      toast({
        title: "Name Required",
        description: "Please enter a celebrity name.",
        variant: "destructive",
      });
      return;
    }
    analyzeMutation.mutate(celebrityName);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="font-display uppercase text-sm tracking-widest text-primary">
            Style Inspiration
          </p>
          <h1 className="font-serif text-3xl font-bold" data-testid="text-page-title">
            Celebrity Style
          </h1>
        </div>
        <Button onClick={() => setIsAddDialogOpen(true)} data-testid="button-add">
          <Plus className="w-4 h-4 mr-2" />
          Add Celebrity
        </Button>
      </div>

      <p className="text-muted-foreground max-w-2xl">
        Get inspired by your favorite celebrities and influencers. Discover their 
        signature style, key pieces, and color palettes.
      </p>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search celebrities..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9"
          data-testid="input-search"
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-80 rounded-lg" />
          ))}
        </div>
      ) : filteredCelebrities && filteredCelebrities.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCelebrities.map((celebrity) => (
            <Card
              key={celebrity.id}
              className="overflow-hidden cursor-pointer transition-shadow hover:shadow-md"
              onClick={() => setSelectedCelebrity(celebrity)}
              data-testid={`card-celebrity-${celebrity.id}`}
            >
              <div className="aspect-[3/4] relative">
                {celebrity.imageUrl ? (
                  <img
                    src={celebrity.imageUrl}
                    alt={celebrity.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-muted flex items-center justify-center">
                    <Star className="w-12 h-12 text-muted-foreground" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4">
                  <h3 className="font-serif text-xl font-semibold text-white mb-2">
                    {celebrity.name}
                  </h3>
                  <div className="flex flex-wrap gap-1">
                    {celebrity.styleKeywords?.slice(0, 3).map((keyword, idx) => (
                      <Badge key={idx} variant="secondary" className="text-xs">
                        {keyword}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-dashed" data-testid="card-empty">
          <CardContent className="py-16 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 mx-auto mb-4 flex items-center justify-center">
              <Star className="w-8 h-8 text-primary" />
            </div>
            <h3 className="font-serif text-xl font-semibold mb-2">
              No Celebrity References Yet
            </h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Add your favorite celebrities and let AI analyze their style.
            </p>
            <Button onClick={() => setIsAddDialogOpen(true)} data-testid="button-add-first">
              <Plus className="w-4 h-4 mr-2" />
              Add Your First Celebrity
            </Button>
          </CardContent>
        </Card>
      )}

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">Add Celebrity</DialogTitle>
            <DialogDescription>
              Enter a celebrity or influencer name and AI will analyze their style.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-display uppercase tracking-wider text-muted-foreground mb-2 block">
                Celebrity Name
              </label>
              <Input
                value={celebrityName}
                onChange={(e) => setCelebrityName(e.target.value)}
                placeholder="e.g., Rihanna, Timothée Chalamet"
                data-testid="input-celebrity-name"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)} data-testid="button-cancel">
                Cancel
              </Button>
              <Button
                onClick={handleAddCelebrity}
                disabled={analyzeMutation.isPending}
                data-testid="button-confirm-add"
              >
                {analyzeMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Analyze Style
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!selectedCelebrity} onOpenChange={() => setSelectedCelebrity(null)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] flex flex-col">
          {selectedCelebrity && (
            <>
              <DialogHeader className="flex-shrink-0">
                <DialogTitle className="font-serif text-2xl">
                  {selectedCelebrity.name}
                </DialogTitle>
              </DialogHeader>

              <div className="overflow-y-auto flex-1 -mx-6 px-6">
                {selectedCelebrity.imageUrl && (
                  <div className="rounded-lg overflow-hidden mb-4">
                    <img
                      src={selectedCelebrity.imageUrl}
                      alt={selectedCelebrity.name}
                      className="w-full aspect-video object-cover"
                    />
                  </div>
                )}

                <div className="space-y-4">
                  {selectedCelebrity.styleKeywords && selectedCelebrity.styleKeywords.length > 0 && (
                    <div>
                      <h4 className="font-display font-semibold mb-2">Ключевые слова стиля</h4>
                      <div className="flex flex-wrap gap-2">
                        {selectedCelebrity.styleKeywords.map((keyword, idx) => (
                          <Badge key={idx} variant="secondary">
                            {keyword}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedCelebrity.signaturePieces && selectedCelebrity.signaturePieces.length > 0 && (
                    <div>
                      <h4 className="font-display font-semibold mb-2">Фирменные вещи</h4>
                      <ul className="space-y-1">
                        {selectedCelebrity.signaturePieces.map((piece, idx) => (
                          <li key={idx} className="text-sm text-muted-foreground flex items-center gap-2">
                            <ChevronRight className="w-4 h-4 text-primary" />
                            {piece}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {selectedCelebrity.colorPalette && selectedCelebrity.colorPalette.length > 0 && (
                    <div>
                      <h4 className="font-display font-semibold mb-2">Цветовая палитра</h4>
                      <div className="flex gap-2">
                        {selectedCelebrity.colorPalette.map((color, idx) => (
                          <div
                            key={idx}
                            className="w-8 h-8 rounded-full border"
                            style={{ backgroundColor: color }}
                            title={color}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedCelebrity.description && (
                    <div>
                      <h4 className="font-display font-semibold mb-2">Анализ стиля</h4>
                      <p className="text-sm text-muted-foreground">
                        {selectedCelebrity.description}
                      </p>
                    </div>
                  )}

                  <div className="pt-4 border-t">
                    <Button 
                      className="w-full" 
                      onClick={() => {
                        window.location.href = `/capsule?celebrityId=${selectedCelebrity.id}&celebrityName=${encodeURIComponent(selectedCelebrity.name)}`;
                      }}
                    >
                      <Sparkles className="w-4 h-4 mr-2" />
                      Создать капсулу в стиле {selectedCelebrity.name}
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
