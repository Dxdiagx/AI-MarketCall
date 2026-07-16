import { AIScoreResultVerdict } from "@workspace/api-client-react";
import { Badge } from "./ui/badge";
import { cn } from "@/lib/utils";

const VERDICT_TR: Record<string, string> = {
  very_recommended: "Çok Alınır",
  recommended: "Alınır",
  risky: "Riskli",
  do_not_buy: "Kesinlikle Alma",
};

export function VerdictBadge({ verdict, label, className }: { verdict?: AIScoreResultVerdict | string | null, label?: string | null, className?: string }) {
  if (!verdict) return null;

  const v = verdict as string;
  let bgClass = "bg-muted text-muted-foreground";
  
  if (v === "very_recommended" || v === "Çok Alınır") bgClass = "bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30";
  if (v === "recommended" || v === "Alınır") bgClass = "bg-blue-500/20 text-blue-400 hover:bg-blue-500/30";
  if (v === "risky" || v === "Riskli") bgClass = "bg-orange-500/20 text-orange-400 hover:bg-orange-500/30";
  if (v === "do_not_buy" || v === "Kesinlikle Alma") bgClass = "bg-red-500/20 text-red-400 hover:bg-red-500/30";

  // Prefer Turkish translation of verdict key, then label, then raw verdict
  const displayLabel = VERDICT_TR[v] ?? (label && VERDICT_TR[label]) ?? label ?? verdict;

  return (
    <Badge variant="outline" className={cn("border-transparent uppercase tracking-wider font-bold text-[10px]", bgClass, className)}>
      {displayLabel}
    </Badge>
  );
}
