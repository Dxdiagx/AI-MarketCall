import { useState, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { useListPlatforms } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import Papa from "papaparse";
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  XCircle,
  Loader2,
  Download,
  ArrowRight,
  AlertTriangle,
  RotateCcw,
  Play,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { VerdictBadge } from "@/components/verdict-badge";

interface ParsedRow {
  productName: string;
  barcode?: string;
  purchasePrice: number;
  shippingCost: number;
  packagingCost: number;
  otherCosts: number;
}

interface BulkResult {
  row: number;
  status: "ok" | "error";
  productId?: number;
  productName: string;
  analysisId?: number;
  aiScore?: number;
  aiVerdict?: string;
  profitMarginPercent?: number;
  suggestedSellingPrice?: number;
  error?: string;
}

const TEMPLATE_CSV = `productName,barcode,purchasePrice,shippingCost,packagingCost,otherCosts
Xiaomi Redmi Note 13 Pro,6941812765432,8500,30,5,0
JBL Charge 5,0050036396010,2200,20,5,0
Logitech MX Master 3S,,1800,15,3,0`;

function downloadTemplate() {
  const blob = new Blob([TEMPLATE_CSV], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "marketmind-toplu-analiz-sablonu.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export default function BulkPage() {
  const [, setLocation] = useLocation();
  const { data: platforms = [] } = useListPlatforms();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [selectedPlatformSlug, setSelectedPlatformSlug] = useState("");
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<BulkResult[] | null>(null);

  const parseFile = (file: File) => {
    setParseErrors([]);
    setParsedRows([]);
    setResults(null);

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => {
        const rows: ParsedRow[] = [];
        const errors: string[] = [];

        result.data.forEach((row, i) => {
          const lineNum = i + 2;
          const name = row["productName"]?.trim();
          const price = parseFloat(row["purchasePrice"]);

          if (!name) {
            errors.push(`Satır ${lineNum}: Ürün adı eksik`);
            return;
          }
          if (isNaN(price) || price <= 0) {
            errors.push(`Satır ${lineNum}: Geçersiz satın alma fiyatı`);
            return;
          }

          rows.push({
            productName: name,
            barcode: row["barcode"]?.trim() || undefined,
            purchasePrice: price,
            shippingCost: parseFloat(row["shippingCost"]) || 0,
            packagingCost: parseFloat(row["packagingCost"]) || 0,
            otherCosts: parseFloat(row["otherCosts"]) || 0,
          });
        });

        setParsedRows(rows);
        setParseErrors(errors);

        if (rows.length > 0) {
          toast({ title: `${rows.length} ürün yüklendi`, description: errors.length > 0 ? `${errors.length} satırda hata var` : "Analiz etmeye hazır" });
        }
      },
      error: (err) => {
        setParseErrors(["CSV dosyası okunamadı: " + err.message]);
      },
    });
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) parseFile(file);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) parseFile(file);
    e.target.value = "";
  };

  const runAnalysis = async () => {
    if (!parsedRows.length || !selectedPlatformSlug) return;
    setRunning(true);
    setProgress(0);
    setResults(null);

    // Simulate progress
    const progressTimer = setInterval(() => {
      setProgress((p) => Math.min(p + 5, 85));
    }, 200);

    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/analyses/bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          items: parsedRows.map((r) => ({ ...r, targetPlatformSlug: selectedPlatformSlug })),
        }),
      });

      clearInterval(progressTimer);
      setProgress(100);

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Analiz başarısız");
      }

      const data = await res.json();
      setResults(data.results);
      toast({
        title: `Analiz tamamlandı`,
        description: `${data.successCount} başarılı, ${data.errorCount} hatalı`,
      });
    } catch (err: any) {
      clearInterval(progressTimer);
      toast({ title: "Hata", description: err.message, variant: "destructive" });
    } finally {
      setRunning(false);
    }
  };

  const hasData = parsedRows.length > 0;
  const canRun = hasData && selectedPlatformSlug && !running;
  const successResults = results?.filter((r) => r.status === "ok") ?? [];
  const errorResults = results?.filter((r) => r.status === "error") ?? [];

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold text-primary">Toplu Analiz</h1>
          <p className="text-muted-foreground text-sm mt-1">
            CSV dosyası yükleyerek birden fazla ürünü aynı anda analiz edin
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={downloadTemplate} className="border-primary/30 text-primary">
          <Download className="h-4 w-4 mr-2" /> Şablon İndir
        </Button>
      </div>

      {/* CSV format info */}
      {!hasData && (
        <Card className="bg-muted/5 border-border/30">
          <CardContent className="p-4">
            <p className="text-xs font-mono text-muted-foreground">
              <span className="text-primary font-bold">Gerekli sütunlar:</span>{" "}
              productName, purchasePrice{" "}
              <span className="opacity-50">| İsteğe bağlı: barcode, shippingCost, packagingCost, otherCosts</span>
            </p>
          </CardContent>
        </Card>
      )}

      {/* Drop zone */}
      {!hasData && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileRef.current?.click()}
          className={cn(
            "border-2 border-dashed rounded-xl p-8 md:p-16 text-center cursor-pointer transition-all",
            dragOver
              ? "border-primary bg-primary/10 scale-[1.01]"
              : "border-primary/20 hover:border-primary/50 hover:bg-primary/5"
          )}
        >
          <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleFileChange} />
          <div className="space-y-3">
            <Upload className={cn("h-12 w-12 mx-auto", dragOver ? "text-primary" : "text-primary/30")} />
            <div>
              <p className="text-base font-semibold">{dragOver ? "Dosyayı bırakın" : "CSV dosyası yükleyin"}</p>
              <p className="text-sm text-muted-foreground mt-1">Sürükle & bırak veya tıklayarak seçin</p>
            </div>
          </div>
        </div>
      )}

      {/* Parse errors */}
      {parseErrors.length > 0 && (
        <Card className="bg-destructive/5 border-destructive/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-destructive flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" /> {parseErrors.length} Satırda Hata
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1">
              {parseErrors.map((e, i) => <li key={i} className="text-xs text-destructive font-mono">{e}</li>)}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Preview + controls */}
      {hasData && !results && (
        <Card className="bg-card/80 border-primary/20">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-primary" />
                {parsedRows.length} Ürün Yüklendi
              </CardTitle>
              <CardDescription>Platform seçip analizi başlatın</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setParsedRows([])} className="text-muted-foreground">
              <RotateCcw className="h-3.5 w-3.5 mr-1" /> Temizle
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Platform selection */}
            <div className="space-y-1.5">
              <Label>Hedef Platform <span className="text-destructive">*</span></Label>
              <Select value={selectedPlatformSlug} onValueChange={setSelectedPlatformSlug}>
                <SelectTrigger className="bg-background/60">
                  <SelectValue placeholder="Platform seçin" />
                </SelectTrigger>
                <SelectContent>
                  {platforms.map((p) => (
                    <SelectItem key={p.id} value={p.slug}>
                      {p.name} — %{p.commissionRate} komisyon
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Preview table */}
            <div className="overflow-x-auto rounded-lg border border-border/50 max-h-64 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/30 sticky top-0">
                  <tr>
                    {["#", "Ürün Adı", "Satın Alma", "Kargo", "Ambalaj", "Diğer"].map((h) => (
                      <th key={h} className="px-3 py-2 text-left font-semibold text-muted-foreground">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {parsedRows.map((row, i) => (
                    <tr key={i} className="border-t border-border/30 hover:bg-muted/10">
                      <td className="px-3 py-2 text-muted-foreground">{i + 1}</td>
                      <td className="px-3 py-2 font-medium max-w-[200px] truncate">{row.productName}</td>
                      <td className="px-3 py-2 font-mono">{row.purchasePrice} TL</td>
                      <td className="px-3 py-2 font-mono text-muted-foreground">{row.shippingCost} TL</td>
                      <td className="px-3 py-2 font-mono text-muted-foreground">{row.packagingCost} TL</td>
                      <td className="px-3 py-2 font-mono text-muted-foreground">{row.otherCosts} TL</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {running && (
              <div className="space-y-2">
                <Progress value={progress} className="h-2" />
                <p className="text-xs text-muted-foreground text-center">Analizler çalışıyor... %{progress}</p>
              </div>
            )}

            <Button
              className="w-full font-bold"
              disabled={!canRun}
              onClick={runAnalysis}
            >
              {running ? (
                <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Analiz Ediliyor...</>
              ) : (
                <><Play className="h-4 w-4 mr-2" /> {parsedRows.length} Ürünü Analiz Et</>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Results */}
      {results && (
        <div className="space-y-4">
          {/* Summary */}
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            <Card className="bg-emerald-500/5 border-emerald-500/20">
              <CardContent className="p-4 text-center">
                <CheckCircle2 className="h-6 w-6 text-emerald-400 mx-auto mb-1" />
                <p className="text-2xl font-bold text-emerald-400">{successResults.length}</p>
                <p className="text-xs text-muted-foreground">Başarılı</p>
              </CardContent>
            </Card>
            <Card className="bg-destructive/5 border-destructive/20">
              <CardContent className="p-4 text-center">
                <XCircle className="h-6 w-6 text-destructive mx-auto mb-1" />
                <p className="text-2xl font-bold text-destructive">{errorResults.length}</p>
                <p className="text-xs text-muted-foreground">Hatalı</p>
              </CardContent>
            </Card>
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="p-4 text-center">
                <FileSpreadsheet className="h-6 w-6 text-primary mx-auto mb-1" />
                <p className="text-2xl font-bold text-primary">{results.length}</p>
                <p className="text-xs text-muted-foreground">Toplam</p>
              </CardContent>
            </Card>
          </div>

          {/* Result rows */}
          <Card className="bg-card/80 border-border/50">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/20 border-b border-border/50">
                    <tr>
                      {["#", "Ürün", "Skor", "Karar", "Kâr Marjı", "Tavsiye Fiyat", ""].map((h) => (
                        <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((r) => (
                      <tr key={r.row} className="border-t border-border/30 hover:bg-muted/10 transition-colors">
                        <td className="px-4 py-3 text-muted-foreground text-xs">{r.row}</td>
                        <td className="px-4 py-3 font-medium max-w-[180px]">
                          <p className="truncate">{r.productName}</p>
                          {r.status === "error" && (
                            <p className="text-xs text-destructive truncate">{r.error}</p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {r.status === "ok" ? (
                            <span className="font-bold text-primary">{r.aiScore}</span>
                          ) : (
                            <XCircle className="h-4 w-4 text-destructive" />
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {r.aiVerdict && <VerdictBadge verdict={r.aiVerdict} />}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs">
                          {r.profitMarginPercent != null ? `%${r.profitMarginPercent.toFixed(1)}` : "—"}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs">
                          {r.suggestedSellingPrice != null ? `${r.suggestedSellingPrice.toFixed(2)} TL` : "—"}
                        </td>
                        <td className="px-4 py-3">
                          {r.analysisId && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-xs text-primary"
                              onClick={() => setLocation(`/analyses/${r.analysisId}`)}
                            >
                              Detay <ArrowRight className="h-3 w-3 ml-1" />
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Button variant="outline" onClick={() => { setResults(null); setParsedRows([]); }} className="w-full">
            <RotateCcw className="h-4 w-4 mr-2" /> Yeni Toplu Analiz
          </Button>
        </div>
      )}
    </div>
  );
}
