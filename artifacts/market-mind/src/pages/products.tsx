import { useState } from "react";
import { Link } from "wouter";
import { useListProducts, getListProductsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, ChevronRight, Package, Box } from "lucide-react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";

export default function ProductsList() {
  const [page, setPage] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const limit = 20;

  const { data, isLoading } = useListProducts({ q: searchQuery || undefined, limit, offset: page * limit }, {
    query: { queryKey: getListProductsQueryKey({ q: searchQuery || undefined, limit, offset: page * limit }) }
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-primary flex items-center gap-3">
            <Package className="h-8 w-8" />
            Ürün Veritabanı
          </h1>
          <p className="text-muted-foreground mt-1">Taranan ve değerlendirilen tüm ürünlerin ana veritabanı.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Ad, marka veya barkoda göre ara..." 
            className="pl-9 bg-card/50"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(0);
            }}
          />
        </div>
      </div>

      <Card className="bg-card/50 backdrop-blur border-primary/10">
        <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-border/50 hover:bg-transparent">
              <TableHead className="w-[48px]"></TableHead>
              <TableHead>Ürün Adı</TableHead>
              <TableHead className="hidden sm:table-cell">Marka</TableHead>
              <TableHead className="hidden md:table-cell">Barkod</TableHead>
              <TableHead className="hidden md:table-cell">Kategori</TableHead>
              <TableHead className="text-right hidden sm:table-cell">Eklenme</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-10 w-10 rounded" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-5 w-24 ml-auto" /></TableCell>
                  <TableCell></TableCell>
                </TableRow>
              ))
            ) : data?.items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                  Veritabanında ürün bulunamadı. Önce bir tarama yapın.
                </TableCell>
              </TableRow>
            ) : (
              data?.items.map(item => (
                <TableRow key={item.id} className="group border-border/50 hover:bg-primary/5 transition-colors cursor-pointer relative">
                  <TableCell>
                    <div className="h-10 w-10 rounded bg-muted/50 flex items-center justify-center border border-border/50 overflow-hidden">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover mix-blend-multiply" />
                      ) : (
                        <Box className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">
                    <Link href={`/products/${item.id}`} className="absolute inset-0 z-10">
                      <span className="sr-only">Detayları Gör</span>
                    </Link>
                    <span className="line-clamp-1" title={item.name}>{item.name}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{item.brand || "-"}</span>
                  </TableCell>
                  <TableCell>
                    <span className="font-mono text-xs bg-background px-2 py-1 rounded border border-border/50">{item.barcode || "-"}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-muted-foreground">{item.category || "-"}</span>
                  </TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground">
                    {format(new Date(item.createdAt), 'dd MMM yyyy', { locale: tr })}
                  </TableCell>
                  <TableCell>
                    <ChevronRight className="h-5 w-5 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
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
    </div>
  );
}
