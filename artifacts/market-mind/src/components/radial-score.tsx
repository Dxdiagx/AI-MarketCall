import { cn } from "@/lib/utils";

export function RadialScore({ score, size = "md", className }: { score: number, size?: "sm" | "md" | "lg", className?: string }) {
  const normalizedScore = Math.min(100, Math.max(0, score));
  
  let color = "text-red-500";
  if (normalizedScore >= 80) color = "text-emerald-500";
  else if (normalizedScore >= 60) color = "text-blue-500";
  else if (normalizedScore >= 40) color = "text-orange-500";

  const sizeMap = {
    sm: { svg: "w-12 h-12", stroke: 3, text: "text-sm", r: 16, cx: 24, cy: 24 },
    md: { svg: "w-24 h-24", stroke: 4, text: "text-3xl", r: 36, cx: 48, cy: 48 },
    lg: { svg: "w-40 h-40", stroke: 6, text: "text-5xl", r: 64, cx: 80, cy: 80 },
  };

  const s = sizeMap[size];
  const circumference = 2 * Math.PI * s.r;
  const strokeDashoffset = circumference - (normalizedScore / 100) * circumference;

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)}>
      <svg className={cn("transform -rotate-90", s.svg)}>
        <circle
          cx={s.cx}
          cy={s.cy}
          r={s.r}
          stroke="currentColor"
          strokeWidth={s.stroke}
          fill="transparent"
          className="text-muted"
        />
        <circle
          cx={s.cx}
          cy={s.cy}
          r={s.r}
          stroke="currentColor"
          strokeWidth={s.stroke}
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className={cn("transition-all duration-1000 ease-out", color)}
          strokeLinecap="round"
        />
      </svg>
      <div className={cn("absolute font-mono font-bold tracking-tighter", color, s.text)}>
        {Math.round(normalizedScore)}
      </div>
    </div>
  );
}
