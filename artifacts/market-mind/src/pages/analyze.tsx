import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { 
  useGetProduct, 
  getGetProductQueryKey,
  useListPlatforms, 
  getListPlatformsQueryKey,
  useCreateAnalysis 
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PlatformIcon } from "@/components/platform-icon";
import { ArrowLeft, Calculator, Loader2, AlertCircle } from "lucide-react";

const analysisSchema = z.object({
  purchasePrice: z.coerce.number().min(0.01, "Alış fiyatı 0'dan büyük olmalıdır"),
  shippingCost: z.coerce.number().min(0, "Negatif olamaz"),
  packagingCost: z.coerce.number().min(0, "Negatif olamaz"),
  otherCosts: z.coerce.number().min(0, "Negatif olamaz"),
  targetPlatformId: z.coerce.number({ required_error: "Lütfen bir platform seçin" }).min(1, "Lütfen bir platform seçin")
});

type AnalysisFormValues = z.infer<typeof analysisSchema>;

export default function AnalyzeNew() {
  const [, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const productId = searchParams.get("productId") ? parseInt(searchParams.get("productId")!) : null;

  useEffect(() => {
    if (!productId) {
      setLocation("/search");
    }
  }, [productId, setLocation]);

  const { data: product, isLoading: loadingProduct } = useGetProduct(productId || 0, {
    query: { enabled: !!productId, queryKey: getGetProductQueryKey(productId || 0) }
  });

  const { data: platforms, isLoading: loadingPlatforms } = useListPlatforms({
    query: { queryKey: getListPlatformsQueryKey() }
  });

  const createMut = useCreateAnalysis();

  const form = useForm<AnalysisFormValues>({
    resolver: zodResolver(analysisSchema),
    defaultValues: {
      purchasePrice: 0,
      shippingCost: 0,
      packagingCost: 0,
      otherCosts: 0,
      targetPlatformId: undefined
    }
  });

  const onSubmit = (data: AnalysisFormValues) => {
    if (!productId) return;
    createMut.mutate(
      { data: { ...data, productId } },
      {
        onSuccess: (res) => {
          setLocation(`/analyses/${res.id}`);
        }
      }
    );
  };

  if (!productId) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-500">
      <Button variant="ghost" size="sm" onClick={() => setLocation("/search")} className="-ml-4 text-muted-foreground hover:text-primary">
        <ArrowLeft className="mr-2 h-4 w-4" /> Aramaya Dön
      </Button>

      <div>
        <h1 className="text-3xl font-bold tracking-tight text-primary flex items-center gap-3">
          <Calculator className="h-8 w-8" />
          Analiz Konfigürasyonu
        </h1>
        <p className="text-muted-foreground mt-1">Net kar marjları ve AI risk skorları hesaplamak için maliyet yapınızı girin.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Ürün Özeti */}
        <div className="md:col-span-1 space-y-4">
          <Card className="bg-card/50 backdrop-blur border-primary/20">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">Hedef Ürün</CardTitle>
            </CardHeader>
            <CardContent>
              {loadingProduct ? (
                <div className="space-y-3">
                  <Skeleton className="h-32 w-full rounded-md" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ) : product ? (
                <div className="space-y-4">
                  <div className="aspect-square bg-muted rounded-md flex items-center justify-center overflow-hidden border border-border/50">
                    {product.imageUrl ? (
                      <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover mix-blend-multiply" />
                    ) : (
                      <div className="text-muted-foreground/50">Görsel Yok</div>
                    )}
                  </div>
                  <div>
                    <p className="text-[10px] text-primary font-bold uppercase tracking-wider mb-1">{product.brand || "BİLİNMEYEN MARKA"}</p>
                    <h3 className="font-semibold text-sm leading-tight">{product.name}</h3>
                    {product.barcode && (
                      <p className="text-[10px] text-muted-foreground mt-2 font-mono bg-background p-1 px-2 rounded inline-block border border-border">
                        EAN: {product.barcode}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-destructive text-sm flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" /> Ürün bulunamadı
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4">
              <h4 className="text-sm font-bold text-primary mb-2 flex items-center gap-2">
                <AlertCircle className="h-4 w-4" /> Bilgi Notu
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                AI, bu maliyet parametrelerini kullanarak canlı pazar verileriyle rekabetçi uygulanabilirliği değerlendirecektir. Yanıltıcı risk skorlarını önlemek için maliyetlerin TRY (₺) cinsinden doğru girildiğinden emin olun.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Form */}
        <div className="md:col-span-2">
          <Card className="bg-card shadow-lg">
            <CardHeader>
              <CardTitle>Maliyet Yapısı (TRY)</CardTitle>
              <CardDescription>Net marjları hesaplamak için birim maliyetleri girin</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  
                  <div className="grid gap-6 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="purchasePrice"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-primary font-bold">Alış / Toptan Fiyat *</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <span className="absolute left-3 top-2.5 text-muted-foreground font-mono">₺</span>
                              <Input type="number" step="0.01" className="pl-8 font-mono text-lg" {...field} />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="shippingCost"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tahmini Kargo Maliyeti</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <span className="absolute left-3 top-2.5 text-muted-foreground font-mono">₺</span>
                              <Input type="number" step="0.01" className="pl-8 font-mono" {...field} />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="packagingCost"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Paket / Kutu Maliyeti</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <span className="absolute left-3 top-2.5 text-muted-foreground font-mono">₺</span>
                              <Input type="number" step="0.01" className="pl-8 font-mono" {...field} />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="otherCosts"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Diğer Maliyetler (Reklam vb.)</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <span className="absolute left-3 top-2.5 text-muted-foreground font-mono">₺</span>
                              <Input type="number" step="0.01" className="pl-8 font-mono" {...field} />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="pt-4 border-t border-border">
                    <FormField
                      control={form.control}
                      name="targetPlatformId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-primary font-bold text-base">Hedef Pazaryeri *</FormLabel>
                          <CardDescription className="pb-2">Tam komisyonları hesaplamak için ürünü listelemeyi planladığınız platformu seçin.</CardDescription>
                          <Select 
                            onValueChange={(val) => field.onChange(parseInt(val))} 
                            defaultValue={field.value?.toString()}
                          >
                            <FormControl>
                              <SelectTrigger className="h-14">
                                <SelectValue placeholder="Pazaryeri seçin" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {loadingPlatforms ? (
                                <div className="p-2 text-sm text-muted-foreground flex items-center justify-center">
                                  <Loader2 className="h-4 w-4 animate-spin mr-2" /> Platformlar yükleniyor...
                                </div>
                              ) : (
                                platforms?.map(p => (
                                  <SelectItem key={p.id} value={p.id.toString()} className="h-12">
                                    <div className="flex items-center gap-3">
                                      <PlatformIcon name={p.name} className="h-5 w-5" />
                                      <span className="font-medium">{p.name}</span>
                                      <span className="text-xs text-muted-foreground ml-2">(%{p.commissionRate} kom.)</span>
                                    </div>
                                  </SelectItem>
                                ))
                              )}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="pt-6">
                    <Button 
                      type="submit" 
                      size="lg" 
                      className="w-full h-14 text-lg font-bold shadow-[0_0_20px_rgba(0,180,216,0.3)] hover:shadow-[0_0_30px_rgba(0,180,216,0.5)] transition-all"
                      disabled={createMut.isPending || !product}
                    >
                      {createMut.isPending ? (
                        <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> AI MOToru ÇALIŞIYOR...</>
                      ) : (
                        "ANALİZ RAPORU OLUŞTUR"
                      )}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
