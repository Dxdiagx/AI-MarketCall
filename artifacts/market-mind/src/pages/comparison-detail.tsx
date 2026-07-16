import { useRoute, Link } from "wouter";
import { useGetComparison, getGetComparisonQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { RadialScore } from "@/components/radial-score";
import { VerdictBadge } from "@/components/verdict-badge";
import { PlatformIcon } from "@/components/platform-icon";
import { ArrowLeft, Trophy, ListOrdered, Hash } from "lucide-react";
import { cn } from "@/lib/utils";

export default function ComparisonDetail() {
  const [, params] = useRoute("/comparisons/:id");
  const id = parseInt(params?.id || "0");

  const { data: comparison, isLoading } = useGetComparison(id, {
    query: { enabled: !!id, queryKey: getGetComparisonQueryKey(id) }
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full rounded-xl" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-48 rounded-xl" />)}
        </div>
      </div>
    );
  }

  if (!comparison) return <div className="text-center py-12 text-destructive">Karşılaştırma bulunamadı</div>;

  const winner = comparison.winnerId 
    ? comparison.analyses.find(a => a.id === comparison.winnerId)
    : null;

  const rankedMap = new Map(comparison.analyses.map(a => [a.id, a]));
  const sortedAnalyses = comparison.rankedIds.map(rid => rankedMap.get(rid)).filter(Boolean) as typeof comparison.analyses;

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-24">
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <Link href="/compare">
            <Button variant="link" className="p-0 h-auto text-muted-foreground hover:text-primary mb-2">
              <ArrowLeft className="h-4 w-4 mr-1" /> Yeni Karşılaştırma
            </Button>
          </Link>
          <h1 className="text-3xl font-bold tracking-tight text-primary flex items-center gap-3">
            <ListOrdered className="h-8 w-8" />
            {comparison.title || "Karşılaştırma Sonuçları"}
          </h1>
          <p className="text-muted-foreground font-mono text-sm">
            ID: #{comparison.id} | Öğe: {comparison.analyses.length}
          </p>
        </div>
      </div>

      {winner && (
        <Card className="bg-gradient-to-br from-emerald-900/40 to-card border-emerald-500/30 shadow-[0_0_40px_rgba(16,185,129,0.1)] relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <Trophy className="w-48 h-48 text-emerald-500" />
          </div>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-emerald-400">
              <Trophy className="h-6 w-6" /> KAZANAN ÜRÜN
            </CardTitle>
          </CardHeader>
          <CardContent className="relative z-10 flex flex-col md:flex-row items-center gap-8">
            <RadialScore score={winner.aiScore || 0} size="lg" className="drop-shadow-lg" />
            <div className="flex-1 space-y-4 text-center md:text-left">
              <div>
                <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2">{winner.productName}</h2>
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                  <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30">
                    <PlatformIcon name={winner.targetPlatformName} className="h-3 w-3 mr-1 inline-block" />
                    {winner.targetPlatformName}
                  </Badge>
                  <VerdictBadge verdict={winner.verdict} label={winner.verdict} />
                  {winner.profitMarginPercent !== null && winner.profitMarginPercent !== undefined && (
                    <Badge variant="outline" className="font-mono bg-background text-foreground border-border">
                      Marj: <span className={cn("ml-1 font-bold", winner.profitMarginPercent > 0 ? "text-emerald-400" : "text-red-400")}>%{winner.profitMarginPercent.toFixed(1)}</span>
                    </Badge>
                  )}
                </div>
              </div>
              <Link href={`/analyses/${winner.id}`}>
                <Button className="w-full md:w-auto font-bold mt-2" variant="secondary">
                  Tam Raporu Gör <ArrowLeft className="h-4 w-4 ml-2 rotate-180" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        <h3 className="text-lg font-semibold tracking-tight flex items-center gap-2">
          <Hash className="h-5 w-5 text-primary" /> Tam Sıralama
        </h3>
        
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {sortedAnalyses.map((analysis, index) => {
            const isWinner = analysis.id === comparison.winnerId;
            return (
              <Card key={analysis.id} className={cn(
                "transition-all hover:-translate-y-1 hover:shadow-lg group",
                isWinner ? "border-emerald-500/50 bg-emerald-500/5" : "bg-card/50"
              )}>
                <CardHeader className="p-4 pb-0 flex flex-row items-start justify-between">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-muted/50 border border-border/50 font-mono text-muted-foreground font-bold text-sm">
                    {index + 1}
                  </div>
                  {isWinner && <Trophy className="h-5 w-5 text-emerald-500 drop-shadow-[0_0_5px_rgba(16,185,129,0.5)]" />}
                </CardHeader>
                <CardContent className="p-4 pt-2">
                  <div className="flex justify-center mb-6">
                    <RadialScore score={analysis.aiScore || 0} size="md" className="group-hover:scale-110 transition-transform duration-500" />
                  </div>
                  
                  <div className="space-y-4 text-center">
                    <h4 className="font-semibold text-sm line-clamp-2 min-h-[2.5rem]" title={analysis.productName}>
                      {analysis.productName}
                    </h4>
                    
                    <div className="flex flex-col items-center gap-2">
                      <div className="flex items-center gap-1 text-xs text-muted-foreground bg-background px-2 py-1 rounded border border-border/50">
                        <PlatformIcon name={analysis.targetPlatformName} className="h-3 w-3" />
                        {analysis.targetPlatformName}
                      </div>
                      
                      <div className="grid grid-cols-2 w-full gap-2 text-center mt-2">
                        <div className="bg-background rounded border border-border/50 p-2 flex flex-col items-center justify-center">
                          <span className="text-[10px] text-muted-foreground uppercase tracking-widest">Marj</span>
                          <span className={cn(
                            "font-mono text-sm font-bold",
                            (analysis.profitMarginPercent || 0) > 0 ? "text-emerald-400" : "text-red-400"
                          )}>
                            %{analysis.profitMarginPercent?.toFixed(1) || 0}
                          </span>
                        </div>
                        <div className="bg-background rounded border border-border/50 p-2 flex flex-col items-center justify-center">
                          <span className="text-[10px] text-muted-foreground uppercase tracking-widest">Karar</span>
                          <VerdictBadge verdict={analysis.verdict} label={analysis.verdict} className="px-1 text-[8px] bg-transparent border-none p-0 mt-0.5" />
                        </div>
                      </div>
                    </div>

                    <Link href={`/analyses/${analysis.id}`} className="block w-full mt-4">
                      <Button variant={isWinner ? "default" : "outline"} className="w-full text-xs h-8">
                        Detayları Gör
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
