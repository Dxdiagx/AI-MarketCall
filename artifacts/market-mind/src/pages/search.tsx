import { useState, useRef } from "react";
import { useLocation } from "wouter";
import {
  useSearchProducts,
  useCreateProduct,
  useLookupBarcode,
  type BarcodeLookupResult,
} from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { BarcodeScanner } from "@/components/barcode-scanner";
import { BarcodeResultPanel } from "@/components/barcode-result-panel";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Search,
  ScanBarcode,
  ImagePlus,
  Loader2,
  ArrowRight,
  Package,
  AlertCircle,
  PlusCircle,
  Zap,
  BarChart3,
  BrainCircuit,
  Clock,
  X,
} from "lucide-react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import type { Product } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";

const CATEGORIES = [
  "Elektronik > Telefon",
  "Elektronik > Kulaklık",
  "Elektronik > Hoparlör",
  "Elektronik > Bilgisayar Aksesuarı",
  "Elektronik > Şarj Aleti",
  "Elektronik > Diğer",
  "Ev & Mutfak > Fritöz",
  "Ev & Mutfak > Kahve Makinesi",
  "Ev & Mutfak > Ütü",
  "Ev & Mutfak > Diğer",
  "Ev & Yaşam > Aydınlatma",
  "Ev & Bahçe > Temizlik",
  "Spor > Akıllı Saat",
  "Spor > Ayakkabı",
  "Spor > Giyim",
  "Spor > Diğer",
  "Kişisel Bakım > Diş Fırçası",
  "Kişisel Bakım > Tıraş Makinesi",
  "Kişisel Bakım > Saç Bakım",
  "Kişisel Bakım > Diğer",
  "Bebek > Bebek Arabası",
  "Oyuncak > LEGO",
  "Oyuncak > Diğer",
  "Ofis > Yazıcı",
  "Ofis > Defter",
  "Ofis > Diğer",
  "Araç > Dash Kamera",
  "Araç > Şarj",
  "Araç > Diğer",
  "Kitap > Roman",
  "Kitap > Diğer",
  "Gıda > Kahve",
  "Gıda > Diğer",
  "Giyim > Diğer",
  "Diğer",
];

/** Returns true if the string looks like a barcode (8-14 numeric digits) */
function isBarcode(s: string) {
  return /^\d{8,14}$/.test(s.trim());
}

interface NewProductForm {
  name: string;
  brand: string;
  barcode: string;
  model: string;
  category: string;
  description: string;
}

const RECENT_KEY = "mm-recent-barcodes-v1";
const MAX_RECENT = 5;

interface RecentBarcode {
  barcode: string;
  name: string;
  ts: number;
}

function readRecent(): RecentBarcode[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function saveRecent(barcode: string, name: string) {
  const existing = readRecent().filter((r) => r.barcode !== barcode);
  const updated: RecentBarcode[] = [{ barcode, name, ts: Date.now() }, ...existing].slice(0, MAX_RECENT);
  localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
}

export default function SearchPage() {
  const [, setLocation] = useLocation();
  const [query, setQuery] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [recentBarcodes, setRecentBarcodes] = useState<RecentBarcode[]>(() => readRecent());
  const [newProduct, setNewProduct] = useState<NewProductForm>({
    name: "",
    brand: "",
    barcode: "",
    model: "",
    category: "",
    description: "",
  });

  // Barcode lookup state
  const [barcodeResult, setBarcodeResult] = useState<BarcodeLookupResult | null>(null);
  const [lookingUpBarcode, setLookingUpBarcode] = useState(false);
  const [scannedBarcode, setScannedBarcode] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchMut = useSearchProducts();
  const createMut = useCreateProduct();
  const lookupMut = useLookupBarcode();

  // ── Barcode lookup handler ──────────────────────────────────────────────────
  const handleBarcodeDetected = (barcode: string) => {
    setScannedBarcode(barcode);
    setLookingUpBarcode(true);
    setBarcodeResult(null);

    lookupMut.mutate(
      { data: { barcode } },
      {
        onSuccess: (result) => {
          setBarcodeResult(result);
          setLookingUpBarcode(false);
          // Save to recent barcode history if found
          if (result.found && result.product) {
            saveRecent(barcode, result.product.normalizedName ?? result.product.name);
            setRecentBarcodes(readRecent());
          }
        },
        onError: () => {
          setLookingUpBarcode(false);
          setBarcodeResult({ found: false, source: "not_found", product: null, marketAnalysis: null, savedProductId: null });
        },
      }
    );
  };

  const handleBarcodeScan = (barcode: string) => {
    handleBarcodeDetected(barcode);
  };

  const resetBarcodeMode = () => {
    setBarcodeResult(null);
    setScannedBarcode(null);
    setLookingUpBarcode(false);
    setQuery("");
  };

  // ── Text search ────────────────────────────────────────────────────────────
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    // If user typed a barcode, use barcode lookup
    if (isBarcode(query)) {
      handleBarcodeDetected(query.trim());
      return;
    }

    searchMut.mutate({ data: { query: query.trim() } });
  };

  // ── Image barcode scan ─────────────────────────────────────────────────────
  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setImageError(null);
    setImageLoading(true);

    const objectUrl = URL.createObjectURL(file);
    try {
      const reader = new BrowserMultiFormatReader();
      const result = await reader.decodeFromImageUrl(objectUrl);
      const barcode = result.getText();
      handleBarcodeDetected(barcode);
    } catch {
      setImageError("Görselde barkod bulunamadı. Lütfen manuel arama yapın.");
    } finally {
      URL.revokeObjectURL(objectUrl);
      setImageLoading(false);
    }
  };

  const openAddDialog = () => {
    setNewProduct({
      name: query.trim(),
      brand: "",
      barcode: "",
      model: "",
      category: "",
      description: "",
    });
    setAddDialogOpen(true);
  };

  const handleCreateProduct = () => {
    if (!newProduct.name.trim()) return;
    createMut.mutate(
      {
        data: {
          name: newProduct.name.trim(),
          brand: newProduct.brand.trim() || null,
          barcode: newProduct.barcode.trim() || null,
          model: newProduct.model.trim() || null,
          category: newProduct.category || null,
          description: newProduct.description.trim() || null,
        },
      },
      {
        onSuccess: (product) => {
          setAddDialogOpen(false);
          setLocation(`/analyze?productId=${product.id}`);
        },
      }
    );
  };

  const hasResults = searchMut.isSuccess && searchMut.data !== undefined;
  const resultCount = searchMut.data?.length ?? 0;

  // ── Barcode lookup loading state ───────────────────────────────────────────
  if (lookingUpBarcode) {
    return (
      <div className="max-w-2xl mx-auto py-24 flex flex-col items-center gap-6 animate-in fade-in duration-300">
        <div className="relative">
          <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center">
            <ScanBarcode className="h-9 w-9 text-primary" />
          </div>
          <div className="absolute -right-1 -bottom-1 w-7 h-7 rounded-full bg-background flex items-center justify-center border border-border">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
          </div>
        </div>
        <div className="text-center space-y-1.5">
          <p className="text-lg font-bold text-foreground">Analiz ediliyor...</p>
          <p className="text-sm text-muted-foreground font-mono tracking-wider">{scannedBarcode}</p>
        </div>
      </div>
    );
  }

  // ── Barcode result ─────────────────────────────────────────────────────────
  if (barcodeResult) {
    return (
      <div className="animate-in fade-in duration-400">
        <BarcodeResultPanel
          result={barcodeResult}
          barcode={scannedBarcode ?? ""}
          onReset={resetBarcodeMode}
          onResultUpdate={(r) => setBarcodeResult(r)}
        />
      </div>
    );
  }

  // ── Normal search UI ───────────────────────────────────────────────────────
  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-in fade-in duration-500">
      <BarcodeScanner
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleBarcodeScan}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleImageFile}
      />

      {/* Add Product Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="sm:max-w-lg bg-card border-primary/20">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-primary">
              <PlusCircle className="h-5 w-5" /> Yeni Ürün Ekle
            </DialogTitle>
            <DialogDescription>
              Ürünü veritabanına ekleyin, ardından analizini başlatın.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-primary font-bold">
                Ürün Adı <span className="text-destructive">*</span>
              </Label>
              <Input
                value={newProduct.name}
                onChange={(e) => setNewProduct((p) => ({ ...p, name: e.target.value }))}
                placeholder="örn. Xiaomi Redmi Note 13 Pro 256GB"
                className="bg-background/60"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Marka</Label>
                <Input
                  value={newProduct.brand}
                  onChange={(e) => setNewProduct((p) => ({ ...p, brand: e.target.value }))}
                  placeholder="örn. Xiaomi"
                  className="bg-background/60"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Model</Label>
                <Input
                  value={newProduct.model}
                  onChange={(e) => setNewProduct((p) => ({ ...p, model: e.target.value }))}
                  placeholder="örn. Redmi Note 13 Pro"
                  className="bg-background/60"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Barkod (EAN/UPC)</Label>
              <Input
                value={newProduct.barcode}
                onChange={(e) => setNewProduct((p) => ({ ...p, barcode: e.target.value }))}
                placeholder="örn. 6941812765432"
                className="bg-background/60 font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Kategori</Label>
              <Select
                value={newProduct.category}
                onValueChange={(val) => setNewProduct((p) => ({ ...p, category: val }))}
              >
                <SelectTrigger className="bg-background/60">
                  <SelectValue placeholder="Kategori seçin" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Açıklama</Label>
              <Input
                value={newProduct.description}
                onChange={(e) => setNewProduct((p) => ({ ...p, description: e.target.value }))}
                placeholder="Kısa ürün açıklaması (isteğe bağlı)"
                className="bg-background/60"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setAddDialogOpen(false)}
              disabled={createMut.isPending}
            >
              İptal
            </Button>
            <Button
              onClick={handleCreateProduct}
              disabled={!newProduct.name.trim() || createMut.isPending}
              className="font-bold"
            >
              {createMut.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" /> Ekleniyor...
                </>
              ) : (
                <>
                  <PlusCircle className="h-4 w-4 mr-2" /> Ekle &amp; Analiz Et
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Hero */}
      <div className="text-center pt-6 pb-4 md:pt-10 md:pb-6">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-primary mb-2">
          Ürün Ara &amp; Analiz Et
        </h1>
        <p className="text-muted-foreground text-sm">
          Barkod okutun veya ürün adı yazın — pazar analizi saniyeler içinde hazır.
        </p>
      </div>

      {/* Search box */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ürün adı, model veya barkod numarası..."
            className="pl-11 h-12 text-base bg-card/60 border-border/60 focus-visible:border-primary/60 focus-visible:ring-0 focus-visible:ring-offset-0"
          />
        </div>
        <Button
          type="submit"
          size="lg"
          className="h-12 px-5 font-semibold shrink-0"
          disabled={searchMut.isPending}
        >
          {searchMut.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />}
        </Button>
      </form>

      {/* Barcode action buttons */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setScannerOpen(true)}
          className="group flex items-center gap-3 px-4 py-3.5 rounded-xl border border-border/50 bg-card/40 hover:border-primary/40 hover:bg-primary/5 transition-all text-left"
        >
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
            <ScanBarcode className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">Barkod Tara</p>
            <p className="text-xs text-muted-foreground">Kamera ile okut</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={imageLoading}
          className="group flex items-center gap-3 px-4 py-3.5 rounded-xl border border-border/50 bg-card/40 hover:border-primary/40 hover:bg-primary/5 transition-all text-left disabled:opacity-50 disabled:pointer-events-none"
        >
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
            {imageLoading ? <Loader2 className="h-5 w-5 text-primary animate-spin" /> : <ImagePlus className="h-5 w-5 text-primary" />}
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">{imageLoading ? "Okunuyor..." : "Görselden Oku"}</p>
            <p className="text-xs text-muted-foreground">Fotoğraf yükle</p>
          </div>
        </button>
      </div>

      {imageError && (
        <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 rounded-lg px-4 py-2.5 border border-destructive/20">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {imageError}
        </div>
      )}

      {/* Recent barcode history */}
      {recentBarcodes.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              <span>Son sorgular</span>
            </div>
            <button
              onClick={() => {
                localStorage.removeItem(RECENT_KEY);
                setRecentBarcodes([]);
              }}
              className="flex items-center gap-1 text-[10px] text-muted-foreground/60 hover:text-muted-foreground transition-colors"
            >
              <X className="h-3 w-3" /> Temizle
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {recentBarcodes.map((r) => (
              <button
                key={r.barcode}
                onClick={() => handleBarcodeDetected(r.barcode)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border/50 bg-card/40 hover:border-primary/40 hover:bg-primary/5 transition-all text-left group"
              >
                <ScanBarcode className="h-3.5 w-3.5 text-muted-foreground/60 group-hover:text-primary shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-medium line-clamp-1">{r.name}</p>
                  <p className="text-[10px] text-muted-foreground font-mono">{r.barcode}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Feature highlights — shown only when no search results yet */}
      {!hasResults && !searchMut.isPending && (
        <div className="grid grid-cols-3 gap-3 pt-2">
          {[
            { icon: BarChart3, title: "Pazar Analizi", desc: "Trendyol, Hepsiburada, Amazon ve daha fazlası" },
            { icon: BrainCircuit, title: "AI Skoru", desc: "Yapay zeka destekli karlılık kararı" },
            { icon: Zap, title: "Anlık Sonuç", desc: "Barkod okutun, analiz hazır" },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex flex-col items-center text-center gap-2 px-3 py-4 rounded-xl bg-card/30 border border-border/30">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <Icon className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xs font-semibold text-foreground">{title}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5 leading-tight">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Text search results */}
      {searchMut.isPending && (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground space-y-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm">Aranıyor...</p>
        </div>
      )}

      {hasResults && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">
              Sonuçlar{" "}
              <span className="text-muted-foreground text-sm font-normal ml-1">
                ({resultCount} bulundu)
              </span>
            </h2>
            <Button
              variant="outline"
              size="sm"
              className="border-primary/30 hover:border-primary hover:bg-primary/5 text-primary font-medium"
              onClick={openAddDialog}
            >
              <PlusCircle className="h-4 w-4 mr-2" />
              Yeni Ürün Ekle
            </Button>
          </div>

          {resultCount === 0 ? (
            <Card className="bg-muted/5 border-dashed border-2 border-muted">
              <CardContent className="py-16 text-center space-y-4">
                <div className="mx-auto w-20 h-20 rounded-full bg-muted/20 flex items-center justify-center">
                  <Package className="h-9 w-9 text-muted-foreground/40" />
                </div>
                <div>
                  <p className="text-base font-medium text-muted-foreground">Sonuç bulunamadı</p>
                  <p className="text-sm text-muted-foreground/60 mt-1">
                    Arama terimi için veritabanında kayıt yok.
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="border-primary/30"
                  onClick={openAddDialog}
                >
                  <PlusCircle className="h-4 w-4 mr-2" /> Manuel Ürün Ekle
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(searchMut.data as Product[]).map((product) => (
                <Card
                  key={product.id}
                  className="group bg-card/40 hover:border-primary/40 transition-all hover:shadow-[0_0_20px_rgba(0,180,216,0.08)] cursor-pointer"
                  onClick={() => setLocation(`/analyze?productId=${product.id}`)}
                >
                  <CardContent className="p-4 flex gap-3">
                    <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center shrink-0 border border-border/50">
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="w-full h-full object-cover rounded-lg"
                        />
                      ) : (
                        <Package className="h-5 w-5 text-muted-foreground/40" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      {product.brand && (
                        <p className="text-[10px] text-primary font-bold uppercase tracking-wider">
                          {product.brand}
                        </p>
                      )}
                      <p className="text-sm font-semibold line-clamp-2 leading-tight">
                        {product.name}
                      </p>
                      {product.category && (
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          {product.category}
                        </p>
                      )}
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0 mt-1" />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
