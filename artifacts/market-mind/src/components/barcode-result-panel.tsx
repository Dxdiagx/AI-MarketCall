/**
 * BarcodeResultPanel — shows the full live barcode lookup result:
 * product info, platform price comparison, AI score, profit analysis.
 */
import { useLocation } from "wouter";
import type { BarcodeLookupResult } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadialScore } from "@/components/radial-score";
import { VerdictBadge } from "@/components/verdict-badge";
import { PlatformIcon } from "@/components/platform-icon";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  Package,
  BarChart3,
  ExternalLink,
  TrendingDown,
  TrendingUp,
  Minus,
  Info,
  Globe,
  AlertCircle,
  BrainCircuit,
} from "lucide-react";

// ─── Helpers ────────────────────────────────────────────────────────────────

const SOURCE_LABELS: Record<string, { label: string; color: string }> = {
  upcitemdb:       { label: "UPCitemDB",       color: "bg-blue-500/15 text-blue-400 border-blue-500/30" },
  openfoodfacts:   { label: "Open Food Facts", color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
  openbeautyfacts: { label: "Open Beauty Facts", color: "bg-pink-500/15 text-pink-400 border-pink-500/30" },
  "barcode.monster": { label: "Barcode Monster", color: "bg-orange-500/15 text-orange-400 border-orange-500/30" },
};

const COMPETITION_MAP: Record<string, { label: string; color: string }> = {
  low:       { label: "DÜŞÜK",    color: "text-emerald-400" },
  medium:    { label: "ORTA",     color: "text-blue-400" },
  high:      { label: "YÜKSEK",   color: "text-amber-400" },
  very_high: { label: "ÇOK YÜK.", color: "text-red-400" },
};

function fmt(n: number) {
  return n.toLocaleString("tr-TR", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function PriceDelta({ value }: { value: number }) {
  if (value > 2) return <TrendingUp className="h-3 w-3 text-red-400" />;
  if (value < -2) return <TrendingDown className="h-3 w-3 text-emerald-400" />;
  return <Minus className="h-3 w-3 text-muted-foreground" />;
}

// ─── Component ───────────────────────────────────────────────────────────────

interface Props {
  result: BarcodeLookupResult;
  onReset: () => void;
}

export function BarcodeResultPanel({ result, onReset }: Props) {
  const [, setLocation] = useLocation();

  // ── Not found ──
  if (!result.found || !result.product) {
    return (
      <div className="max-w-2xl mx-auto">
        <Button variant="link" className="p-0 h-auto text-muted-foreground mb-6" onClick={onReset}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Geri Dön
        </Button>
        <Card className="border-orange-500/20 bg-orange-500/5">
          <CardContent className="py-16 text-center space-y-4">
            <div className="mx-auto w-20 h-20 rounded-full bg-orange-500/10 flex items-center justify-center">
              <AlertCircle className="h-10 w-10 text-orange-400" />
            </div>
            <div>
              <p className="text-lg font-bold text-foreground">Ürün Bulunamadı</p>
              <p className="text-sm text-muted-foreground mt-1 max-w-xs mx-auto">
                Bu barkod hiçbir veritabanında kayıtlı değil. Ürünü manuel olarak ekleyebilirsiniz.
              </p>
            </div>
            <Button variant="outline" onClick={onReset} className="border-orange-500/30">
              Yeni Barkod Tara
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { product, marketAnalysis } = result;
  const sourceInfo = SOURCE_LABELS[result.source] ?? { label: result.source, color: "bg-muted/20 text-muted-foreground border-muted" };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-400">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div className="space-y-1">
          <Button variant="link" className="p-0 h-auto text-muted-foreground mb-1" onClick={onReset}>
            <ArrowLeft className="h-4 w-4 mr-1" /> Yeni Tarama
          </Button>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge className={cn("text-[10px] px-2 py-0.5 border font-mono uppercase tracking-wider", sourceInfo.color)}>
              <Globe className="h-3 w-3 mr-1" /> {sourceInfo.label}
            </Badge>
            <span className="text-xs text-muted-foreground font-mono">{product.barcode}</span>
          </div>
        </div>
        {result.savedProductId && (
          <Button
            className="font-bold shadow-[0_0_15px_rgba(0,180,216,0.25)]"
            onClick={() => setLocation(`/analyze?productId=${result.savedProductId}`)}
          >
            <BarChart3 className="h-4 w-4 mr-2" />
            Tam Analiz Yap
          </Button>
        )}
      </div>

      {/* ── Product info + AI Score ── */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Product Card */}
        <Card className="lg:col-span-7 bg-card/60 border-primary/20 overflow-hidden">
          <CardContent className="p-5 flex gap-4">
            <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-xl bg-muted flex items-center justify-center shrink-0 border border-border/50 overflow-hidden">
              {product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.normalizedName}
                  className="w-full h-full object-contain p-1"
                  onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                />
              ) : (
                <Package className="h-12 w-12 text-muted-foreground/30" />
              )}
            </div>
            <div className="flex-1 min-w-0 space-y-2">
              {product.brand && (
                <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
                  {product.brand}
                </p>
              )}
              <h2 className="text-lg font-bold text-foreground leading-snug">
                {product.normalizedName}
              </h2>
              {product.model && (
                <p className="text-sm text-muted-foreground">{product.model}</p>
              )}
              {product.category && (
                <Badge variant="outline" className="text-[10px] px-2 border-border/50 text-muted-foreground">
                  {product.category}
                </Badge>
              )}
              {product.description && (
                <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                  {product.description}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* AI Score Card */}
        {marketAnalysis && (
          <Card className="lg:col-span-5 bg-card/80 border-primary/30 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent pointer-events-none" />
            <CardContent className="p-5 flex flex-col items-center justify-center text-center gap-4 relative z-10">
              <div className="flex items-center gap-2 text-primary text-xs font-bold tracking-widest uppercase">
                <BrainCircuit className="h-3.5 w-3.5" /> MarketMind AI Kararı
              </div>
              <RadialScore score={marketAnalysis.aiScore} size="md" />
              <VerdictBadge
                verdict={marketAnalysis.aiVerdict as "very_recommended" | "recommended" | "risky" | "do_not_buy"}
                label={marketAnalysis.aiVerdictLabel}
              />
              {marketAnalysis.aiReasons.length > 0 && (
                <ul className="text-left space-y-1 w-full border-t border-border/40 pt-3">
                  {marketAnalysis.aiReasons.slice(0, 3).map((r, i) => (
                    <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                      <span className="text-primary shrink-0 mt-0.5">•</span>
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* ── Platform Price Table ── */}
      {marketAnalysis && (
        <Card className="bg-card/50 border-primary/20">
          <CardHeader className="pb-3 px-5 pt-5">
            <CardTitle className="text-sm flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              Canlı Platform Fiyatları
              <span className="text-xs font-normal text-muted-foreground ml-1">— 5 pazaryeri</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/40 bg-muted/10">
                    <th className="text-left py-2 px-5 text-xs text-muted-foreground font-medium">Platform</th>
                    <th className="text-right py-2 px-3 text-xs text-muted-foreground font-medium">Min</th>
                    <th className="text-right py-2 px-3 text-xs text-muted-foreground font-medium">Ortalama</th>
                    <th className="text-right py-2 px-3 text-xs text-muted-foreground font-medium">Maks</th>
                    <th className="text-center py-2 px-3 text-xs text-muted-foreground font-medium">Satıcı</th>
                    <th className="text-center py-2 px-3 text-xs text-muted-foreground font-medium">Rekabet</th>
                    <th className="py-2 px-5 text-xs text-muted-foreground font-medium"></th>
                  </tr>
                </thead>
                <tbody>
                  {marketAnalysis.platforms.map((p, i) => {
                    const comp = COMPETITION_MAP[p.competitionLevel] ?? { label: p.competitionLevel, color: "text-muted-foreground" };
                    const diffFromAvg = ((p.avgPrice - marketAnalysis.globalAvg) / marketAnalysis.globalAvg) * 100;
                    return (
                      <tr
                        key={p.slug}
                        className={cn(
                          "border-b border-border/30 hover:bg-primary/5 transition-colors",
                          i === marketAnalysis.platforms.length - 1 && "border-b-0"
                        )}
                      >
                        <td className="py-3 px-5">
                          <div className="flex items-center gap-2">
                            <PlatformIcon name={p.name} className="h-4 w-4" />
                            <span className="font-medium">{p.name}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right text-emerald-400 font-mono text-sm">
                          {fmt(p.minPrice)}₺
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-sm font-semibold">
                          <span className="flex items-center justify-end gap-1">
                            <PriceDelta value={diffFromAvg} />
                            {fmt(p.avgPrice)}₺
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right text-muted-foreground font-mono text-sm">
                          {fmt(p.maxPrice)}₺
                        </td>
                        <td className="py-3 px-3 text-center font-mono text-sm">{p.sellerCount}</td>
                        <td className={cn("py-3 px-3 text-center text-xs font-bold", comp.color)}>
                          {comp.label}
                        </td>
                        <td className="py-3 px-5">
                          <a
                            href={p.searchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-muted-foreground hover:text-primary transition-colors"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-border/40">
              {marketAnalysis.platforms.map((p) => {
                const comp = COMPETITION_MAP[p.competitionLevel] ?? { label: p.competitionLevel, color: "text-muted-foreground" };
                return (
                  <div key={p.slug} className="px-4 py-3 flex items-center gap-3">
                    <PlatformIcon name={p.name} className="h-5 w-5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">{p.name}</span>
                        <span className="text-sm font-bold font-mono">{fmt(p.avgPrice)}₺</span>
                      </div>
                      <div className="flex items-center justify-between mt-0.5">
                        <span className="text-xs text-muted-foreground font-mono">{fmt(p.minPrice)}₺ — {fmt(p.maxPrice)}₺</span>
                        <span className={cn("text-[10px] font-bold", comp.color)}>{comp.label}</span>
                      </div>
                    </div>
                    <a href={p.searchUrl} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary">
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Summary stats ── */}
      {marketAnalysis && (
        <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
          <Card className="bg-card/40">
            <CardContent className="p-4 text-center">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">En Düşük</p>
              <p className="text-xl font-bold text-emerald-400 font-mono mt-1">{fmt(marketAnalysis.globalMin)}₺</p>
              <p className="text-[10px] text-muted-foreground">piyasa fiyatı</p>
            </CardContent>
          </Card>
          <Card className="bg-card/40">
            <CardContent className="p-4 text-center">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">Ortalama</p>
              <p className="text-xl font-bold text-primary font-mono mt-1">{fmt(marketAnalysis.globalAvg)}₺</p>
              <p className="text-[10px] text-muted-foreground">5 platform ortalaması</p>
            </CardContent>
          </Card>
          <Card className="bg-card/40">
            <CardContent className="p-4 text-center">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">Tahmini Alış</p>
              <p className="text-xl font-bold text-foreground font-mono mt-1">{fmt(marketAnalysis.estimatedPurchasePrice)}₺</p>
              <p className="text-[10px] text-muted-foreground">tedarik fiyatı</p>
            </CardContent>
          </Card>
          <Card className={cn(
            "border",
            marketAnalysis.estimatedProfitMarginPercent >= 20
              ? "bg-emerald-500/5 border-emerald-500/20"
              : marketAnalysis.estimatedProfitMarginPercent >= 10
              ? "bg-blue-500/5 border-blue-500/20"
              : "bg-orange-500/5 border-orange-500/20"
          )}>
            <CardContent className="p-4 text-center">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">Kâr Marjı</p>
              <p className={cn(
                "text-xl font-bold font-mono mt-1",
                marketAnalysis.estimatedProfitMarginPercent >= 20 ? "text-emerald-400" :
                marketAnalysis.estimatedProfitMarginPercent >= 10 ? "text-blue-400" : "text-orange-400"
              )}>
                %{marketAnalysis.estimatedProfitMarginPercent.toFixed(1)}
              </p>
              <p className="text-[10px] text-muted-foreground">ROI: %{marketAnalysis.estimatedRoi.toFixed(1)}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ── Profit suggestion ── */}
      {marketAnalysis && (
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-4 flex items-start gap-3">
            <Info className="h-4 w-4 text-primary mt-0.5 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-foreground font-medium">
                Önerilen Satış Fiyatı:{" "}
                <span className="text-primary font-bold font-mono">
                  {fmt(marketAnalysis.suggestedSellingPrice)}₺
                </span>
                <span className="text-muted-foreground font-normal ml-2 text-xs">
                  (Trendyol %12 komisyon, KDV ve kargo dahil hedef %25 marj)
                </span>
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Bu fiyat tahmini, gerçek maliyetlerinizi girmeden önce yönlendirme amaçlıdır.
                Kesin analiz için Tam Analiz Yap butonunu kullanın.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── CTAs ── */}
      <div className="flex flex-col sm:flex-row gap-3">
        {result.savedProductId && (
          <Button
            size="lg"
            className="flex-1 font-bold shadow-[0_0_20px_rgba(0,180,216,0.2)]"
            onClick={() => setLocation(`/analyze?productId=${result.savedProductId}`)}
          >
            <BarChart3 className="h-5 w-5 mr-2" /> Tam Analiz Yap →
          </Button>
        )}
        <Button
          size="lg"
          variant="outline"
          className="flex-1 border-border/50"
          onClick={onReset}
        >
          <ArrowLeft className="h-4 w-4 mr-2" /> Yeni Tarama
        </Button>
      </div>
    </div>
  );
}
