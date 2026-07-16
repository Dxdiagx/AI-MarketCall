/**
 * BarcodeResultPanel — shows the full live barcode lookup result:
 * product info, platform price comparison, AI score, profit analysis.
 * Handles Turkish barcode (869 prefix) manual entry fallback.
 */
import { useState } from "react";
import { useLocation } from "wouter";
import { useLookupBarcode, type BarcodeLookupResult } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  AlertTriangle,
  BrainCircuit,
  Pencil,
  Loader2,
  Flag,
  CheckCircle2,
  Calculator,
} from "lucide-react";

// ─── Helpers ────────────────────────────────────────────────────────────────

const SOURCE_LABELS: Record<string, { label: string; color: string }> = {
  upcitemdb:         { label: "UPCitemDB",       color: "bg-blue-500/15 text-blue-400 border-blue-500/30" },
  openfoodfacts:     { label: "Open Food Facts", color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
  openbeautyfacts:   { label: "Open Beauty Facts", color: "bg-pink-500/15 text-pink-400 border-pink-500/30" },
  "barcode.monster": { label: "Barcode Monster", color: "bg-orange-500/15 text-orange-400 border-orange-500/30" },
  manual:            { label: "Manuel Giriş",   color: "bg-purple-500/15 text-purple-400 border-purple-500/30" },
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

// ─── Turkish barcode manual entry sub-panel ──────────────────────────────────

function TurkishBarcodePanel({
  barcode,
  onResult,
  onReset,
}: {
  barcode: string;
  onResult: (r: BarcodeLookupResult) => void;
  onReset: () => void;
}) {
  const [name, setName] = useState("");
  const lookupMut = useLookupBarcode();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    lookupMut.mutate(
      { data: { barcode, productName: name.trim() } },
      { onSuccess: onResult }
    );
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-300">
      <Button variant="link" className="p-0 h-auto text-muted-foreground" onClick={onReset}>
        <ArrowLeft className="h-4 w-4 mr-1" /> Yeni Tarama
      </Button>

      <Card className="border-amber-500/30 bg-amber-500/5">
        <CardContent className="py-8 px-6 space-y-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/15 flex items-center justify-center shrink-0">
              <Flag className="h-6 w-6 text-amber-400" />
            </div>
            <div>
              <h3 className="font-bold text-foreground text-base">Türk Ürünü Tespit Edildi</h3>
              <p className="text-sm text-muted-foreground mt-1">
                <span className="font-mono text-amber-400">{barcode}</span> barkodu{" "}
                <span className="font-semibold text-foreground">GS1 Türkiye (869)</span> ön ekiyle başlıyor.
                Uluslararası barkod veritabanları Türk ürünlerini kapsamıyor.
              </p>
            </div>
          </div>

          <div className="border-t border-amber-500/20 pt-5">
            <p className="text-sm text-muted-foreground mb-4">
              Ürün adını girin — sistem Türkiye'deki 5 pazaryeri için fiyat ve kâr analizi yapacak:
            </p>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="space-y-1.5">
                <Label className="font-semibold">Ürün Adı</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="örn. Ülker Biskrem Çikolatalı Bisküvi 100g"
                  className="bg-background/60 border-amber-500/30 focus-visible:ring-amber-500/40"
                  autoFocus
                />
              </div>
              <Button
                type="submit"
                className="w-full font-bold bg-amber-600 hover:bg-amber-500 text-white"
                disabled={!name.trim() || lookupMut.isPending}
              >
                {lookupMut.isPending ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Analiz Ediliyor...</>
                ) : (
                  <><BarChart3 className="h-4 w-4 mr-2" /> Pazar Analizini Başlat</>
                )}
              </Button>
            </form>
          </div>

          <div className="flex items-start gap-2 text-xs text-muted-foreground bg-muted/20 rounded-lg px-3 py-2.5 border border-border/40">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-primary" />
            <span>
              İpucu: Ürün adını mümkün olduğunca tam yazın (marka + model + özellik).
              Kategori tespiti daha doğru olur ve pazar analizi daha isabetli çalışır.
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Not found panel ─────────────────────────────────────────────────────────

function NotFoundPanel({ onReset }: { onReset: () => void }) {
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

// ─── Summary Stats ────────────────────────────────────────────────────────────

function SummaryStats({
  marketAnalysis,
}: {
  marketAnalysis: NonNullable<BarcodeLookupResult["marketAnalysis"]>;
}) {
  const cheapestPlatform = marketAnalysis.platforms.reduce(
    (a, b) => (a.minPrice < b.minPrice ? a : b)
  );
  const margin = marketAnalysis.estimatedProfitMarginPercent;

  return (
    <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
      <Card className="bg-card/40">
        <CardContent className="p-4 text-center">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">En Düşük</p>
          <p className="text-xl font-bold text-emerald-400 font-mono mt-1">{fmt(marketAnalysis.globalMin)}₺</p>
          <p className="text-[10px] text-emerald-400/60 mt-0.5">{cheapestPlatform.name}</p>
        </CardContent>
      </Card>
      <Card className="bg-card/40">
        <CardContent className="p-4 text-center">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">Ortalama</p>
          <p className="text-xl font-bold text-primary font-mono mt-1">{fmt(marketAnalysis.globalAvg)}₺</p>
          <p className="text-[10px] text-muted-foreground mt-0.5">{marketAnalysis.platforms.length} platform</p>
        </CardContent>
      </Card>
      <Card className="bg-card/40">
        <CardContent className="p-4 text-center">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">Tahmini Alış</p>
          <p className="text-xl font-bold text-foreground font-mono mt-1">{fmt(marketAnalysis.estimatedPurchasePrice)}₺</p>
        </CardContent>
      </Card>
      <Card className={cn(
        "border",
        margin >= 20 ? "bg-emerald-500/5 border-emerald-500/20" :
        margin >= 10 ? "bg-blue-500/5 border-blue-500/20" :
        "bg-orange-500/5 border-orange-500/20"
      )}>
        <CardContent className="p-4 text-center">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">Kâr Marjı</p>
          <p className={cn(
            "text-xl font-bold font-mono mt-1",
            margin >= 20 ? "text-emerald-400" : margin >= 10 ? "text-blue-400" : "text-orange-400"
          )}>
            %{margin.toFixed(1)}
          </p>
          <p className="text-[10px] text-muted-foreground">ROI: %{marketAnalysis.estimatedRoi.toFixed(1)}</p>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Interactive Price Simulator ─────────────────────────────────────────────

function PriceSimulator({
  marketAnalysis,
}: {
  marketAnalysis: NonNullable<BarcodeLookupResult["marketAnalysis"]>;
}) {
  const COMMISSION = 12; // Trendyol default %
  const TAX = 0.18;      // KDV
  const SHIPPING = 30;   // TRY

  const [sellingPrice, setSellingPrice] = useState(marketAnalysis.suggestedSellingPrice);

  // Real-time profit calculation
  const commission = sellingPrice * (COMMISSION / 100);
  const tax = sellingPrice * TAX;
  const netEarnings = sellingPrice - marketAnalysis.estimatedPurchasePrice - SHIPPING - commission - tax;
  const margin = sellingPrice > 0 ? (netEarnings / sellingPrice) * 100 : 0;
  const roi = marketAnalysis.estimatedPurchasePrice > 0
    ? (netEarnings / marketAnalysis.estimatedPurchasePrice) * 100
    : 0;

  // Minimum selling price for 20% net margin
  const totalCost = marketAnalysis.estimatedPurchasePrice + SHIPPING;
  const minFor20PctDivisor = 1 - COMMISSION / 100 - TAX - 0.20;
  const minFor20Pct = minFor20PctDivisor > 0.05
    ? Math.ceil((totalCost / minFor20PctDivisor) / 5) * 5
    : Math.ceil(totalCost * 3 / 5) * 5;

  const rangeMin = Math.max(5, Math.floor(marketAnalysis.globalMin * 0.7 / 5) * 5);
  const rangeMax = Math.ceil(marketAnalysis.globalMax * 1.6 / 5) * 5;

  const marginColor =
    margin >= 20 ? "text-emerald-400" : margin >= 10 ? "text-amber-400" : "text-red-400";
  const cardBg =
    margin >= 20
      ? "bg-emerald-500/5 border-emerald-500/20"
      : margin >= 10
      ? "bg-amber-500/5 border-amber-500/20"
      : "bg-red-500/5 border-red-500/20";
  const isPriceAboveMarket = sellingPrice > marketAnalysis.globalMax * 1.1;

  const quickPrices = [
    { label: "En düşük", value: Math.ceil(marketAnalysis.globalMin / 5) * 5 },
    { label: "Ortalama", value: Math.ceil(marketAnalysis.globalAvg / 5) * 5 },
    { label: "%20 min", value: minFor20Pct },
  ];

  return (
    <Card className={cn("border", cardBg)}>
      <CardContent className="p-4 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold">Satış Fiyatı Simülasyonu</span>
          </div>
          <span className="text-xs text-muted-foreground font-mono">
            Piyasa: {fmt(marketAnalysis.globalMin)}₺ – {fmt(marketAnalysis.globalMax)}₺
          </span>
        </div>

        {/* Slider + input */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={rangeMin}
              max={rangeMax}
              step={5}
              value={Math.min(Math.max(sellingPrice, rangeMin), rangeMax)}
              onChange={(e) => setSellingPrice(Number(e.target.value))}
              className="flex-1 h-1.5 rounded-full accent-primary cursor-pointer"
            />
            <div className="flex items-center gap-1 shrink-0">
              <Input
                type="number"
                min={1}
                step={5}
                value={sellingPrice}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (v > 0) setSellingPrice(v);
                }}
                className="w-24 text-right font-mono font-bold bg-background/60 h-9"
              />
              <span className="text-sm font-bold text-muted-foreground">₺</span>
            </div>
          </div>

          {/* Quick-set buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] text-muted-foreground shrink-0 uppercase tracking-wider">Hızlı:</span>
            {quickPrices.map(({ label, value }) => (
              <button
                key={label}
                onClick={() => setSellingPrice(value)}
                className={cn(
                  "text-[10px] px-2 py-1 rounded border transition-colors font-mono",
                  sellingPrice === value
                    ? "border-primary/60 bg-primary/10 text-primary"
                    : "border-border/50 hover:border-primary/30 text-muted-foreground hover:text-foreground"
                )}
              >
                {label}: {fmt(value)}₺
              </button>
            ))}
          </div>
        </div>

        {/* Results */}
        <div className="grid grid-cols-3 gap-3 pt-3 border-t border-border/40">
          <div className="text-center">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Kâr Marjı</p>
            <p className={cn("text-xl font-bold font-mono", marginColor)}>%{margin.toFixed(1)}</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Net Kazanç</p>
            <p className={cn("text-xl font-bold font-mono", netEarnings > 0 ? "text-emerald-400" : "text-red-400")}>
              {netEarnings > 0 ? "+" : ""}{fmt(netEarnings)}₺
            </p>
          </div>
          <div className="text-center">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">ROI</p>
            <p className={cn("text-xl font-bold font-mono", roi > 0 ? "text-blue-400" : "text-red-400")}>
              %{roi.toFixed(1)}
            </p>
          </div>
        </div>

        {/* Contextual warnings */}
        {isPriceAboveMarket && (
          <div className="flex items-center gap-2 text-xs text-orange-400 bg-orange-500/5 rounded-lg px-3 py-2 border border-orange-500/20">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            Rakip fiyatlarının çok üzerinde — satış zorlaşabilir.
          </div>
        )}
        {netEarnings <= 0 && (
          <div className="flex items-center gap-2 text-xs text-red-400 bg-red-500/5 rounded-lg px-3 py-2 border border-red-500/20">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            Bu fiyata satış zarar ettiriyor. Fiyatı artırın ya da tedarik maliyetini düşürün.
          </div>
        )}
        {netEarnings > 0 && margin < 20 && sellingPrice < minFor20Pct && (
          <div className="flex items-start gap-2 text-xs text-muted-foreground bg-muted/20 rounded-lg px-3 py-2 border border-border/40">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-400" />
            <span>
              %20 net kâr için en az{" "}
              <button
                onClick={() => setSellingPrice(minFor20Pct)}
                className="text-primary font-bold underline underline-offset-2 hover:no-underline"
              >
                {fmt(minFor20Pct)}₺
              </button>{" "}
              gerekli.
            </span>
          </div>
        )}

        <p className="text-[10px] text-muted-foreground text-center">
          Varsayılan %{COMMISSION} komisyon + KDV %{TAX * 100} + {SHIPPING}₺ kargo dahil
        </p>
      </CardContent>
    </Card>
  );
}

// ─── Full result panel ────────────────────────────────────────────────────────

function FullResultPanel({
  result,
  onReset,
}: {
  result: BarcodeLookupResult;
  onReset: () => void;
}) {
  const [, setLocation] = useLocation();
  const { product, marketAnalysis } = result;
  const sourceInfo = SOURCE_LABELS[result.source] ?? {
    label: result.source,
    color: "bg-muted/20 text-muted-foreground border-muted",
  };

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
              {result.source === "manual" ? (
                <><Pencil className="h-3 w-3 mr-1" />{sourceInfo.label}</>
              ) : (
                <><Globe className="h-3 w-3 mr-1" />{sourceInfo.label}</>
              )}
            </Badge>
            <span className="text-xs text-muted-foreground font-mono">{product?.barcode}</span>
            {result.source === "manual" && (
              <Badge variant="outline" className="text-[10px] border-purple-500/30 text-purple-400">
                <CheckCircle2 className="h-3 w-3 mr-1" /> Pazar analizi hazır
              </Badge>
            )}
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

      {/* Product info + AI Score */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7 bg-card/60 border-primary/20 overflow-hidden">
          <CardContent className="p-5 flex gap-4">
            <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-xl bg-muted flex items-center justify-center shrink-0 border border-border/50 overflow-hidden">
              {product?.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.normalizedName}
                  className="w-full h-full object-contain p-1"
                  onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                />
              ) : (
                <Package className="h-12 w-12 text-muted-foreground/30" />
              )}
            </div>
            <div className="flex-1 min-w-0 space-y-2">
              {product?.brand && (
                <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
                  {product.brand}
                </p>
              )}
              <h2 className="text-lg font-bold text-foreground leading-snug">
                {product?.normalizedName}
              </h2>
              {product?.model && (
                <p className="text-sm text-muted-foreground">{product.model}</p>
              )}
              {product?.category && (
                <Badge variant="outline" className="text-[10px] px-2 border-border/50 text-muted-foreground">
                  {product.category}
                </Badge>
              )}
              {product?.description && (
                <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                  {product.description}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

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

      {/* Platform Price Table */}
      {marketAnalysis && (
        <Card className="bg-card/50 border-primary/20">
          <CardHeader className="pb-3 px-5 pt-5">
            <CardTitle className="text-sm flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              Platform Fiyat Karşılaştırması
            </CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {/* Desktop */}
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
                    <th className="py-2 px-5" />
                  </tr>
                </thead>
                <tbody>
                  {marketAnalysis.platforms.map((p, i) => {
                    const comp = COMPETITION_MAP[p.competitionLevel] ?? { label: p.competitionLevel, color: "text-muted-foreground" };
                    const diffPct = ((p.avgPrice - marketAnalysis.globalAvg) / marketAnalysis.globalAvg) * 100;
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
                        <td className="py-3 px-3 text-right text-emerald-400 font-mono text-sm">{fmt(p.minPrice)}₺</td>
                        <td className="py-3 px-3 text-right font-mono text-sm font-semibold">
                          <span className="flex items-center justify-end gap-1">
                            <PriceDelta value={diffPct} />
                            {fmt(p.avgPrice)}₺
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right text-muted-foreground font-mono text-sm">{fmt(p.maxPrice)}₺</td>
                        <td className="py-3 px-3 text-center font-mono text-sm">{p.sellerCount}</td>
                        <td className={cn("py-3 px-3 text-center text-xs font-bold", comp.color)}>{comp.label}</td>
                        <td className="py-3 px-5">
                          <a href={p.searchUrl} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile */}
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

      {/* Estimated data disclaimer */}
      {marketAnalysis && (
        <div className="flex items-start gap-2 rounded-lg bg-amber-500/8 border border-amber-500/20 px-3 py-2.5 text-xs text-amber-400/90">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>
            Bu fiyatlar <span className="font-semibold">AI tarafından tahmin edilmektedir</span> — gerçek zamanlı pazar verisi değildir.
            Doğru fiyat için her platformun linkine tıklayın.
          </span>
        </div>
      )}

      {/* Summary stats */}
      {marketAnalysis && (
        <SummaryStats marketAnalysis={marketAnalysis} />
      )}

      {/* Interactive Price Simulator */}
      {marketAnalysis && <PriceSimulator marketAnalysis={marketAnalysis} />}

      {/* CTAs */}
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
        <Button size="lg" variant="outline" className="flex-1 border-border/50" onClick={onReset}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Yeni Tarama
        </Button>
      </div>
    </div>
  );
}

// ─── Main exported component ─────────────────────────────────────────────────

interface Props {
  result: BarcodeLookupResult;
  /** The raw barcode string that was scanned — needed for Turkish manual entry */
  barcode: string;
  onReset: () => void;
  /** Called when user completes Turkish manual entry → replace result */
  onResultUpdate: (r: BarcodeLookupResult) => void;
}

export function BarcodeResultPanel({ result, barcode, onReset, onResultUpdate }: Props) {
  // Turkish barcode, no data found → show manual entry form
  if (result.hint === "turkish_product" && !result.found) {
    return (
      <TurkishBarcodePanel
        barcode={barcode}
        onResult={onResultUpdate}
        onReset={onReset}
      />
    );
  }

  // Generic not found
  if (!result.found || !result.product) {
    return <NotFoundPanel onReset={onReset} />;
  }

  return <FullResultPanel result={result} onReset={onReset} />;
}
