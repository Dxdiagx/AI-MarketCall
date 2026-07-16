import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/auth-context";
import { useTheme } from "@/components/theme-provider";
import {
  LayoutDashboard,
  Search,
  FileSpreadsheet,
  ListOrdered,
  Package,
  Calculator,
  Heart,
  TrendingUp,
  TableProperties,
  User,
  LogIn,
  ChevronRight,
  Crown,
  Sun,
  Moon,
} from "lucide-react";

// Desktop sidebar — all routes, grouped
const SIDEBAR_GROUPS = [
  {
    label: "Genel",
    items: [
      { href: "/", label: "Panel", icon: LayoutDashboard },
      { href: "/trends", label: "Trendler", icon: TrendingUp },
    ],
  },
  {
    label: "Analiz",
    items: [
      { href: "/search", label: "Ara & Analiz Et", icon: Search },
      { href: "/calculator", label: "Kâr Hesaplayıcı", icon: Calculator },
      { href: "/bulk", label: "Toplu Analiz", icon: TableProperties },
    ],
  },
  {
    label: "Arşiv",
    items: [
      { href: "/analyses", label: "Tüm Analizler", icon: FileSpreadsheet },
      { href: "/compare", label: "Karşılaştır", icon: ListOrdered },
      { href: "/favorites", label: "Favoriler", icon: Heart },
      { href: "/products", label: "Ürünler", icon: Package },
    ],
  },
];

// Mobile bottom bar — 5 most important
const MOBILE_NAV = [
  { href: "/", label: "Panel", icon: LayoutDashboard },
  { href: "/search", label: "Ara", icon: Search },
  { href: "/analyses", label: "Analizler", icon: FileSpreadsheet },
  { href: "/calculator", label: "Hesap", icon: Calculator },
  { href: "/favorites", label: "Favoriler", icon: Heart },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user, loading } = useAuth();
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const toggleTheme = () => setTheme(isDark ? "light" : "dark");

  const isActive = (href: string) =>
    href === "/" ? location === "/" : location.startsWith(href);

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      {/* ── Desktop sidebar ── */}
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-border bg-sidebar">
        {/* Logo */}
        <div className="flex h-16 items-center px-5 border-b border-border">
          <Link
            href="/"
            className="flex items-center gap-2 text-base font-bold tracking-tight text-sidebar-primary"
          >
            <LayoutDashboard className="h-5 w-5" />
            MarketMind AI
          </Link>
        </div>

        {/* Nav groups */}
        <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-4">
          {SIDEBAR_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-3 mb-1 text-[9px] font-bold uppercase tracking-widest text-sidebar-foreground/30">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                      isActive(item.href)
                        ? "bg-sidebar-accent text-sidebar-accent-foreground"
                        : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                    )}
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Theme toggle */}
        <div className="px-3 pt-2">
          <button
            onClick={toggleTheme}
            className="flex items-center gap-3 w-full rounded-md px-3 py-2 text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground transition-colors"
          >
            {isDark ? <Sun className="h-4 w-4 shrink-0" /> : <Moon className="h-4 w-4 shrink-0" />}
            {isDark ? "Açık Tema" : "Koyu Tema"}
          </button>
        </div>

        {/* User section */}
        <div className="p-3 border-t border-border">
          {!loading && (
            user ? (
              <Link
                href="/profile"
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors w-full",
                  isActive("/profile")
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                )}
              >
                <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                  <User className="h-3.5 w-3.5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold truncate">{user.name}</p>
                  <p className="text-[10px] text-sidebar-foreground/40 flex items-center gap-1">
                    {user.tier === "pro" ? (
                      <><Crown className="h-2.5 w-2.5 text-amber-400" /> Pro</>
                    ) : "Ücretsiz"}
                  </p>
                </div>
                <ChevronRight className="h-3.5 w-3.5 opacity-30 shrink-0" />
              </Link>
            ) : (
              <Link
                href="/login"
                className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground transition-colors w-full"
              >
                <LogIn className="h-4 w-4 shrink-0" />
                Giriş Yap / Kayıt Ol
              </Link>
            )
          )}
        </div>
      </aside>

      {/* ── Content wrapper ── */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Mobile top bar */}
        <header className="flex h-14 items-center justify-between border-b border-border bg-sidebar px-4 md:hidden shrink-0">
          <Link
            href="/"
            className="flex items-center gap-2 text-base font-bold text-sidebar-primary"
          >
            <LayoutDashboard className="h-5 w-5" />
            MarketMind AI
          </Link>
          <div className="flex items-center gap-1.5">
            <button
              onClick={toggleTheme}
              className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary hover:bg-primary/20 transition-colors"
              aria-label="Tema değiştir"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              href={user ? "/profile" : "/login"}
              className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center"
            >
              {user ? (
                <User className="h-4 w-4 text-primary" />
              ) : (
                <LogIn className="h-4 w-4 text-primary" />
              )}
            </Link>
          </div>
        </header>

        {/* Main content */}
        <main
          className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-6"
          style={{ paddingBottom: "calc(5.5rem + env(safe-area-inset-bottom, 0px))" }}
        >
          <div className="mx-auto max-w-7xl w-full min-w-0">{children}</div>
        </main>
      </div>

      {/* ── Mobile bottom navigation — floating island ── */}
      <div
        className="fixed inset-x-0 bottom-0 z-50 flex justify-center md:hidden pointer-events-none"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 10px)", paddingLeft: "16px", paddingRight: "16px" }}
      >
        <nav className="pointer-events-auto w-full max-w-sm bg-sidebar/90 backdrop-blur-xl border border-white/8 rounded-2xl shadow-[0_8px_40px_rgba(0,0,0,0.55),0_0_0_1px_rgba(255,255,255,0.04)]">
          <div className="flex items-center h-[3.75rem] px-2">
            {MOBILE_NAV.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex flex-col items-center justify-center gap-[3px] flex-1 py-2 touch-manipulation select-none"
                >
                  <div
                    className={cn(
                      "flex items-center justify-center w-9 h-7 rounded-xl transition-all duration-200",
                      active ? "bg-primary/18" : "bg-transparent"
                    )}
                  >
                    <item.icon
                      className={cn(
                        "h-[18px] w-[18px] transition-all duration-200",
                        active ? "text-primary scale-110" : "text-sidebar-foreground/40"
                      )}
                    />
                  </div>
                  <span
                    className={cn(
                      "text-[9px] font-semibold tracking-wide leading-none transition-colors duration-200",
                      active ? "text-primary" : "text-sidebar-foreground/40"
                    )}
                  >
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
