import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Search,
  BarChart3,
  ListOrdered,
  Calculator,
  ArrowRight,
  ChevronRight,
  Sparkles,
  TrendingUp,
} from "lucide-react";

const STORAGE_KEY = "marketmind-onboarded-v1";

const STEPS = [
  {
    icon: Sparkles,
    color: "text-primary",
    bg: "bg-primary/10",
    title: "MarketMind AI'ya Hoş Geldiniz",
    subtitle: "Türkiye'nin en gelişmiş e-ticaret analiz platformu",
    description:
      "Ürün satın almadan önce kârlılığını hesaplayın, rakipleri analiz edin ve doğru platform kararını verin.",
  },
  {
    icon: Search,
    color: "text-blue-400",
    bg: "bg-blue-500/10",
    title: "Ürün Arayın veya Ekleyin",
    subtitle: "Barkod, isim veya görsel ile",
    description:
      "Ürün adını yazın, barkod tarayın ya da fotoğraf çekin. Sistem otomatik olarak ürünü tanır ve veritabanınıza ekler.",
  },
  {
    icon: Calculator,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    title: "Kâr Analizi Yapın",
    subtitle: "Maliyet → Platform → Sonuç",
    description:
      "Satın alma fiyatını, kargo ve ambalaj maliyetlerini girin. AI, platform komisyonlarını hesaplayıp size net kâr ve tavsiye sunar.",
  },
  {
    icon: TrendingUp,
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    title: "Trendleri Takip Edin",
    subtitle: "Pazar verisi + Toplu analiz",
    description:
      "Kategori trendlerini takip edin, birden fazla ürünü CSV ile toplu analiz edin ve favorilerinizi kaydedin.",
  },
];

export function OnboardingModal() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [, setLocation] = useLocation();

  useEffect(() => {
    const done = localStorage.getItem(STORAGE_KEY);
    if (!done) {
      // Small delay so the app loads first
      const t = setTimeout(() => setOpen(true), 800);
      return () => clearTimeout(t);
    }
  }, []);

  const finish = (goTo?: string) => {
    localStorage.setItem(STORAGE_KEY, "1");
    setOpen(false);
    if (goTo) setLocation(goTo);
  };

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) finish(); }}>
      <DialogContent
        className="sm:max-w-md bg-card border-primary/20 p-0 overflow-hidden gap-0 [&>button.absolute]:hidden"
      >
        {/* Progress bar */}
        <div className="flex h-1 w-full bg-muted/30">
          {STEPS.map((_, i) => (
            <div
              key={i}
              className={cn(
                "h-full transition-all duration-500",
                i <= step ? "bg-primary" : "bg-transparent"
              )}
              style={{ width: `${100 / STEPS.length}%` }}
            />
          ))}
        </div>

        {/* Content */}
        <div className="p-8 space-y-6 text-center">
          <div
            className={cn(
              "mx-auto w-20 h-20 rounded-2xl flex items-center justify-center",
              current.bg
            )}
          >
            <current.icon className={cn("h-10 w-10", current.color)} />
          </div>

          <div className="space-y-2">
            <p className={cn("text-xs font-bold uppercase tracking-widest", current.color)}>
              {current.subtitle}
            </p>
            <h2 className="text-2xl font-bold text-foreground">{current.title}</h2>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-sm mx-auto">
              {current.description}
            </p>
          </div>

          {/* Step dots */}
          <div className="flex justify-center gap-1.5">
            {STEPS.map((_, i) => (
              <button
                key={i}
                onClick={() => setStep(i)}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300",
                  i === step ? "w-6 bg-primary" : "w-1.5 bg-muted-foreground/30"
                )}
              />
            ))}
          </div>

          {/* Actions */}
          <div className="space-y-2">
            {isLast ? (
              <>
                <Button
                  className="w-full font-bold shadow-[0_0_20px_rgba(0,180,216,0.3)]"
                  onClick={() => finish("/search")}
                >
                  Hemen Başla <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
                <Button
                  variant="ghost"
                  className="w-full text-muted-foreground"
                  onClick={() => finish()}
                >
                  Panele Git
                </Button>
              </>
            ) : (
              <>
                <Button
                  className="w-full font-bold"
                  onClick={() => setStep((s) => s + 1)}
                >
                  Devam <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
                <Button
                  variant="ghost"
                  className="w-full text-muted-foreground/60 text-sm"
                  onClick={() => finish()}
                >
                  Atla
                </Button>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
