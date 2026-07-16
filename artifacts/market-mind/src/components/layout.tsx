import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/auth-context";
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
        </header>

        {/* Main content */}
        <main
          className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-6"
          style={{ paddingBottom: "calc(5rem + env(safe-area-inset-bottom, 0px))" }}
        >
          <div className="mx-auto max-w-7xl w-full min-w-0">{children}</div>
        </main>
      </div>

      {/* ── Mobile bottom navigation ── */}
      <nav
        className="fixed bottom-0 inset-x-0 z-50 border-t border-border bg-sidebar/95 backdrop-blur-sm md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <div className="grid grid-cols-5 h-16">
          {MOBILE_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 transition-colors touch-manipulation",
                isActive(item.href)
                  ? "text-primary"
                  : "text-sidebar-foreground/45 hover:text-sidebar-foreground/70"
              )}
            >
              <item.icon
                className={cn(
                  "h-5 w-5 transition-transform duration-150",
                  isActive(item.href) && "scale-110"
                )}
              />
              <span className="text-[9px] font-semibold tracking-wide leading-none">
                {item.label}
              </span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
