import { useLocation } from "wouter";
import { useAuth } from "@/context/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  User,
  LogOut,
  Crown,
  Zap,
  BarChart3,
  Heart,
  FileText,
  Star,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const FREE_FEATURES = [
  "Günde 20 analiz",
  "Temel kâr hesaplama",
  "Ürün arama ve ekleme",
  "Analizleri görüntüleme",
];

const PRO_FEATURES = [
  "Sınırsız analiz",
  "Toplu CSV analiz",
  "Fiyat geçmişi grafikleri",
  "Fiyat alarm bildirimleri",
  "PDF rapor indirme",
  "Kategori trend raporları",
  "Öncelikli destek",
];

export default function ProfilePage() {
  const { user, logout, loading } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  if (!loading && !user) {
    setLocation("/login");
    return null;
  }

  if (loading || !user) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-muted-foreground text-sm">Yükleniyor...</div>
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    toast({ title: "Çıkış yapıldı" });
    setLocation("/");
  };

  const isPro = user.tier === "pro";

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-primary">Profilim</h1>
        <Button variant="outline" onClick={handleLogout} className="border-destructive/30 text-destructive hover:bg-destructive/10">
          <LogOut className="h-4 w-4 mr-2" /> Çıkış Yap
        </Button>
      </div>

      {/* User info */}
      <Card className="bg-card/80 border-primary/20 overflow-hidden">
        <div className="h-2 bg-gradient-to-r from-primary to-primary/40" />
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-primary/15 flex items-center justify-center border-2 border-primary/20 shrink-0">
              <User className="h-8 w-8 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold">{user.name}</h2>
                <Badge
                  variant="outline"
                  className={
                    isPro
                      ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                      : "bg-muted/50 text-muted-foreground"
                  }
                >
                  {isPro ? <><Crown className="h-3 w-3 mr-1" /> Pro</>  : "Ücretsiz"}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">{user.email}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Plan comparison */}
      <div className="grid sm:grid-cols-2 gap-4">
        {/* Free plan */}
        <Card className={`bg-card/60 border-border/50 ${!isPro ? "ring-2 ring-primary/30" : ""}`}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Zap className="h-4 w-4 text-primary" />
              Ücretsiz Plan
              {!isPro && <Badge className="bg-primary/15 text-primary text-[10px] ml-auto">Aktif</Badge>}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {FREE_FEATURES.map((f) => (
              <div key={f} className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                {f}
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Pro plan */}
        <Card className={`bg-card/60 border-amber-500/20 ${isPro ? "ring-2 ring-amber-500/40" : ""}`}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Crown className="h-4 w-4 text-amber-400" />
              Pro Plan
              {isPro && <Badge className="bg-amber-500/15 text-amber-400 text-[10px] ml-auto">Aktif</Badge>}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {PRO_FEATURES.map((f) => (
              <div key={f} className="flex items-center gap-2 text-sm text-muted-foreground">
                <Star className="h-3 w-3 text-amber-400 shrink-0" />
                {f}
              </div>
            ))}
            {!isPro && (
              <Button
                className="w-full mt-4 bg-amber-500 hover:bg-amber-600 text-black font-bold"
                onClick={() => toast({ title: "Yakında!", description: "Pro plan ödeme sistemi çok yakında aktif olacak." })}
              >
                <Crown className="h-4 w-4 mr-2" /> Pro'ya Geç
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick links */}
      <Card className="bg-muted/5 border-border/30">
        <CardContent className="p-4">
          <div className="grid grid-cols-3 gap-3">
            {[
              { icon: BarChart3, label: "Analizlerim", href: "/analyses" },
              { icon: Heart, label: "Favorilerim", href: "/favorites" },
              { icon: FileText, label: "Toplu Analiz", href: "/bulk" },
            ].map(({ icon: Icon, label, href }) => (
              <Button
                key={href}
                variant="outline"
                className="flex-col h-16 gap-1 border-border/50 hover:border-primary/50 hover:bg-primary/5"
                onClick={() => setLocation(href)}
              >
                <Icon className="h-5 w-5 text-primary" />
                <span className="text-xs">{label}</span>
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
