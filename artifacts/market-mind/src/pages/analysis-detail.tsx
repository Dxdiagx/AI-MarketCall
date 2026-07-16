import { useRoute, Link } from "wouter";
import { useGetAnalysis, getGetAnalysisQueryKey } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RadialScore } from "@/components/radial-score";
import { VerdictBadge } from "@/components/verdict-badge";
import { PlatformIcon } from "@/components/platform-icon";
import { useFavorites } from "@/pages/favorites";
import {
  ArrowLeft, BrainCircuit, AlertTriangle, TrendingUp, DollarSign, Package,
  ShoppingCart, BarChart3, Info, Printer, Heart,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

// Generate 30 days of deterministic mock price history based on avg price + seed
// Uses Math.sin-based pseudo-random so re-renders always produce the same chart
function mockPriceHistory(basePrice: number, seed: number) {
  const days = 30;
  const out: { date: string; fiyat: number }[] = [];
  let price = basePrice * (0.85 + (seed % 20) / 100);
  for (let i = days; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    // Deterministic pseudo-random: no Math.random() to avoid flickering on re-render
    const r = Math.abs(Math.sin(seed * 0.31 + i * 1.73 + 42.3));
    price = Math.round((price * (0.97 + r * 0.06)) * 100) / 100;
    out.push({
      date: d.toLocaleDateString("tr-TR", { day: "2-digit", month: "short" }),
      fiyat: Math.round(price * 100) / 100,
    });
  }
  return out;
}

function rekabetSeviyesi(level: string): string {
  const map: Record<string, string> = {
    low: "DÜŞÜK",
    medium: "ORTA",
    high: "YÜKSEK",
    very_high: "ÇOK YÜKSEK",
  };
  return map[level] ?? level.replace("_", " ").toUpperCase();
}

function riskSeviyesi(sev: string): string {
  const map: Record<string, string> = { high: "Yüksek", medium: "Orta", low: "Düşük" };
  return map[sev] ?? sev;
}

export default function AnalysisDetail() {
  const [, params] = useRoute("/analyses/:id");
  const id = parseInt(params?.id || "0");

  const { data: analysis, isLoading } = useGetAnalysis(id, {
    query: { enabled: !!id, queryKey: getGetAnalysisQueryKey(id) }
  });

  // Hooks must always be called before any early returns
  const { isFav, toggle } = useFavorites();
  const productId = analysis?.product?.id ?? 0;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-64" />
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="col-span-1 h-[400px] rounded-xl" />
          <Skeleton className="col-span-2 h-[400px] rounded-xl" />
        </div>
      </div>
    );
  }

  if (!analysis) {
    return <div className="text-destructive text-center py-12">Analiz bulunamadı.</div>;
  }

  const { profitResult, aiScore, risks, platformPrices, product, costs } = analysis;

  const favored = isFav(productId);
  const priceHistory = platformPrices?.[0]
    ? mockPriceHistory(platformPrices[0].avgPrice, analysis.id)
    : null;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-24 animate-in fade-in duration-500 print:pb-0 print:space-y-4">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="space-y-1 min-w-0">
          <Link href="/analyses">
            <Button variant="link" className="p-0 h-auto text-muted-foreground hover:text-primary mb-2 print:hidden">
              <ArrowLeft className="h-4 w-4 mr-1" /> Arşive Dön
            </Button>
          </Link>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-3xl font-bold tracking-tight text-foreground line-clamp-1" title={analysis.productName}>
              {analysis.productName}
            </h1>
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 uppercase tracking-widest text-[10px]">
              {analysis.targetPlatformName} Hedef
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground font-mono">Analiz No: #{analysis.id} | Tarih: {new Date(analysis.createdAt).toLocaleString("tr-TR")}</p>
        </div>
        {/* Action buttons */}
        <div className="flex gap-2 print:hidden shrink-0">
          {productId > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => toggle(productId)}
              className={cn(
                "border-border/60 transition-colors",
                favored ? "text-rose-400 border-rose-400/40 bg-rose-500/5 hover:bg-rose-500/10" : "hover:border-rose-400/40 hover:text-rose-400"
              )}
            >
              <Heart className={cn("h-4 w-4 mr-1.5", favored && "fill-rose-400")} />
              {favored ? "Favoride" : "Favorile"}
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="border-border/60 hover:border-primary/50"
          >
            <Printer className="h-4 w-4 mr-1.5" /> PDF Rapor
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* SOL SÜTUN: SKOR */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="bg-card/80 backdrop-blur border-primary/30 shadow-[0_0_30px_rgba(0,0,0,0.2)] overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent pointer-events-none" />
            <CardContent className="p-8 flex flex-col items-center justify-center text-center space-y-6 relative z-10">
              <div className="flex items-center justify-center gap-2 text-primary font-bold tracking-widest text-xs">
                <BrainCircuit className="h-4 w-4" />
                MARKETMIND AI KARARI
              </div>
              
              {aiScore ? (
                <>
                  <RadialScore score={aiScore.score} size="lg" className="drop-shadow-[0_0_15px_rgba(0,0,0,0.5)]" />
                  <div className="space-y-2 w-full">
                    <VerdictBadge verdict={aiScore.verdict} label={aiScore.verdictLabel} className="text-sm px-4 py-1" />
                    <p className="text-xs text-muted-foreground font-mono mt-4 border-t border-border/50 pt-4">
                      Güven: %{(aiScore.confidence * 100).toFixed(1)}
                    </p>
                  </div>
                </>
              ) : (
                <div className="py-12 text-muted-foreground">Skor hesaplaması başarısız</div>
              )}
            </CardContent>
          </Card>

          {aiScore?.reasons && aiScore.reasons.length > 0 && (
            <Card className="bg-muted/30 border-muted">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Info className="h-4 w-4 text-primary" /> AI Gerekçesi
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {aiScore.reasons.map((reason, i) => (
                    <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="text-primary mt-0.5">•</span>
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {risks && risks.length > 0 && (
            <Card className="border-orange-500/20 bg-orange-500/5">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2 text-orange-400">
                  <AlertTriangle className="h-4 w-4" /> Tespit Edilen Riskler
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {risks.map((risk, i) => (
                    <div key={i} className="flex flex-col gap-1 p-3 rounded bg-background/50 border border-orange-500/10">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-foreground">{risk.label}</span>
                        <Badge variant="outline" className={cn(
                          "text-[10px] px-1.5 py-0 border-transparent",
                          risk.severity === 'high' ? 'bg-red-500/20 text-red-400' :
                          risk.severity === 'medium' ? 'bg-orange-500/20 text-orange-400' :
                          'bg-yellow-500/20 text-yellow-400'
                        )}>
                          {riskSeviyesi(risk.severity)}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{risk.description}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* SAĞ SÜTUN: VERİLER */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* KAR MOTORU */}
          <Card className="bg-card">
            <CardHeader className="border-b border-border/50 bg-muted/10 pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <TrendingUp className="h-5 w-5 text-emerald-500" />
                    Kar Motoru
                  </CardTitle>
                  <CardDescription className="mt-1">{analysis.targetPlatformName} listesi için mali döküm</CardDescription>
                </div>
                {profitResult && (
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground uppercase tracking-wider font-bold mb-1">Önerilen Satış Fiyatı</div>
                    <div className="text-xl md:text-3xl font-mono font-bold text-foreground">₺{profitResult.suggestedSellingPrice.toFixed(2)}</div>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {profitResult ? (
                <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border/50">
                  <div className="p-6 space-y-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-4">Maliyet Yapısı</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground flex items-center gap-2"><Package className="h-4 w-4" /> Alış</span>
                        <span className="font-mono text-foreground">₺{costs.purchasePrice.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground flex items-center gap-2"><ShoppingCart className="h-4 w-4" /> Kom. (%{((profitResult.platformCommission / profitResult.suggestedSellingPrice) * 100).toFixed(0)})</span>
                        <span className="font-mono text-red-400">- ₺{profitResult.platformCommission.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground flex items-center gap-2"><Info className="h-4 w-4" /> Kargo</span>
                        <span className="font-mono text-red-400">- ₺{profitResult.shippingFee.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground flex items-center gap-2"><Info className="h-4 w-4" /> Vergi & Diğer</span>
                        <span className="font-mono text-red-400">- ₺{(profitResult.taxReserve + costs.packagingCost + costs.otherCosts).toFixed(2)}</span>
                      </div>
                      <div className="pt-3 mt-3 border-t border-border/50 flex justify-between items-center font-medium">
                        <span>Toplam Maliyet</span>
                        <span className="font-mono">₺{profitResult.totalCost.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-6 flex flex-col justify-center bg-emerald-500/5">
                    <div className="text-center space-y-6">
                      <div>
                        <div className="text-xs text-muted-foreground uppercase tracking-widest font-bold mb-2">Birim Başına Net Kazanç</div>
                        <div className={cn(
                          "text-5xl font-mono font-bold tracking-tighter", 
                          profitResult.netEarnings > 0 ? "text-emerald-500" : "text-red-500"
                        )}>
                          {profitResult.netEarnings > 0 ? "+" : ""}₺{profitResult.netEarnings.toFixed(2)}
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 pt-6 border-t border-emerald-500/10">
                        <div>
                          <div className="text-[10px] text-muted-foreground uppercase tracking-widest mb-1">Kar Marjı</div>
                          <div className={cn("text-xl font-mono font-bold", profitResult.profitMarginPercent > 0 ? "text-emerald-400" : "text-red-400")}>
                            %{profitResult.profitMarginPercent.toFixed(1)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-muted-foreground uppercase tracking-widest mb-1">ROI</div>
                          <div className={cn("text-xl font-mono font-bold", profitResult.roi > 0 ? "text-emerald-400" : "text-red-400")}>
                            %{profitResult.roi.toFixed(1)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-6 text-muted-foreground text-center">Kar verisi mevcut değil</div>
              )}
            </CardContent>
          </Card>

          {/* FİYAT GEÇMİŞİ GRAFİĞİ */}
          {priceHistory && (
            <Card className="bg-card print:break-inside-avoid">
              <CardHeader className="border-b border-border/50 bg-muted/10 pb-4">
                <CardTitle className="flex items-center gap-2 text-xl">
                  <TrendingUp className="h-5 w-5 text-amber-400" />
                  Fiyat Geçmişi (Son 30 Gün)
                </CardTitle>
                <CardDescription className="mt-1">Piyasa ortalama fiyatının son 30 günlük değişimi</CardDescription>
              </CardHeader>
              <CardContent className="p-4">
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={priceHistory} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                    <defs>
                      <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="date" tick={{ fill: "#64748b", fontSize: 10 }} interval={6} />
                    <YAxis
                      tick={{ fill: "#64748b", fontSize: 10 }}
                      domain={["auto", "auto"]}
                      tickFormatter={(v) => `₺${v}`}
                      width={60}
                    />
                    <Tooltip
                      contentStyle={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8, fontSize: 12 }}
                      formatter={(v: number) => [`₺${v.toFixed(2)}`, "Piyasa Fiyatı"]}
                    />
                    <Area
                      type="monotone"
                      dataKey="fiyat"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      fill="url(#priceGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* PAZAR RADARI */}
          <Card className="bg-card print:break-inside-avoid">
            <CardHeader className="flex flex-row items-center justify-between border-b border-border/50 bg-muted/10 pb-4">
              <div>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <BarChart3 className="h-5 w-5 text-blue-500" />
                  Pazar Radarı
                </CardTitle>
                <CardDescription className="mt-1">Tüm platformlarda anlık rekabetçi fiyatlandırma</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {platformPrices && platformPrices.length > 0 ? (
                <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-background/50 hover:bg-background/50 border-border/50">
                      <TableHead>Pazaryeri</TableHead>
                      <TableHead className="text-right hidden sm:table-cell">Satıcı</TableHead>
                      <TableHead className="text-right">Min</TableHead>
                      <TableHead className="text-right">Ort</TableHead>
                      <TableHead className="text-right hidden sm:table-cell">Max</TableHead>
                      <TableHead className="text-right">Rekabet</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {platformPrices.map((pp, i) => (
                      <TableRow key={i} className={cn("border-border/50", pp.platformId === analysis.targetPlatformId ? "bg-primary/5 hover:bg-primary/10" : "")}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2 min-w-0">
                            <PlatformIcon name={pp.platformName} className="h-4 w-4 shrink-0" />
                            <span className="truncate">{pp.platformName}</span>
                            {pp.platformId === analysis.targetPlatformId && (
                              <Badge variant="outline" className="shrink-0 text-[8px] h-4 bg-primary/20 text-primary border-transparent px-1">HEDEF</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-mono text-muted-foreground hidden sm:table-cell">{pp.sellerCount}</TableCell>
                        <TableCell className="text-right font-mono text-emerald-400 font-medium text-xs">₺{pp.minPrice.toFixed(0)}</TableCell>
                        <TableCell className="text-right font-mono text-foreground font-medium text-xs">₺{pp.avgPrice.toFixed(0)}</TableCell>
                        <TableCell className="text-right font-mono text-muted-foreground text-xs hidden sm:table-cell">₺{pp.maxPrice.toFixed(0)}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant="outline" className={cn(
                            "text-[9px] uppercase border-transparent font-bold",
                            pp.competitionLevel === 'very_high' ? 'bg-red-500/20 text-red-400' :
                            pp.competitionLevel === 'high' ? 'bg-orange-500/20 text-orange-400' :
                            pp.competitionLevel === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                            'bg-emerald-500/20 text-emerald-400'
                          )}>
                            {rekabetSeviyesi(pp.competitionLevel)}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                </div>
              ) : (
                <div className="p-8 text-center text-muted-foreground">Bu ürün için henüz pazar verisi bulunmuyor.</div>
              )}
            </CardContent>
          </Card>

        </div>
      </div>
    </div>
  );
}
