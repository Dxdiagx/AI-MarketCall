import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { useSearchProducts, useCreateProduct } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BarcodeScanner } from "@/components/barcode-scanner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, ScanBarcode, ImagePlus, Loader2, ArrowRight, Package, AlertCircle, PlusCircle, Camera, FolderOpen, Images } from "lucide-react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import type { Product } from "@workspace/api-client-react";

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

interface NewProductForm {
  name: string;
  brand: string;
  barcode: string;
  model: string;
  category: string;
  description: string;
}

export default function SearchPage() {
  const [, setLocation] = useLocation();
  const [query, setQuery] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [imageSheetOpen, setImageSheetOpen] = useState(false);
  const [newProduct, setNewProduct] = useState<NewProductForm>({
    name: "",
    brand: "",
    barcode: "",
    model: "",
    category: "",
    description: "",
  });
  // Kamera için — capture="environment" direkt kamerayı açar
  const cameraInputRef = useRef<HTMLInputElement>(null);
  // Galeri / dosya için — capture olmadan tarayıcı seçici açılır
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const searchMut = useSearchProducts();
  const createMut = useCreateProduct();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    searchMut.mutate({ data: { query: query.trim() } });
  };

  const handleBarcodeScan = (barcode: string) => {
    setQuery(barcode);
    searchMut.mutate({ data: { query: barcode } });
  };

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
      setQuery(barcode);
      searchMut.mutate({ data: { query: barcode } });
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

  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-in fade-in duration-500">
      <BarcodeScanner
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleBarcodeScan}
      />

      {/* Kamera — capture="environment" direkt kamerayı açar */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleImageFile}
      />
      {/* Galeri / Dosya — capture olmadan sistem seçicisi açılır */}
      <input
        ref={galleryInputRef}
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
            <Button variant="ghost" onClick={() => setAddDialogOpen(false)} disabled={createMut.isPending}>
              İptal
            </Button>
            <Button
              onClick={handleCreateProduct}
              disabled={!newProduct.name.trim() || createMut.isPending}
              className="font-bold"
            >
              {createMut.isPending ? (
                <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Ekleniyor...</>
              ) : (
                <><PlusCircle className="h-4 w-4 mr-2" /> Ekle &amp; Analiz Et</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Görsel kaynağı seçim paneli */}
      <Sheet open={imageSheetOpen} onOpenChange={setImageSheetOpen}>
        <SheetContent side="bottom" className="rounded-t-2xl pb-10 bg-card border-primary/20">
          <SheetHeader className="mb-4">
            <SheetTitle className="text-center text-base">Görsel Kaynağı Seçin</SheetTitle>
          </SheetHeader>
          <div className="flex flex-col gap-3 max-w-sm mx-auto">
            <Button
              variant="outline"
              size="lg"
              className="h-14 justify-start gap-4 border-border/60 hover:border-primary/50 hover:bg-primary/5 text-base font-medium"
              onClick={() => {
                setImageSheetOpen(false);
                setTimeout(() => cameraInputRef.current?.click(), 100);
              }}
            >
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <Camera className="h-5 w-5 text-primary" />
              </div>
              <div className="text-left">
                <div className="font-semibold">Kameradan Çek</div>
                <div className="text-xs text-muted-foreground font-normal">Ürünü canlı çek ve barkodu oku</div>
              </div>
            </Button>

            <Button
              variant="outline"
              size="lg"
              className="h-14 justify-start gap-4 border-border/60 hover:border-primary/50 hover:bg-primary/5 text-base font-medium"
              onClick={() => {
                setImageSheetOpen(false);
                setTimeout(() => galleryInputRef.current?.click(), 100);
              }}
            >
              <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0">
                <Images className="h-5 w-5 text-blue-400" />
              </div>
              <div className="text-left">
                <div className="font-semibold">Galeriden Seç</div>
                <div className="text-xs text-muted-foreground font-normal">Telefon galerisinden fotoğraf seç</div>
              </div>
            </Button>

            <Button
              variant="outline"
              size="lg"
              className="h-14 justify-start gap-4 border-border/60 hover:border-primary/50 hover:bg-primary/5 text-base font-medium"
              onClick={() => {
                setImageSheetOpen(false);
                setTimeout(() => galleryInputRef.current?.click(), 100);
              }}
            >
              <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0">
                <FolderOpen className="h-5 w-5 text-emerald-400" />
              </div>
              <div className="text-left">
                <div className="font-semibold">Dosyadan Ekle</div>
                <div className="text-xs text-muted-foreground font-normal">Depodan görsel dosyası seç</div>
              </div>
            </Button>

            <Button
              variant="ghost"
              className="text-muted-foreground mt-1"
              onClick={() => setImageSheetOpen(false)}
            >
              İptal
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <div className="text-center space-y-3 py-6 md:py-8">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-primary">Ürün Arama</h1>
        <p className="text-muted-foreground max-w-2xl mx-auto text-sm md:text-base">
          Ürün adı girin, barkod tarayın veya görsel yükleyin. Analiz için doğru ürünü bulun.
        </p>
      </div>

      {/* Search + action buttons */}
      <div className="flex flex-col gap-3">
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ürün adı, model veya marka..."
              className="pl-10 h-12 text-base bg-background/50 border-primary/30 focus-visible:ring-primary"
            />
          </div>
          <Button type="submit" size="lg" className="h-12 px-6 font-bold shrink-0" disabled={searchMut.isPending}>
            {searchMut.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />}
          </Button>
        </form>

        {/* Action buttons row */}
        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="outline"
            className="h-16 flex-col gap-1.5 border-dashed border-2 hover:border-primary/60 hover:bg-primary/5 text-sm font-medium"
            onClick={() => setScannerOpen(true)}
          >
            <ScanBarcode className="h-6 w-6 text-primary" />
            <span>Barkod Tara</span>
          </Button>

          <Button
            variant="outline"
            className="h-16 flex-col gap-1.5 border-dashed border-2 hover:border-primary/60 hover:bg-primary/5 text-sm font-medium"
            onClick={() => setImageSheetOpen(true)}
            disabled={imageLoading}
          >
            {imageLoading ? (
              <>
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <span>Taranıyor...</span>
              </>
            ) : (
              <>
                <ImagePlus className="h-6 w-6 text-primary" />
                <span>Görsel Yükle</span>
              </>
            )}
          </Button>
        </div>

        {imageError && (
          <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 rounded-lg px-4 py-2.5 border border-destructive/20">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {imageError}
          </div>
        )}
      </div>

      {/* Results */}
      <div>
        {searchMut.isPending && (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground space-y-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm">Türkiye'deki pazaryerleri taranıyor...</p>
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
              {/* Always show "add product" button when search was performed */}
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
              <Card className="bg-muted/5 border-dashed border-2 border-primary/20">
                <CardHeader className="text-center pb-2">
                  <div className="mx-auto w-16 h-16 rounded-full bg-primary/5 flex items-center justify-center mb-3">
                    <Search className="h-7 w-7 text-primary/40" />
                  </div>
                  <CardTitle className="text-base">"{query}" için sonuç bulunamadı</CardTitle>
                  <CardDescription>
                    Bu ürün henüz veritabanımızda yok. Hızlıca ekleyip analizine başlayabilirsiniz.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0 pb-6 flex justify-center">
                  <Button
                    size="lg"
                    className="font-bold shadow-[0_0_15px_rgba(0,180,216,0.2)] hover:shadow-[0_0_25px_rgba(0,180,216,0.4)] transition-all"
                    onClick={openAddDialog}
                  >
                    <PlusCircle className="h-5 w-5 mr-2" />
                    "{query}" Ürününü Ekle &amp; Analiz Et
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {searchMut.data!.map((product: Product) => (
                  <Card
                    key={product.id}
                    className="group hover:border-primary/50 transition-colors bg-card/40 flex flex-col"
                  >
                    <CardContent className="p-4 flex flex-col flex-1">
                      <div className="flex items-start gap-3 mb-4">
                        <div className="w-14 h-14 rounded bg-muted flex items-center justify-center shrink-0 overflow-hidden border border-border/50">
                          {product.imageUrl ? (
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Package className="h-6 w-6 text-muted-foreground/50" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[10px] text-primary font-bold uppercase tracking-wider mb-1">
                            {product.brand || "BİLİNMEYEN MARKA"}
                          </p>
                          <h3
                            className="font-semibold text-sm leading-tight line-clamp-2"
                            title={product.name}
                          >
                            {product.name}
                          </h3>
                          {product.barcode && (
                            <p className="text-[10px] text-muted-foreground mt-1 font-mono">
                              {product.barcode}
                            </p>
                          )}
                        </div>
                      </div>

                      {product.category && (
                        <p className="text-[10px] text-muted-foreground bg-muted/40 px-2 py-0.5 rounded inline-block mb-3 w-fit">
                          {product.category}
                        </p>
                      )}

                      <div className="mt-auto pt-3 border-t border-border/50">
                        <Button
                          className="w-full justify-between"
                          variant="secondary"
                          onClick={() => setLocation(`/analyze?productId=${product.id}`)}
                        >
                          <span>Analiz Yap</span>
                          <ArrowRight className="h-4 w-4 opacity-60" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Initial state — no search done yet */}
        {!searchMut.isPending && !hasResults && (
          <Card className="bg-muted/5 border-dashed border-primary/10">
            <CardContent className="py-16 text-center space-y-4">
              <div className="mx-auto w-20 h-20 rounded-full bg-primary/5 flex items-center justify-center">
                <Search className="h-9 w-9 text-primary/30" />
              </div>
              <div>
                <p className="text-base font-medium text-muted-foreground">
                  Arama yaparak başlayın
                </p>
                <p className="text-sm text-muted-foreground/60 mt-1">
                  Ürün adı, barkod veya marka girin
                </p>
              </div>
              <Button
                variant="outline"
                className="border-primary/20 hover:border-primary/50 text-primary"
                onClick={openAddDialog}
              >
                <PlusCircle className="h-4 w-4 mr-2" />
                Yeni Ürün Doğrudan Ekle
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
