import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { 
  ShoppingCart, 
  Plus, 
  Check, 
  Trash2, 
  Sparkles,
  Loader2,
  ArrowUp,
  ArrowDown
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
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
import type { ShoppingListItem } from "@shared/schema";

const categories = [
  "Tops",
  "Bottoms",
  "Dresses",
  "Outerwear",
  "Shoes",
  "Accessories",
  "Bags",
  "Other",
];

export default function Shopping() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [itemName, setItemName] = useState("");
  const [itemCategory, setItemCategory] = useState("Tops");
  const [itemDescription, setItemDescription] = useState("");
  const { toast } = useToast();

  const { data: items, isLoading } = useQuery<ShoppingListItem[]>({
    queryKey: ["/api/shopping"],
  });

  const addMutation = useMutation({
    mutationFn: async (data: { name: string; category: string; description?: string }) => {
      return await apiRequest("POST", "/api/shopping", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shopping"] });
      setIsDialogOpen(false);
      setItemName("");
      setItemDescription("");
      toast({
        title: "Added",
        description: "Item added to your shopping list.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add item.",
        variant: "destructive",
      });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isPurchased }: { id: string; isPurchased: boolean }) => {
      return await apiRequest("PATCH", `/api/shopping/${id}`, { isPurchased });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shopping"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/shopping/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shopping"] });
    },
  });

  const generateMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/shopping/generate");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shopping"] });
      toast({
        title: "List Generated",
        description: "AI has suggested items to complete your wardrobe!",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to generate suggestions.",
        variant: "destructive",
      });
    },
  });

  const handleAdd = () => {
    if (!itemName.trim()) {
      toast({
        title: "Name Required",
        description: "Please enter an item name.",
        variant: "destructive",
      });
      return;
    }
    addMutation.mutate({
      name: itemName,
      category: itemCategory,
      description: itemDescription || undefined,
    });
  };

  const unpurchasedItems = items?.filter((item) => !item.isPurchased) || [];
  const purchasedItems = items?.filter((item) => item.isPurchased) || [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="font-display uppercase text-sm tracking-widest text-primary">
            Wishlist
          </p>
          <h1 className="font-serif text-3xl font-bold" data-testid="text-page-title">
            Shopping List
          </h1>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => generateMutation.mutate()}
            disabled={generateMutation.isPending}
            data-testid="button-generate"
          >
            {generateMutation.isPending ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 mr-2" />
            )}
            AI Suggestions
          </Button>
          <Button onClick={() => setIsDialogOpen(true)} data-testid="button-add">
            <Plus className="w-4 h-4 mr-2" />
            Add Item
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : items && items.length > 0 ? (
        <div className="space-y-6">
          {unpurchasedItems.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-display font-semibold text-lg flex items-center gap-2">
                <ShoppingCart className="w-5 h-5" />
                To Buy ({unpurchasedItems.length})
              </h2>
              {unpurchasedItems.map((item) => (
                <Card key={item.id} data-testid={`card-item-${item.id}`}>
                  <CardContent className="p-4 flex items-center gap-4">
                    <Checkbox
                      checked={item.isPurchased || false}
                      onCheckedChange={(checked) =>
                        toggleMutation.mutate({
                          id: item.id,
                          isPurchased: checked as boolean,
                        })
                      }
                      data-testid={`checkbox-${item.id}`}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium">{item.name}</p>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-xs">
                          {item.category}
                        </Badge>
                        {item.description && (
                          <span className="text-xs text-muted-foreground truncate">
                            {item.description}
                          </span>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteMutation.mutate(item.id)}
                      data-testid={`button-delete-${item.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {purchasedItems.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-display font-semibold text-lg flex items-center gap-2 text-muted-foreground">
                <Check className="w-5 h-5" />
                Purchased ({purchasedItems.length})
              </h2>
              {purchasedItems.map((item) => (
                <Card
                  key={item.id}
                  className="opacity-60"
                  data-testid={`card-item-${item.id}`}
                >
                  <CardContent className="p-4 flex items-center gap-4">
                    <Checkbox
                      checked={item.isPurchased || false}
                      onCheckedChange={(checked) =>
                        toggleMutation.mutate({
                          id: item.id,
                          isPurchased: checked as boolean,
                        })
                      }
                      data-testid={`checkbox-${item.id}`}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium line-through">{item.name}</p>
                      <Badge variant="secondary" className="text-xs">
                        {item.category}
                      </Badge>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteMutation.mutate(item.id)}
                      data-testid={`button-delete-${item.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : (
        <Card className="border-dashed" data-testid="card-empty">
          <CardContent className="py-16 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 mx-auto mb-4 flex items-center justify-center">
              <ShoppingCart className="w-8 h-8 text-primary" />
            </div>
            <h3 className="font-serif text-xl font-semibold mb-2">
              Your Shopping List is Empty
            </h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Add items you want to buy or let AI suggest pieces to complete your wardrobe.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => setIsDialogOpen(true)} data-testid="button-add-first">
                <Plus className="w-4 h-4 mr-2" />
                Add Item
              </Button>
              <Button
                variant="outline"
                onClick={() => generateMutation.mutate()}
                disabled={generateMutation.isPending}
                data-testid="button-generate-first"
              >
                {generateMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4 mr-2" />
                )}
                Get AI Suggestions
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">Add to Shopping List</DialogTitle>
            <DialogDescription>
              Add an item you want to buy to your wishlist.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-display uppercase tracking-wider text-muted-foreground mb-2 block">
                Item Name
              </label>
              <Input
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g., White sneakers, Leather jacket"
                data-testid="input-item-name"
              />
            </div>

            <div>
              <label className="text-sm font-display uppercase tracking-wider text-muted-foreground mb-2 block">
                Category
              </label>
              <Select value={itemCategory} onValueChange={setItemCategory}>
                <SelectTrigger data-testid="select-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-display uppercase tracking-wider text-muted-foreground mb-2 block">
                Notes (optional)
              </label>
              <Input
                value={itemDescription}
                onChange={(e) => setItemDescription(e.target.value)}
                placeholder="e.g., Size M, Beige color"
                data-testid="input-description"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsDialogOpen(false)} data-testid="button-cancel">
                Cancel
              </Button>
              <Button
                onClick={handleAdd}
                disabled={addMutation.isPending}
                data-testid="button-confirm-add"
              >
                {addMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4 mr-2" />
                )}
                Add Item
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
