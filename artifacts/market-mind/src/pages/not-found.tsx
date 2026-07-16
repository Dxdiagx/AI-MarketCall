import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] text-center space-y-4">
      <h1 className="text-8xl font-bold tracking-tighter text-primary/20">404</h1>
      <h2 className="text-2xl font-semibold">Sayfa Bulunamadı</h2>
      <p className="text-muted-foreground max-w-md">
        İstenen kaynak bulunamadı. Sayfa taşınmış veya silinmiş olabilir.
      </p>
      <Link href="/">
        <Button className="mt-4">Panele Dön</Button>
      </Link>
    </div>
  );
}
