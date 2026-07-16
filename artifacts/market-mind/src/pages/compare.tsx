import { useState } from "react";
import { useLocation } from "wouter";
import { useGetRecentAnalyses, getGetRecentAnalysesQueryKey, useCreateComparison } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { RadialScore } from "@/components/radial-score";
import { PlatformIcon } from "@/components/platform-icon";
import { ListOrdered, Loader2, Search, ArrowRight } from "lucide-react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { useToast } from "@/hooks/use-toast";

export default function Compare() {
  const [, setLocation] = useLocation();
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [title, setTitle] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();

  const { data: recent, isLoading } = useGetRecentAnalyses(
    { limit: 50 }, 
    { query: { queryKey: getGetRecentAnalysesQueryKey({ limit: 50 }) } }
  );

  const createMut = useCreateComparison();

  const handleToggle = (id: number) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      if (next.size >= 20) {
        toast({ title: "Limit aşıldı", description: "En fazla 20 analiz aynı anda karşılaştırılabilir.", variant: "destructive" });
        return;
      }
      next.add(id);
    }
    setSelectedIds(next);
  };

  const handleCompare = () => {
    if (selectedIds.size < 2) return;
    createMut.mutate({ 
      data: { 
        analysisIds: Array.from(selectedIds),
        title: title || undefined
      } 
    }, {
      onSuccess: (res) => {
        setLocation(`/comparisons/${res.id}`);
      }
    });
  };

  const filtered = recent?.filter(a => 
    a.productName.toLowerCase().includes(searchQuery.toLowerCase()) || 
    a.targetPlatformName.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-primary flex items-center gap-3">
            <ListOrdered className="h-8 w-8" />
            Karşılaştırma Matrisi
          </h1>
          <p className="text-muted-foreground mt-1">Yan yana sıralamak için 2 ile 20 arasında geçmiş analiz seçin.</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 space-y-4">
          <Card className="bg-card/50 backdrop-blur border-primary/20">
            <div className="p-4 border-b border-border/50 flex items-center gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Son analizlerde ara..." 
                  className="pl-9 bg-background/50 h-9"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            <CardContent className="p-0 max-h-[600px] overflow-y-auto">
              {isLoading ? (
                <div className="p-8 text-center text-muted-foreground">Son analizler yükleniyor...</div>
              ) : filtered.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">Analiz bulunamadı.</div>
              ) : (
                <div className="divide-y divide-border/50">
                  {filtered.map(analysis => (
                    <label 
                      key={analysis.id} 
                      className={`flex items-center gap-4 p-4 hover:bg-primary/5 cursor-pointer transition-colors ${selectedIds.has(analysis.id) ? 'bg-primary/10' : ''}`}
                    >
                      <Checkbox 
                        checked={selectedIds.has(analysis.id)} 
                        onCheckedChange={() => handleToggle(analysis.id)}
                        className="h-5 w-5 border-primary/50 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
                      />
                      <div className="flex-1 min-w-0 flex items-center gap-4">
                        <RadialScore score={analysis.aiScore || 0} size="sm" className="scale-75 origin-left" />
                        <div>
                          <p className="font-medium text-sm text-foreground line-clamp-1">{analysis.productName}</p>
                          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <PlatformIcon name={analysis.targetPlatformName} className="h-3 w-3" />
                              {analysis.targetPlatformName}
                            </span>
                            <span>•</span>
                            <span className="font-mono">
                              {analysis.profitMarginPercent !== null && analysis.profitMarginPercent !== undefined ? (
                                <span className={analysis.profitMarginPercent > 0 ? "text-emerald-400" : "text-red-400"}>
                                  {analysis.profitMarginPercent > 0 ? '+' : ''}{analysis.profitMarginPercent.toFixed(1)}%
                                </span>
                              ) : "N/A"}
                            </span>
                            <span>•</span>
                            <span>{format(new Date(analysis.createdAt), 'd MMM', { locale: tr })}</span>
                          </div>
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-1 space-y-4">
          <Card className="bg-card sticky top-8">
            <CardHeader>
              <CardTitle>Karşılaştırmayı Başlat</CardTitle>
              <CardDescription>En az 2 analiz seçin</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">Başlık (İsteğe Bağlı)</label>
                <Input 
                  placeholder="örn. Q3 Elektronik Lansmanı" 
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="bg-background/50"
                />
              </div>

              <div className="p-4 rounded-lg bg-muted/20 border border-border/50 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Seçilen öğeler</span>
                  <span className="font-mono font-bold text-primary">{selectedIds.size} / 20</span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div 
                    className="h-full bg-primary transition-all" 
                    style={{ width: `${(selectedIds.size / 20) * 100}%` }}
                  />
                </div>
              </div>

              <Button 
                size="lg" 
                className="w-full font-bold" 
                disabled={selectedIds.size < 2 || createMut.isPending}
                onClick={handleCompare}
              >
                {createMut.isPending ? (
                  <Loader2 className="h-5 w-5 animate-spin mr-2" />
                ) : (
                  <>SEÇİLENLERİ KARŞILAŞTIR <ArrowRight className="ml-2 h-4 w-4" /></>
                )}
              </Button>
              
              {selectedIds.size < 2 && (
                <p className="text-xs text-center text-orange-400">
                  Karşılaştırmak için {2 - selectedIds.size} daha fazla analiz seçin
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
