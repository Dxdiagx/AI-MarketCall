import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Cell,
} from "recharts";
import { TrendingUp, TrendingDown, Minus, BarChart3, ShoppingCart, Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface TrendData {
  categories: Array<{
    name: string;
    analysisCount: number;
    avgScore: number;
    avgMarginPercent: number;
    recommendedCount: number;
    riskyCount: number;
    topPlatform: string | null;
    trend: "rising" | "stable" | "falling";
  }>;
  platformStats: Array<{
    name: string;
    analysisCount: number;
    avgScore: number;
  }>;
  summary: {
    totalAnalyses: number;
    totalCategories: number;
    globalAvgScore: number;
    topCategory: string | null;
  };
}

function useTrends() {
  return useQuery<TrendData>({
    queryKey: ["trends"],
    queryFn: async () => {
      const res = await fetch(`${import.meta.env.BASE_URL}api/trends`, { credentials: "include" });
      if (!res.ok) throw new Error("Trend verisi alınamadı");
      return res.json();
    },
    staleTime: 60_000,
  });
}

const SCORE_COLOR = (score: number) =>
  score >= 70 ? "#10b981" : score >= 50 ? "#f59e0b" : "#ef4444";

const TrendIcon = ({ trend }: { trend: "rising" | "stable" | "falling" }) => {
  if (trend === "rising") return <TrendingUp className="h-4 w-4 text-emerald-400" />;
  if (trend === "falling") return <TrendingDown className="h-4 w-4 text-destructive" />;
  return <Minus className="h-4 w-4 text-muted-foreground" />;
};

export default function TrendsPage() {
  const { data, isLoading, error } = useTrends();

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid sm:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
        <Skeleton className="h-80 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-5xl mx-auto py-20 text-center text-muted-foreground">
        <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-20" />
        <p>Trend verisi henüz yok. Önce birkaç analiz yapın.</p>
      </div>
    );
  }

  const { categories, platformStats, summary } = data;

  if (categories.length === 0) {
    return (
      <div className="max-w-5xl mx-auto py-20 text-center text-muted-foreground space-y-3">
        <BarChart3 className="h-12 w-12 mx-auto opacity-20" />
        <p className="text-lg font-medium">Henüz trend verisi yok</p>
        <p className="text-sm">Analizler tamamlandıkça kategoriler burada görünecek.</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-primary">Kategori Trendleri</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Analizlerinize göre pazar segmentlerinin performans özeti
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Toplam Analiz", value: summary.totalAnalyses, icon: BarChart3, color: "text-primary" },
          { label: "Kategori Sayısı", value: summary.totalCategories, icon: ShoppingCart, color: "text-blue-400" },
          { label: "Ortalama Skor", value: summary.globalAvgScore, icon: Star, color: "text-amber-400" },
          { label: "En İyi Kategori", value: summary.topCategory ?? "—", icon: TrendingUp, color: "text-emerald-400", small: true },
        ].map(({ label, value, icon: Icon, color, small }) => (
          <Card key={label} className="bg-card/60 border-border/50">
            <CardContent className="p-4">
              <Icon className={cn("h-5 w-5 mb-2", color)} />
              <p className={cn("font-bold", small ? "text-base leading-tight" : "text-2xl")}>{value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Category performance chart */}
      <Card className="bg-card/80 border-border/50">
        <CardHeader>
          <CardTitle className="text-base">Kategoriye Göre Ortalama AI Skoru</CardTitle>
          <CardDescription>Her kategorideki analizlerin ortalama puanı</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={categories} margin={{ top: 5, right: 10, bottom: 60, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis
                dataKey="name"
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                angle={-35}
                textAnchor="end"
                interval={0}
              />
              <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} domain={[0, 100]} />
              <Tooltip
                contentStyle={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8 }}
                labelStyle={{ color: "#cbd5e1" }}
                formatter={(v: number) => [`${v} puan`, "Ortalama Skor"]}
              />
              <Bar dataKey="avgScore" radius={[4, 4, 0, 0]}>
                {categories.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={SCORE_COLOR(entry.avgScore)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Platform stats */}
      {platformStats.length > 0 && (
        <Card className="bg-card/80 border-border/50">
          <CardHeader>
            <CardTitle className="text-base">Platform Bazında Analiz Sayısı</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={platformStats} margin={{ top: 5, right: 10, bottom: 50, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 10 }} angle={-30} textAnchor="end" interval={0} />
                <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8 }}
                  labelStyle={{ color: "#cbd5e1" }}
                />
                <Bar dataKey="analysisCount" fill="#00b4d8" radius={[4, 4, 0, 0]} name="Analiz Sayısı" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Category list table */}
      <Card className="bg-card/80 border-border/50">
        <CardHeader>
          <CardTitle className="text-base">Kategori Detayları</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {categories.map((cat) => (
              <div
                key={cat.name}
                className="flex items-center gap-4 p-3 rounded-lg bg-muted/10 hover:bg-muted/20 transition-colors"
              >
                <div className="w-32 shrink-0">
                  <p className="text-sm font-semibold truncate">{cat.name}</p>
                  <p className="text-xs text-muted-foreground">{cat.analysisCount} analiz</p>
                </div>
                <div className="flex-1 h-2 bg-muted/30 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${cat.avgScore}%`,
                      backgroundColor: SCORE_COLOR(cat.avgScore),
                    }}
                  />
                </div>
                <div className="w-12 text-right shrink-0">
                  <span className="text-sm font-bold" style={{ color: SCORE_COLOR(cat.avgScore) }}>
                    {cat.avgScore}
                  </span>
                </div>
                <div className="shrink-0">
                  <TrendIcon trend={cat.trend} />
                </div>
                <Badge variant="outline" className="text-[10px] hidden sm:inline-flex shrink-0">
                  %{cat.avgMarginPercent.toFixed(1)} kâr
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
