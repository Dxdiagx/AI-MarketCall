import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/context/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, LogIn, UserPlus, BrainCircuit } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function LoginPage() {
  const { login, register, user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [registerForm, setRegisterForm] = useState({ email: "", name: "", password: "", confirmPassword: "" });
  const [loading, setLoading] = useState(false);

  // Already logged in
  if (user) {
    setLocation("/profile");
    return null;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(loginForm.email, loginForm.password);
      toast({ title: "Hoş geldiniz!", description: "Başarıyla giriş yaptınız." });
      setLocation("/");
    } catch (err: any) {
      toast({ title: "Giriş başarısız", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (registerForm.password !== registerForm.confirmPassword) {
      toast({ title: "Şifreler eşleşmiyor", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      await register(registerForm.email, registerForm.name, registerForm.password);
      toast({ title: "Hesap oluşturuldu!", description: "MarketMind'a hoş geldiniz." });
      setLocation("/");
    } catch (err: any) {
      toast({ title: "Kayıt başarısız", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6 animate-in fade-in duration-500">
        <div className="text-center space-y-2">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
            <BrainCircuit className="h-7 w-7 text-primary" />
          </div>
          <h1 className="text-3xl font-bold text-primary">MarketMind AI</h1>
          <p className="text-muted-foreground text-sm">Hesabınıza giriş yapın veya ücretsiz kaydolun</p>
        </div>

        <Tabs defaultValue="login" className="w-full">
          <TabsList className="grid grid-cols-2 w-full bg-muted/30">
            <TabsTrigger value="login">Giriş Yap</TabsTrigger>
            <TabsTrigger value="register">Kayıt Ol</TabsTrigger>
          </TabsList>

          <TabsContent value="login">
            <Card className="bg-card/60 border-border/50 mt-4">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Giriş Yap</CardTitle>
                <CardDescription>Email ve şifrenizle devam edin</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>Email</Label>
                    <Input
                      type="email"
                      required
                      value={loginForm.email}
                      onChange={(e) => setLoginForm((f) => ({ ...f, email: e.target.value }))}
                      placeholder="ornek@email.com"
                      className="bg-background/60"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Şifre</Label>
                    <Input
                      type="password"
                      required
                      value={loginForm.password}
                      onChange={(e) => setLoginForm((f) => ({ ...f, password: e.target.value }))}
                      placeholder="••••••••"
                      className="bg-background/60"
                    />
                  </div>
                  <Button type="submit" className="w-full font-bold" disabled={loading}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <LogIn className="h-4 w-4 mr-2" />}
                    Giriş Yap
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="register">
            <Card className="bg-card/60 border-border/50 mt-4">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Ücretsiz Hesap Oluştur</CardTitle>
                <CardDescription>Hemen başlayın, kredi kartı gerekmez</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>Ad Soyad</Label>
                    <Input
                      required
                      value={registerForm.name}
                      onChange={(e) => setRegisterForm((f) => ({ ...f, name: e.target.value }))}
                      placeholder="Ahmet Yılmaz"
                      className="bg-background/60"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Email</Label>
                    <Input
                      type="email"
                      required
                      value={registerForm.email}
                      onChange={(e) => setRegisterForm((f) => ({ ...f, email: e.target.value }))}
                      placeholder="ornek@email.com"
                      className="bg-background/60"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Şifre</Label>
                    <Input
                      type="password"
                      required
                      minLength={6}
                      value={registerForm.password}
                      onChange={(e) => setRegisterForm((f) => ({ ...f, password: e.target.value }))}
                      placeholder="En az 6 karakter"
                      className="bg-background/60"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Şifre Tekrar</Label>
                    <Input
                      type="password"
                      required
                      value={registerForm.confirmPassword}
                      onChange={(e) => setRegisterForm((f) => ({ ...f, confirmPassword: e.target.value }))}
                      placeholder="••••••••"
                      className="bg-background/60"
                    />
                  </div>
                  <Button type="submit" className="w-full font-bold" disabled={loading}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <UserPlus className="h-4 w-4 mr-2" />}
                    Kayıt Ol
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
