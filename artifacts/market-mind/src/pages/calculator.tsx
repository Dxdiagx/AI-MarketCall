import { useState } from "react";
import { useListPlatforms } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Calculator,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Percent,
  Package,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface CostForm {
  purchasePrice: number;
  shippingCost: number;
  packagingCost: number;
  otherCosts: number;
  targetPlatformId: string;
}

interface CalcResult {
  totalCost: number;
  breakEvenPrice: number;
  suggestedSellingPrice: number;
  estimatedNetProfit: number;
  profitMarginPercent: number;
  roi: number;
  commissionAmount: number;
  commissionRate: number;
}

function calcProfit(form: CostForm, commissionRate: number): CalcResult {
  const totalCost = form.purchasePrice + form.shippingCost + form.packagingCost + form.otherCosts;
  const commissionFactor = 1 - commissionRate / 100;
  const breakEvenPrice = totalCost / commissionFactor;
  const suggestedSellingPrice = Math.round(breakEvenPrice * 1.25 * 100) / 100;
  const commissionAmount = suggestedSellingPrice * (commissionRate / 100);
  const estimatedNetProfit = suggestedSellingPrice - commissionAmount - totalCost;
  const profitMarginPercent = Math.round((estimatedNetProfit / suggestedSellingPrice) * 1000) / 10;
  const roi = totalCost > 0 ? Math.round((estimatedNetProfit / totalCost) * 1000) / 10 : 0;
  return {
    totalCost: Math.round(totalCost * 100) / 100,
    breakEvenPrice: Math.round(breakEvenPrice * 100) / 100,
    suggestedSellingPrice,
    estimatedNetProfit: Math.round(estimatedNetProfit * 100) / 100,
    profitMarginPercent,
    roi,
    commissionAmount: Math.round(commissionAmount * 100) / 100,
    commissionRate,
  };
}

const STEPS = ["Platform Seçimi", "Maliyetler", "Sonuç"];

export default function CalculatorPage() {
  const { data: platforms = [] } = useListPlatforms();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<CostForm>({
    purchasePrice: 0,
    shippingCost: 25,
    packagingCost: 5,
    otherCosts: 0,
    targetPlatformId: "",
  });

  const selectedPlatform = platforms.find((p) => String(p.id) === form.targetPlatformId);
  const result = selectedPlatform ? calcProfit(form, selectedPlatform.commissionRate ?? 12) : null;

  const canNext =
    (step === 0 && form.targetPlatformId !== "") ||
    (step === 1 && form.purchasePrice > 0);

  const handleReset = () => {
    setStep(0);
    setForm({ purchasePrice: 0, shippingCost: 25, packagingCost: 5, otherCosts: 0, targetPlatformId: "" });
  };

  const verdictColor = result
    ? result.profitMarginPercent >= 20
      ? "text-emerald-400"
      : result.profitMarginPercent >= 10
      ? "text-amber-400"
      : "text-destructive"
    : "text-muted-foreground";

  const VerdictIcon = result
    ? result.profitMarginPercent >= 20
      ? CheckCircle2
      : result.profitMarginPercent >= 10
      ? AlertTriangle
      : XCircle
    : Calculator;

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-500">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight text-primary">Kâr Hesaplayıcı</h1>
        <p className="text-muted-foreground text-sm">
          Platform komisyonunu, kargo ve ambalaj maliyetlerini hesaba katarak net kâr ve tavsiye edilen satış fiyatını bulun.
        </p>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-2">
        {STEPS.map((label, i) => (
          <div key={i} className="flex items-center gap-2 flex-1">
            <div className={cn(
              "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 shrink-0 transition-all",
              i < step ? "bg-primary border-primary text-black" :
              i === step ? "border-primary text-primary" :
              "border-muted text-muted-foreground/40"
            )}>
              {i < step ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
            </div>
            <span className={cn("text-xs font-medium hidden sm:block", i === step ? "text-primary" : "text-muted-foreground/50")}>
              {label}
            </span>
            {i < STEPS.length - 1 && (
              <div className={cn("h-px flex-1 mx-1", i < step ? "bg-primary" : "bg-muted/50")} />
            )}
          </div>
        ))}
      </div>

      {/* Step 0 — Platform */}
      {step === 0 && (
        <Card className="bg-card/80 border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Package className="h-5 w-5 text-primary" /> Platform Seçin</CardTitle>
            <CardDescription>Ürünü hangi pazaryerinde satacaksınız?</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {platforms.map((p) => (
              <button
                key={p.id}
                onClick={() => setForm((f) => ({ ...f, targetPlatformId: String(p.id) }))}
                className={cn(
                  "p-3 rounded-xl border-2 text-sm font-medium transition-all text-left",
                  form.targetPlatformId === String(p.id)
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border/50 hover:border-primary/40 hover:bg-primary/5 text-muted-foreground"
                )}
              >
                <div className="font-bold text-base">{p.name}</div>
                <div className="text-xs mt-0.5 opacity-70">%{p.commissionRate} komisyon</div>
              </button>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Step 1 — Costs */}
      {step === 1 && (
        <Card className="bg-card/80 border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><DollarSign className="h-5 w-5 text-primary" /> Maliyet Bilgileri</CardTitle>
            <CardDescription>
              {selectedPlatform?.name} — %{selectedPlatform?.commissionRate} komisyon
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {[
              { key: "purchasePrice", label: "Satın Alma Fiyatı (TL)", required: true, hint: "Tedarikçiden aldığınız fiyat" },
              { key: "shippingCost", label: "Kargo Maliyeti (TL)", required: false, hint: "Ortalama kargo gideri" },
              { key: "packagingCost", label: "Ambalaj Maliyeti (TL)", required: false, hint: "Kutu, bant, streç vb." },
              { key: "otherCosts", label: "Diğer Maliyetler (TL)", required: false, hint: "Reklam, depo vb." },
            ].map(({ key, label, required, hint }) => (
              <div key={key} className="space-y-1.5">
                <Label>
                  {label} {required && <span className="text-destructive">*</span>}
                </Label>
                <Input
                  type="number"
                  min={0}
                  step={0.01}
                  value={form[key as keyof CostForm] || ""}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: parseFloat(e.target.value) || 0 }))}
                  placeholder="0.00"
                  className="bg-background/60 font-mono"
                />
                <p className="text-xs text-muted-foreground">{hint}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Step 2 — Result */}
      {step === 2 && result && (
        <div className="space-y-4">
          {/* Main verdict */}
          <Card className={cn(
            "border-2 overflow-hidden",
            result.profitMarginPercent >= 20 ? "border-emerald-500/40 bg-emerald-500/5" :
            result.profitMarginPercent >= 10 ? "border-amber-500/40 bg-amber-500/5" :
            "border-destructive/40 bg-destructive/5"
          )}>
            <CardContent className="p-6 text-center space-y-3">
              <VerdictIcon className={cn("h-12 w-12 mx-auto", verdictColor)} />
              <div>
                <p className={cn("text-3xl font-bold", verdictColor)}>
                  %{result.profitMarginPercent.toFixed(1)} Kâr Marjı
                </p>
                <p className={cn("text-sm font-medium mt-1", verdictColor)}>
                  {result.profitMarginPercent >= 20 ? "Kârlı — Satışa Uygun" :
                   result.profitMarginPercent >= 10 ? "Orta Kâr — İncelenebilir" :
                   "Düşük Kâr — Riskli"}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Numbers */}
          <Card className="bg-card/80 border-border/50">
            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: "Toplam Maliyet", value: `${result.totalCost.toFixed(2)} TL`, sub: "" },
                  { label: "Platform Komisyonu", value: `${result.commissionAmount.toFixed(2)} TL`, sub: `%${result.commissionRate}` },
                  { label: "Başabaş Fiyatı", value: `${result.breakEvenPrice.toFixed(2)} TL`, sub: "Bu fiyatın altında zarar" },
                  { label: "Tavsiye Edilen Satış", value: `${result.suggestedSellingPrice.toFixed(2)} TL`, sub: "+%25 marj hedefi", highlight: true },
                  { label: "Net Kâr / Ürün", value: `${result.estimatedNetProfit.toFixed(2)} TL`, sub: "" },
                  { label: "ROI", value: `%${result.roi.toFixed(1)}`, sub: "Yatırım geri dönüşü" },
                ].map(({ label, value, sub, highlight }) => (
                  <div key={label} className={cn("p-3 rounded-lg", highlight ? "bg-primary/10 border border-primary/20" : "bg-muted/20")}>
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className={cn("text-lg font-bold mt-0.5", highlight && "text-primary")}>{value}</p>
                    {sub && <p className="text-[10px] text-muted-foreground mt-0.5">{sub}</p>}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Button variant="outline" onClick={handleReset} className="w-full">
            <RotateCcw className="h-4 w-4 mr-2" /> Yeni Hesaplama
          </Button>
        </div>
      )}

      {/* Navigation */}
      {step < 2 && (
        <div className="flex gap-3">
          {step > 0 && (
            <Button variant="outline" onClick={() => setStep((s) => s - 1)} className="flex-1">
              <ChevronLeft className="h-4 w-4 mr-1" /> Geri
            </Button>
          )}
          <Button
            className="flex-1 font-bold"
            disabled={!canNext}
            onClick={() => {
              if (step === 1) setStep(2);
              else setStep((s) => s + 1);
            }}
          >
            {step === 1 ? "Hesapla" : "Devam"}
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      )}
    </div>
  );
}
