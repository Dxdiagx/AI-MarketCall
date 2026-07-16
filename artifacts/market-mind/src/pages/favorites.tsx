/**
 * Favoriler sayfası — localStorage tabanlı, giriş gerektirmez.
 * Ürün ID'leri "marketmind-favorites" anahtarında saklanır.
 */
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useGetProduct } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Heart, Package, Search, Trash2, BarChart3 } from "lucide-react";

export const FAVORITES_KEY = "marketmind-favorites";

export function useFavorites() {
  const [ids, setIds] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? "[]");
    } catch {
      return [];
    }
  });

  const toggle = (id: number) => {
    setIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      return next;
    });
  };

  const isFav = (id: number) => ids.includes(id);

  return { ids, toggle, isFav };
}

function FavoriteCard({
  productId,
  searchQuery,
  onRemove,
}: {
  productId: number;
  searchQuery: string;
  onRemove: () => void;
}) {
  const [, setLocation] = useLocation();
  const { data: product, isLoading } = useGetProduct(productId);

  if (isLoading) {
    return (
      <Card className="bg-card/40 animate-pulse">
        <CardContent className="p-4 h-24" />
      </Card>
    );
  }

  if (!product) return null;

  // Filter by search query once product name is known
  if (
    searchQuery.trim() &&
    !product.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
    !(product.brand ?? "").toLowerCase().includes(searchQuery.toLowerCase())
  ) {
    return null;
  }

  return (
    <Card className="group bg-card/40 hover:border-primary/40 transition-colors flex flex-col">
      <CardContent className="p-4 flex flex-col flex-1 gap-3">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center shrink-0 border border-border/50">
            {product.imageUrl ? (
              <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover rounded-lg" />
            ) : (
              <Package className="h-5 w-5 text-muted-foreground/40" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            {product.brand && (
              <p className="text-[10px] text-primary font-bold uppercase tracking-wider">{product.brand}</p>
            )}
            <h3 className="text-sm font-semibold line-clamp-2 leading-tight">{product.name}</h3>
            {product.category && (
              <p className="text-[10px] text-muted-foreground mt-0.5">{product.category}</p>
            )}
          </div>
        </div>
        <div className="flex gap-2 mt-auto pt-2 border-t border-border/40">
          <Button
            size="sm"
            className="flex-1 text-xs"
            onClick={() => setLocation(`/analyze?productId=${productId}`)}
          >
            <BarChart3 className="h-3 w-3 mr-1" /> Analiz Et
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="px-3 border-muted/60 hover:border-destructive/50 hover:text-destructive hover:bg-destructive/5"
            onClick={onRemove}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function FavoritesPage() {
  const [, setLocation] = useLocation();
  const { ids, toggle } = useFavorites();
  const [search, setSearch] = useState("");

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold text-primary">Favorilerim</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {ids.length === 0 ? "Henüz favori eklenmedi" : `${ids.length} ürün kaydedildi`}
          </p>
        </div>
        {ids.length > 0 && (
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Favorilerde ara..."
              className="pl-9 bg-card/50"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        )}
      </div>

      {ids.length === 0 ? (
        <Card className="bg-muted/5 border-dashed border-2 border-primary/10">
          <CardContent className="py-20 text-center space-y-4">
            <div className="mx-auto w-20 h-20 rounded-full bg-primary/5 flex items-center justify-center">
              <Heart className="h-9 w-9 text-primary/30" />
            </div>
            <div>
              <p className="text-base font-medium text-muted-foreground">Favori listeniz boş</p>
              <p className="text-sm text-muted-foreground/60 mt-1">
                Ürün kartlarındaki kalp ikonuna tıklayarak favorilerinize ekleyin
              </p>
            </div>
            <Button variant="outline" className="border-primary/30" onClick={() => setLocation("/search")}>
              <Search className="h-4 w-4 mr-2" /> Ürün Ara
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ids.map((id) => (
            <FavoriteCard
              key={id}
              productId={id}
              searchQuery={search}
              onRemove={() => toggle(id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
