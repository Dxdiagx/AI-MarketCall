import { useState } from "react";
import { Link } from "wouter";
import { useListAnalyses, getListAnalysesQueryKey, useDeleteAnalysis } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { RadialScore } from "@/components/radial-score";
import { VerdictBadge } from "@/components/verdict-badge";
import { PlatformIcon } from "@/components/platform-icon";
import { Search, ChevronRight, FileSpreadsheet, Trash2, Download } from "lucide-react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";

function downloadCSV(items: Array<{ productName: string; targetPlatformName: string; aiScore?: number | null; verdict?: string | null; profitMarginPercent?: number | null; createdAt: string }>) {
  const BOM = "\uFEFF"; // UTF-8 BOM for Excel
  const header = "Ürün,Platform,AI Skoru,Karar,Kâr Marjı (%),Tarih\n";
  const rows = items.map(item => [
    `"${(item.productName ?? "").replace(/"/g, '""')}"`,
    item.targetPlatformName,
    item.aiScore ?? "",
    item.verdict ?? "",
    item.profitMarginPercent?.toFixed(1) ?? "",
    format(new Date(item.createdAt), "dd.MM.yyyy", { locale: tr }),
  ].join(",")).join("\n");
  const blob = new Blob([BOM + header + rows], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `marketmind-analizler-${format(new Date(), "yyyy-MM-dd")}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function AnalysesList() {
  const [page, setPage] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const limit = 20;
  
  const { data, isLoading } = useListAnalyses({ limit, offset: page * limit }, {
    query: { queryKey: getListAnalysesQueryKey({ limit, offset: page * limit }) }
  });

  const queryClient = useQueryClient();
  const deleteMut = useDeleteAnalysis();

  const handleDelete = (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDeleteId(id);
  };

  const confirmDelete = () => {
    if (deleteId === null) return;
    deleteMut.mutate({ analysisId: deleteId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAnalysesQueryKey({ limit, offset: page * limit }) });
        setDeleteId(null);
      },
      onError: () => setDeleteId(null),
    });
  };

  const filteredItems = data?.items.filter(item => 
    item.productName.toLowerCase().includes(searchQuery.toLowerCase()) || 
    item.targetPlatformName.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-primary flex items-center gap-3">
            <FileSpreadsheet className="h-8 w-8" />
            Analiz Arşivi
          </h1>
          <p className="text-muted-foreground mt-1">Tüm geçmiş ürün analizleri ve pazar değerlendirmeleri.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Arşivde ara..." 
              className="pl-9 bg-card/50"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          {data && data.items.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="shrink-0 border-border/60 hover:border-primary/50"
              onClick={() => downloadCSV(data.items)}
            >
              <Download className="h-4 w-4 mr-1.5" /> CSV
            </Button>
          )}
        </div>
      </div>

      <Card className="bg-card/50 backdrop-blur border-primary/10">
        <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-border/50 hover:bg-transparent">
              <TableHead className="w-[56px]">Skor</TableHead>
              <TableHead>Ürün</TableHead>
              <TableHead className="hidden sm:table-cell">Platform</TableHead>
              <TableHead>Karar</TableHead>
              <TableHead className="text-right hidden sm:table-cell">Marj</TableHead>
              <TableHead className="w-[120px] text-right hidden md:table-cell">Tarih</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-10 w-10 rounded-full" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-5 w-12 ml-auto" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-5 w-24 ml-auto" /></TableCell>
                  <TableCell></TableCell>
                </TableRow>
              ))
            ) : filteredItems.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                  Arşivde analiz bulunamadı.
                </TableCell>
              </TableRow>
            ) : (
              filteredItems.map(item => (
                <TableRow key={item.id} className="group border-border/50 hover:bg-primary/5 transition-colors cursor-pointer relative">
                  <TableCell>
                    <div className="relative h-10 w-10">
                      <RadialScore score={item.aiScore || 0} size="sm" className="absolute -left-1 -top-1 transform scale-75" />
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">
                    <Link href={`/analyses/${item.id}`} className="absolute inset-0 z-10">
                      <span className="sr-only">Detayları Gör</span>
                    </Link>
                    <span className="line-clamp-1" title={item.productName}>{item.productName}</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <PlatformIcon name={item.targetPlatformName} className="h-4 w-4" />
                      {item.targetPlatformName}
                    </div>
                  </TableCell>
                  <TableCell>
                    <VerdictBadge verdict={item.verdict} label={item.verdict} />
                  </TableCell>
                  <TableCell className="text-right font-mono font-bold">
                    {item.profitMarginPercent !== null && item.profitMarginPercent !== undefined ? (
                      <span className={item.profitMarginPercent > 0 ? "text-emerald-400" : "text-red-400"}>
                        {item.profitMarginPercent > 0 ? '+' : ''}{item.profitMarginPercent.toFixed(1)}%
                      </span>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground">
                    {format(new Date(item.createdAt), 'dd MMM yyyy', { locale: tr })}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end opacity-0 group-hover:opacity-100 transition-opacity z-20 relative">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={(e) => handleDelete(item.id, e)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      <ChevronRight className="h-5 w-5 text-primary ml-1" />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        </div>
        
        {data && data.total > limit && (
          <div className="flex items-center justify-between p-4 border-t border-border/50 bg-background/50">
            <span className="text-sm text-muted-foreground">
              {page * limit + 1}–{Math.min((page + 1) * limit, data.total)} arası gösteriliyor, toplam {data.total}
            </span>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                disabled={page === 0} 
                onClick={() => setPage(p => p - 1)}
              >
                Önceki
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                disabled={(page + 1) * limit >= data.total} 
                onClick={() => setPage(p => p + 1)}
              >
                Sonraki
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Delete confirmation dialog */}
      <AlertDialog open={deleteId !== null} onOpenChange={(open) => { if (!open) setDeleteId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Analizi sil</AlertDialogTitle>
            <AlertDialogDescription>
              Bu analiz kalıcı olarak silinecek. Bu işlem geri alınamaz.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>İptal</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMut.isPending ? "Siliniyor…" : "Evet, Sil"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
