import { useState } from "react";
import { Link } from "wouter";
import {
  useListAnalyses,
  getListAnalysesQueryKey,
  useDeleteAnalysis,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { RadialScore } from "@/components/radial-score";
import { VerdictBadge } from "@/components/verdict-badge";
import { PlatformIcon } from "@/components/platform-icon";
import {
  Search, ChevronRight, FileSpreadsheet,
  Trash2, Download, Loader2, X,
} from "lucide-react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import type { AnalysisSummary } from "@workspace/api-client-react";

// ─── CSV export ───────────────────────────────────────────────────────────────

function downloadCSV(items: AnalysisSummary[]) {
  const BOM = "\uFEFF";
  const header = "Ürün,Platform,AI Skoru,Karar,Kâr Marjı (%),Tarih\n";
  const rows = items
    .map((item) =>
      [
        `"${(item.productName ?? "").replace(/"/g, '""')}"`,
        item.targetPlatformName,
        item.aiScore ?? "",
        item.verdict ?? "",
        item.profitMarginPercent?.toFixed(1) ?? "",
        format(new Date(item.createdAt), "dd.MM.yyyy", { locale: tr }),
      ].join(",")
    )
    .join("\n");
  const blob = new Blob([BOM + header + rows], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `marketmind-analizler-${format(new Date(), "yyyy-MM-dd")}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function AnalysesList() {
  const [page, setPage] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [deleteId, setDeleteId] = useState<number | null>(null);   // single delete
  const [bulkConfirm, setBulkConfirm] = useState(false);           // bulk delete confirm
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const limit = 20;

  const { data, isLoading } = useListAnalyses(
    { limit, offset: page * limit },
    { query: { queryKey: getListAnalysesQueryKey({ limit, offset: page * limit }) } }
  );

  const queryClient = useQueryClient();
  const deleteMut = useDeleteAnalysis();

  const filteredItems =
    data?.items.filter(
      (item) =>
        item.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.targetPlatformName.toLowerCase().includes(searchQuery.toLowerCase())
    ) ?? [];

  // ── Selection helpers ──────────────────────────────────────────────────────

  const allVisibleIds = filteredItems.map((i) => i.id);
  const allSelected =
    allVisibleIds.length > 0 &&
    allVisibleIds.every((id) => selectedIds.has(id));
  const someSelected = allVisibleIds.some((id) => selectedIds.has(id));

  function toggleAll() {
    if (allSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        allVisibleIds.forEach((id) => next.delete(id));
        return next;
      });
    } else {
      setSelectedIds((prev) => new Set([...prev, ...allVisibleIds]));
    }
  }

  function toggleOne(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  // ── Single delete ──────────────────────────────────────────────────────────

  const confirmSingleDelete = () => {
    if (deleteId === null) return;
    deleteMut.mutate(
      { analysisId: deleteId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getListAnalysesQueryKey({ limit, offset: page * limit }),
          });
          setSelectedIds((prev) => {
            const next = new Set(prev);
            next.delete(deleteId);
            return next;
          });
          setDeleteId(null);
        },
        onError: () => setDeleteId(null),
      }
    );
  };

  // ── Bulk delete ────────────────────────────────────────────────────────────

  const confirmBulkDelete = async () => {
    setBulkDeleting(true);
    const ids = [...selectedIds];
    for (const id of ids) {
      await new Promise<void>((resolve) =>
        deleteMut.mutate(
          { analysisId: id },
          { onSuccess: resolve, onError: resolve }
        )
      );
    }
    queryClient.invalidateQueries({
      queryKey: getListAnalysesQueryKey({ limit, offset: page * limit }),
    });
    setSelectedIds(new Set());
    setBulkConfirm(false);
    setBulkDeleting(false);
  };

  const selectedCount = selectedIds.size;
  const hasSelection = selectedCount > 0;

  return (
    <div className="space-y-4 animate-in fade-in duration-500">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-primary flex items-center gap-3">
            <FileSpreadsheet className="h-8 w-8" />
            Analiz Arşivi
          </h1>
          <p className="text-muted-foreground mt-1">
            Tüm geçmiş ürün analizleri ve pazar değerlendirmeleri.
          </p>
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

      {/* ── Bulk action bar (visible when ≥1 selected) ── */}
      <div
        className={cn(
          "flex items-center gap-3 px-4 py-2.5 rounded-xl border transition-all duration-200 overflow-hidden",
          hasSelection
            ? "bg-primary/8 border-primary/30 opacity-100 max-h-20"
            : "border-transparent opacity-0 max-h-0 py-0"
        )}
      >
        <span className="text-sm font-semibold text-primary flex-1">
          {selectedCount} analiz seçildi
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-foreground"
          onClick={() => setSelectedIds(new Set())}
        >
          <X className="h-4 w-4 mr-1" /> Seçimi Kaldır
        </Button>
        <Button
          size="sm"
          variant="destructive"
          className="font-semibold"
          onClick={() => setBulkConfirm(true)}
        >
          <Trash2 className="h-4 w-4 mr-1.5" /> Seçilenleri Sil
        </Button>
      </div>

      {/* ── Table ── */}
      <Card className="bg-card/50 backdrop-blur border-primary/10">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-border/50 hover:bg-transparent">
                {/* Select-all checkbox */}
                <TableHead className="w-10 pl-4">
                  <Checkbox
                    checked={allSelected}
                    data-state={
                      allSelected ? "checked" : someSelected ? "indeterminate" : "unchecked"
                    }
                    onCheckedChange={toggleAll}
                    aria-label="Tümünü seç"
                    className="border-border/60"
                  />
                </TableHead>
                <TableHead className="w-[52px]">Skor</TableHead>
                <TableHead>Ürün</TableHead>
                <TableHead className="hidden sm:table-cell">Platform</TableHead>
                <TableHead>Karar</TableHead>
                <TableHead className="text-right hidden sm:table-cell">Marj</TableHead>
                <TableHead className="hidden md:table-cell text-right">Tarih</TableHead>
                <TableHead className="w-[50px]" />
              </TableRow>
            </TableHeader>

            <TableBody>
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell className="pl-4"><Skeleton className="h-4 w-4 rounded" /></TableCell>
                    <TableCell><Skeleton className="h-10 w-10 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-5 w-12 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-20 ml-auto" /></TableCell>
                    <TableCell />
                  </TableRow>
                ))
              ) : filteredItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                    Arşivde analiz bulunamadı.
                  </TableCell>
                </TableRow>
              ) : (
                filteredItems.map((item) => {
                  const isSelected = selectedIds.has(item.id);
                  return (
                    <TableRow
                      key={item.id}
                      className={cn(
                        "group border-border/50 transition-colors cursor-pointer relative",
                        isSelected
                          ? "bg-primary/8 hover:bg-primary/12"
                          : "hover:bg-primary/5"
                      )}
                    >
                      {/* Checkbox — stops link propagation */}
                      <TableCell
                        className="pl-4 z-20 relative"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleOne(item.id);
                        }}
                      >
                        <Checkbox
                          checked={isSelected}
                          aria-label="Seç"
                          className="border-border/60"
                          tabIndex={-1}
                        />
                      </TableCell>

                      {/* Score */}
                      <TableCell>
                        <div className="relative h-10 w-10">
                          <RadialScore
                            score={item.aiScore || 0}
                            size="sm"
                            className="absolute -left-1 -top-1 transform scale-75"
                          />
                        </div>
                      </TableCell>

                      {/* Product name — full-row link */}
                      <TableCell className="font-medium">
                        <Link
                          href={`/analyses/${item.id}`}
                          className="absolute inset-0 z-10"
                          onClick={(e) => {
                            // don't navigate if clicking a checkbox cell
                            const target = e.target as HTMLElement;
                            if (target.closest('[data-checkbox-cell]')) e.preventDefault();
                          }}
                        >
                          <span className="sr-only">Detayları Gör</span>
                        </Link>
                        <span className="line-clamp-1" title={item.productName}>
                          {item.productName}
                        </span>
                      </TableCell>

                      {/* Platform */}
                      <TableCell className="hidden sm:table-cell">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <PlatformIcon name={item.targetPlatformName} className="h-4 w-4" />
                          {item.targetPlatformName}
                        </div>
                      </TableCell>

                      {/* Verdict */}
                      <TableCell>
                        <VerdictBadge verdict={item.verdict} label={item.verdict} />
                      </TableCell>

                      {/* Margin */}
                      <TableCell className="text-right font-mono font-bold hidden sm:table-cell">
                        {item.profitMarginPercent !== null &&
                        item.profitMarginPercent !== undefined ? (
                          <span
                            className={
                              item.profitMarginPercent > 0
                                ? "text-emerald-400"
                                : "text-red-400"
                            }
                          >
                            {item.profitMarginPercent > 0 ? "+" : ""}
                            {item.profitMarginPercent.toFixed(1)}%
                          </span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>

                      {/* Date */}
                      <TableCell className="text-right text-xs text-muted-foreground hidden md:table-cell">
                        {format(new Date(item.createdAt), "dd MMM yyyy", { locale: tr })}
                      </TableCell>

                      {/* Actions */}
                      <TableCell>
                        <div className="flex items-center justify-end gap-1 z-20 relative">
                          <Button
                            variant="ghost"
                            size="icon"
                            className={cn(
                              "h-8 w-8 text-muted-foreground hover:text-destructive transition-all",
                              // Always visible on mobile, hover-reveal on desktop
                              "opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                            )}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setDeleteId(item.id);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                          <ChevronRight className="h-5 w-5 text-primary/50 group-hover:text-primary transition-colors" />
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {data && data.total > limit && (
          <div className="flex items-center justify-between p-4 border-t border-border/50 bg-background/50">
            <span className="text-sm text-muted-foreground">
              {page * limit + 1}–{Math.min((page + 1) * limit, data.total)} arası,{" "}
              toplam {data.total}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
              >
                Önceki
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={(page + 1) * limit >= data.total}
                onClick={() => setPage((p) => p + 1)}
              >
                Sonraki
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* ── Single delete dialog ── */}
      <AlertDialog
        open={deleteId !== null}
        onOpenChange={(open) => { if (!open) setDeleteId(null); }}
      >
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
              onClick={confirmSingleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMut.isPending ? "Siliniyor…" : "Evet, Sil"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Bulk delete dialog ── */}
      <AlertDialog open={bulkConfirm} onOpenChange={(open) => { if (!open && !bulkDeleting) setBulkConfirm(false); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {selectedCount} analizi sil
            </AlertDialogTitle>
            <AlertDialogDescription>
              Seçili {selectedCount} analiz kalıcı olarak silinecek. Bu işlem geri alınamaz.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bulkDeleting}>İptal</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmBulkDelete}
              disabled={bulkDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {bulkDeleting ? (
                <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Siliniyor…</>
              ) : (
                `Evet, ${selectedCount} Analizi Sil`
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
