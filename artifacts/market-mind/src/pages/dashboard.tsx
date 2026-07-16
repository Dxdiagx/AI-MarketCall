import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { RadialScore } from "@/components/radial-score";
import { VerdictBadge } from "@/components/verdict-badge";
import { useGetDashboard, getGetDashboardQueryKey } from "@workspace/api-client-react";
import { LayoutDashboard, TrendingUp, AlertTriangle, Scale } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, Cell } from "recharts";
import { cn } from "@/lib/utils";

export default function Dashboard() {
  const { data: dashboard, isLoading } = useGetDashboard({
    query: { queryKey: getGetDashboardQueryKey() }
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight text-primary">Komuta Merkezi</h1>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Skeleton className="col-span-4 h-[400px] rounded-xl" />
          <Skeleton className="col-span-3 h-[400px] rounded-xl" />
        </div>
      </div>
    );
  }

  if (!dashboard) return <div className="text-destructive">Panel yüklenemedi</div>;

  const chartData = dashboard.scoreDistribution.map(d => ({
    name: d.label,
    count: d.count,
    fill: d.maxScore >= 80 ? 'hsl(142, 70%, 45%)' : 
          d.maxScore >= 60 ? 'hsl(217, 91%, 60%)' :
          d.maxScore >= 40 ? 'hsl(32, 95%, 53%)' : 'hsl(0, 84%, 60%)'
  }));

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-primary">Komuta Merkezi</h1>
          <p className="text-muted-foreground mt-1 text-sm">Gerçek zamanlı pazar istihbarat özeti</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-card hover:bg-muted/20 transition-colors border-l-4 border-l-primary">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Toplam Analiz</CardTitle>
            <LayoutDashboard className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl md:text-3xl font-mono font-bold">{dashboard.totalAnalyses}</div>
            <p className="text-xs text-muted-foreground mt-1">Değerlendirilen ürün</p>
          </CardContent>
        </Card>
        
        <Card className="bg-card hover:bg-muted/20 transition-colors border-l-4 border-l-emerald-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Önerilen</CardTitle>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl md:text-3xl font-mono font-bold text-emerald-400">{dashboard.recommendedCount}</div>
            <p className="text-xs text-muted-foreground mt-1">Onaylı ürünler</p>
          </CardContent>
        </Card>

        <Card className="bg-card hover:bg-muted/20 transition-colors border-l-4 border-l-orange-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Riskli / Alma</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl md:text-3xl font-mono font-bold text-orange-400">{dashboard.riskyCount}</div>
            <p className="text-xs text-muted-foreground mt-1">Yüksek tehlike uyarısı</p>
          </CardContent>
        </Card>

        <Card className="bg-card hover:bg-muted/20 transition-colors border-l-4 border-l-blue-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Karşılaştırma</CardTitle>
            <Scale className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl md:text-3xl font-mono font-bold">{dashboard.totalComparisons}</div>
            <p className="text-xs text-muted-foreground mt-1">Aktif karşılaştırma</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4 bg-card/50 backdrop-blur">
          <CardHeader>
            <CardTitle>AI Skor Dağılımı</CardTitle>
            <CardDescription>Tüm analizlerdeki karar sıklığı</CardDescription>
          </CardHeader>
          <CardContent className="pl-0">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}`} />
                  <RechartsTooltip 
                    cursor={{fill: 'rgba(255,255,255,0.05)'}} 
                    contentStyle={{backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px'}}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-3 bg-card/50 backdrop-blur flex flex-col">
          <CardHeader>
            <CardTitle>Son Analizler</CardTitle>
            <CardDescription>En son işlenen ürün analizleri</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto pr-2">
            <div className="space-y-4">
              {dashboard.recentAnalyses.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">Henüz analiz yok.</div>
              ) : (
                dashboard.recentAnalyses.map((analysis) => (
                  <Link href={`/analyses/${analysis.id}`} key={analysis.id}>
                    <div className="flex items-center gap-4 p-3 rounded-lg border border-border/50 bg-background/50 hover:bg-accent/10 transition-colors cursor-pointer group">
                      <RadialScore score={analysis.aiScore || 0} size="sm" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">
                          {analysis.productName}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] text-muted-foreground px-2 py-0.5 rounded bg-muted/50 border border-border">
                            {analysis.targetPlatformName}
                          </span>
                          {analysis.profitMarginPercent !== null && (
                            <span className={cn("text-xs font-mono font-bold", analysis.profitMarginPercent! > 0 ? "text-emerald-400" : "text-red-400")}>
                              {analysis.profitMarginPercent! > 0 ? '+' : ''}{analysis.profitMarginPercent}%
                            </span>
                          )}
                        </div>
                      </div>
                      <VerdictBadge verdict={analysis.verdict} label={analysis.verdict} />
                    </div>
                  </Link>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
