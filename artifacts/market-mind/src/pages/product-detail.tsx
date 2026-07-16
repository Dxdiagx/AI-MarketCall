import { useRoute, Link } from "wouter";
import { useGetProduct, getGetProductQueryKey, useGetProductPlatformPrices, getGetProductPlatformPricesQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PlatformIcon } from "@/components/platform-icon";
import { ArrowLeft, Package, Box, BarChart3, Calculator, Tag, Store } from "lucide-react";
import { cn } from "@/lib/utils";

function rekabetSeviyesi(level: string): string {
  const map: Record<string, string> = {
    low: "DÜŞÜK",
    medium: "ORTA",
    high: "YÜKSEK",
    very_high: "ÇOK YÜKSEK",
  };
  return map[level] ?? level.replace("_", " ").toUpperCase();
}

export default function ProductDetail() {
  const [, params] = useRoute("/products/:id");
  const id = parseInt(params?.id || "0");

  const { data: product, isLoading: loadingProduct } = useGetProduct(id, {
    query: { enabled: !!id, queryKey: getGetProductQueryKey(id) }
  });

  const { data: prices, isLoading: loadingPrices } = useGetProductPlatformPrices(id, {
    query: { enabled: !!id, queryKey: getGetProductPlatformPricesQueryKey(id) }
  });

  if (loadingProduct) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!product) return <div className="text-center py-12 text-destructive">Ürün veritabanında bulunamadı.</div>;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-24 animate-in fade-in duration-500">
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <Link href="/products">
            <Button variant="link" className="p-0 h-auto text-muted-foreground hover:text-primary mb-2">
              <ArrowLeft className="h-4 w-4 mr-1" /> Veritabanı
            </Button>
          </Link>
          <h1 className="text-xl md:text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
            <Package className="h-8 w-8 text-primary" />
            Ürün Detayları
          </h1>
          <p className="text-muted-foreground font-mono text-sm">
            Veritabanı ID: #{product.id}
          </p>
        </div>
        <Link href={`/analyze?productId=${product.id}`}>
          <Button className="font-bold shadow-[0_0_15px_rgba(0,180,216,0.3)]">
            <Calculator className="h-4 w-4 mr-2" /> Yeni Analiz Yap
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-1 bg-card/80 backdrop-blur border-border/50">
          <CardContent className="p-6">
            <div className="aspect-square bg-background rounded-lg border border-border/50 mb-6 flex items-center justify-center p-4">
              {product.imageUrl ? (
                <img src={product.imageUrl} alt={product.name} className="w-full h-full object-contain mix-blend-multiply" />
              ) : (
                <Box className="h-16 w-16 text-muted-foreground/30" />
              )}
            </div>
            
            <div className="space-y-4">
              <div>
                <div className="text-xs text-muted-foreground uppercase tracking-widest font-bold mb-1 flex items-center gap-1"><Tag className="h-3 w-3" /> Marka</div>
                <div className="font-medium text-lg">{product.brand || "Bilinmiyor"}</div>
              </div>
              
              <div>
                <div className="text-xs text-muted-foreground uppercase tracking-widest font-bold mb-1 flex items-center gap-1"><Package className="h-3 w-3" /> Ürün Adı</div>
                <div className="font-medium text-sm leading-tight">{product.name}</div>
              </div>

              {product.barcode && (
                <div>
                  <div className="text-xs text-muted-foreground uppercase tracking-widest font-bold mb-1 flex items-center gap-1"><Box className="h-3 w-3" /> Barkod (EAN/UPC)</div>
                  <div className="font-mono bg-background px-2 py-1 rounded inline-block border border-border/50 text-sm">
                    {product.barcode}
                  </div>
                </div>
              )}

              {product.model && (
                <div>
                  <div className="text-xs text-muted-foreground uppercase tracking-widest font-bold mb-1">Model</div>
                  <div className="font-mono text-sm">{product.model}</div>
                </div>
              )}

              {product.category && (
                <div>
                  <div className="text-xs text-muted-foreground uppercase tracking-widest font-bold mb-1 flex items-center gap-1"><Store className="h-3 w-3" /> Kategori</div>
                  <Badge variant="secondary" className="bg-primary/10 text-primary hover:bg-primary/20">{product.category}</Badge>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2 bg-card">
          <CardHeader className="border-b border-border/50 bg-muted/10">
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-blue-500" /> Canlı Pazar Fiyatlandırması
            </CardTitle>
            <CardDescription>Tüm desteklenen pazaryerlerinde güncel toplu veri</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {loadingPrices ? (
              <div className="p-8 space-y-4">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : !prices || prices.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground">
                <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-20" />
                Bu ürün için aktif fiyat verisi bulunamadı.<br/>
                Bir sonraki senkronizasyonu bekleyin veya yeni bir analiz başlatın.
              </div>
            ) : (
              <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-background/50 hover:bg-background/50 border-border/50">
                    <TableHead>Platform</TableHead>
                    <TableHead className="text-right">Rekabet</TableHead>
                    <TableHead className="text-right">Satıcı</TableHead>
                    <TableHead className="text-right">Min Fiyat</TableHead>
                    <TableHead className="text-right">Ort Fiyat</TableHead>
                    <TableHead className="text-right">Max Fiyat</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {prices.map((pp, i) => (
                    <TableRow key={i} className="border-border/50 hover:bg-primary/5 transition-colors">
                      <TableCell className="font-medium flex items-center gap-2 py-4">
                        <PlatformIcon name={pp.platformName} className="h-5 w-5" />
                        {pp.platformName}
                        {pp.hasCampaign && (
                          <Badge variant="outline" className="ml-1 text-[8px] h-4 bg-orange-500/20 text-orange-400 border-transparent px-1">KAMPANYA</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge variant="outline" className={cn(
                          "text-[10px] uppercase border-transparent font-bold tracking-wider",
                          pp.competitionLevel === 'very_high' ? 'bg-red-500/20 text-red-400' :
                          pp.competitionLevel === 'high' ? 'bg-orange-500/20 text-orange-400' :
                          pp.competitionLevel === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                          'bg-emerald-500/20 text-emerald-400'
                        )}>
                          {rekabetSeviyesi(pp.competitionLevel)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium text-muted-foreground">{pp.sellerCount}</TableCell>
                      <TableCell className="text-right font-mono font-medium text-emerald-400">₺{pp.minPrice.toFixed(2)}</TableCell>
                      <TableCell className="text-right font-mono font-bold text-foreground">₺{pp.avgPrice.toFixed(2)}</TableCell>
                      <TableCell className="text-right font-mono text-muted-foreground">₺{pp.maxPrice.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
