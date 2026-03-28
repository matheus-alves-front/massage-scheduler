import type { Metadata } from "next";
import { Suspense } from "react";
import { env } from "@/shared/lib/env";
import { ServiceDetailsPageClient } from "./page.client";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const { slug } = params;
  try {
    const res = await fetch(`${env.apiBaseUrl}/public/services/${encodeURIComponent(slug)}`, {
      cache: "no-store",
    });
    if (!res.ok) throw new Error("not ok");
    const service = (await res.json()) as { name?: string; description?: string | null };
    return {
      title: `${service.name ?? "Serviço"} | Clínica Massoterapeuta`,
      description: service.description ?? "Detalhes do serviço.",
    };
  } catch {
    return { title: "Serviço | Clínica Massoterapeuta" };
  }
}

export default function ServiceDetailsPage() {
  return (
    <Suspense fallback={<div className="text-sm text-muted-foreground">Carregando...</div>}>
      <ServiceDetailsPageClient />
    </Suspense>
  );
}
