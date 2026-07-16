import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Search,
  FileSpreadsheet,
  ListOrdered,
  Package,
} from "lucide-react";

const navItems = [
  { href: "/", label: "Panel", shortLabel: "Panel", icon: LayoutDashboard },
  { href: "/search", label: "Ara & Analiz Et", shortLabel: "Ara", icon: Search },
  { href: "/analyses", label: "Tüm Analizler", shortLabel: "Analizler", icon: FileSpreadsheet },
  { href: "/compare", label: "Karşılaştır", shortLabel: "Karşılaştır", icon: ListOrdered },
  { href: "/products", label: "Ürünler", shortLabel: "Ürünler", icon: Package },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      {/* ── Desktop sidebar ── */}
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-border bg-sidebar">
        <div className="flex h-16 items-center px-5 border-b border-border">
          <Link
            href="/"
            className="flex items-center gap-2 text-base font-bold tracking-tight text-sidebar-primary"
          >
            <LayoutDashboard className="h-5 w-5" />
            MarketMind AI
          </Link>
        </div>

        <nav className="flex-1 space-y-0.5 p-3">
          {navItems.map((item) => {
            const isActive =
              item.href === "/" ? location === "/" : location.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                )}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border">
          <p className="px-3 text-xs font-medium text-sidebar-foreground/40">
            v0.1.0 Kokpit Sürümü
          </p>
        </div>
      </aside>

      {/* ── Content wrapper ── */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Mobile top bar */}
        <header className="flex h-14 items-center border-b border-border bg-sidebar px-4 md:hidden shrink-0">
          <Link
            href="/"
            className="flex items-center gap-2 text-base font-bold text-sidebar-primary"
          >
            <LayoutDashboard className="h-5 w-5" />
            MarketMind AI
          </Link>
        </header>

        {/* Main content — extra bottom padding for mobile nav + iOS safe area */}
        <main
          className="flex-1 overflow-y-auto p-4 md:p-8"
          style={{
            paddingBottom: "calc(5rem + env(safe-area-inset-bottom, 0px))",
          }}
        >
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>

      {/* ── Mobile bottom navigation ── */}
      <nav
        className="fixed bottom-0 inset-x-0 z-50 border-t border-border bg-sidebar/95 backdrop-blur-sm md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <div className="grid grid-cols-5 h-16">
          {navItems.map((item) => {
            const isActive =
              item.href === "/" ? location === "/" : location.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 transition-colors touch-manipulation",
                  isActive
                    ? "text-primary"
                    : "text-sidebar-foreground/45 hover:text-sidebar-foreground/70"
                )}
              >
                <item.icon
                  className={cn(
                    "h-5 w-5 transition-transform duration-150",
                    isActive && "scale-110"
                  )}
                />
                <span className="text-[9px] font-semibold tracking-wide leading-none">
                  {item.shortLabel}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
