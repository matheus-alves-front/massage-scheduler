import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";

export default function HomePage() {
  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Painel</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>Entre com sua conta de Admin ou Profissional para acessar os módulos.</p>
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link href="/login">Ir para login</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
