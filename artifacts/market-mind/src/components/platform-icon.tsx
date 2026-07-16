export function PlatformIcon({ name, className }: { name: string; className?: string }) {
  const lower = name.toLowerCase();

  // Color map for Turkish platforms
  const colorMap: Record<string, string> = {
    trendyol: "#F27A1A",
    hepsiburada: "#FF6000",
    amazon: "#FF9900",
    n11: "#6100FF",
    pttavm: "#CC0000",
    ciceksepeti: "#E91E63",
    koctas: "#005BAC",
    carrefoursa: "#004B98",
    migros: "#E30613",
    a101: "#E31E24",
    sok: "#E30613",
    bim: "#003DA5",
  };

  const matchedKey = Object.keys(colorMap).find((k) => lower.includes(k));
  const color = matchedKey ? colorMap[matchedKey] : "#6366f1";
  const initials = name.substring(0, 2).toUpperCase();

  return (
    <div
      className={`flex items-center justify-center rounded text-[10px] font-bold text-white ${className ?? "w-6 h-6"}`}
      style={{ backgroundColor: color }}
    >
      {initials}
    </div>
  );
}
