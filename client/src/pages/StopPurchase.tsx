import { useState, useRef } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { 
  Upload, 
  ShoppingBag, 
  Loader2, 
  Check, 
  X,
  Sparkles,
  ArrowRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import type { WardrobeItem } from "@shared/schema";

interface AnalysisResult {
  shouldBuy: boolean;
  similarItems: Array<{
    item: WardrobeItem;
    similarity: number;
  }>;
  reasoning: string;
  stylingTips: string[];
}

export default function StopPurchase() {
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const { data: wardrobeItems } = useQuery<WardrobeItem[]>({
    queryKey: ["/api/wardrobe"],
  });

  const analyzeMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("image", file);
      const response = await fetch("/api/stop-purchase/analyze", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error("Analysis failed");
      return response.json();
    },
    onSuccess: (data) => {
      setAnalysisResult(data);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to analyze image. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      setAnalysisResult(null);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = () => {
    if (selectedImage) {
      analyzeMutation.mutate(selectedImage);
    }
  };

  const handleReset = () => {
    setSelectedImage(null);
    setImagePreview(null);
    setAnalysisResult(null);
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <p className="font-display uppercase text-sm tracking-widest text-primary">
          Smart Shopping
        </p>
        <h1 className="font-serif text-3xl font-bold" data-testid="text-page-title">
          Stop-Purchase Check
        </h1>
        <p className="text-muted-foreground mt-2">
          Before buying, check if you already have something similar in your wardrobe.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="font-display">Upload Item to Check</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <input
              type="file"
              accept="image/*"
              className="hidden"
              ref={fileInputRef}
              onChange={handleImageSelect}
              data-testid="input-image"
            />

            {!imagePreview ? (
              <div
                className="border-2 border-dashed rounded-lg p-12 text-center cursor-pointer hover:border-primary/50 transition-colors"
                onClick={() => fileInputRef.current?.click()}
                data-testid="dropzone"
              >
                <ShoppingBag className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <p className="font-medium mb-1">Upload the item you want to buy</p>
                <p className="text-sm text-muted-foreground">
                  Take a screenshot or upload a photo
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative rounded-lg overflow-hidden bg-muted aspect-square max-w-sm mx-auto">
                  <img
                    src={imagePreview}
                    alt="Item to check"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex gap-2 justify-center">
                  <Button variant="outline" onClick={handleReset} data-testid="button-clear">
                    <X className="w-4 h-4 mr-2" />
                    Clear
                  </Button>
                  <Button
                    onClick={handleAnalyze}
                    disabled={analyzeMutation.isPending}
                    data-testid="button-analyze"
                  >
                    {analyzeMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 mr-2" />
                        Check Wardrobe
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-display">Analysis Result</CardTitle>
          </CardHeader>
          <CardContent>
            {analyzeMutation.isPending ? (
              <div className="py-12 text-center">
                <Loader2 className="w-12 h-12 mx-auto mb-4 animate-spin text-primary" />
                <p className="text-muted-foreground">
                  Searching your wardrobe for similar items...
                </p>
              </div>
            ) : analysisResult ? (
              <div className="space-y-6">
                <div
                  className={`p-4 rounded-lg ${
                    analysisResult.shouldBuy
                      ? "bg-green-500/10 border border-green-500/20"
                      : "bg-orange-500/10 border border-orange-500/20"
                  }`}
                  data-testid="result-verdict"
                >
                  <div className="flex items-center gap-3 mb-2">
                    {analysisResult.shouldBuy ? (
                      <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                        <Check className="w-5 h-5 text-green-600" />
                      </div>
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-orange-500/20 flex items-center justify-center">
                        <X className="w-5 h-5 text-orange-600" />
                      </div>
                    )}
                    <div>
                      <h3 className="font-display font-semibold">
                        {analysisResult.shouldBuy
                          ? "Go Ahead and Buy!"
                          : "Think Twice"}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {analysisResult.shouldBuy
                          ? "This would be a great addition"
                          : "You might already have similar items"}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-display font-semibold mb-2">AI Analysis</h4>
                  <p className="text-sm text-muted-foreground">
                    {analysisResult.reasoning}
                  </p>
                </div>

                {analysisResult.similarItems.length > 0 && (
                  <div>
                    <h4 className="font-display font-semibold mb-3">
                      Similar Items in Your Wardrobe
                    </h4>
                    <div className="grid grid-cols-3 gap-3">
                      {analysisResult.similarItems.map(({ item, similarity }) => (
                        <div
                          key={item.id}
                          className="relative rounded-lg overflow-hidden"
                        >
                          <img
                            src={item.imageUrl}
                            alt={item.name || "Similar item"}
                            className="aspect-square object-cover"
                          />
                          <Badge className="absolute bottom-2 left-2">
                            {Math.round(similarity * 100)}% match
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {analysisResult.stylingTips.length > 0 && (
                  <div>
                    <h4 className="font-display font-semibold mb-2">
                      Styling Tips
                    </h4>
                    <ul className="space-y-2">
                      {analysisResult.stylingTips.map((tip, index) => (
                        <li
                          key={index}
                          className="flex items-start gap-2 text-sm text-muted-foreground"
                        >
                          <ArrowRight className="w-4 h-4 mt-0.5 text-primary shrink-0" />
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-12 text-center">
                <div className="w-16 h-16 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
                  <ShoppingBag className="w-8 h-8 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground">
                  Upload an image to see if you need it
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {wardrobeItems && wardrobeItems.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="py-8 text-center">
            <p className="text-muted-foreground">
              Add items to your wardrobe first to use the Stop-Purchase feature.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
