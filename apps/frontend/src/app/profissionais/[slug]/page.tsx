import type { Metadata } from "next";
import { env } from "@/shared/lib/env";
import { ProfessionalDetailsPageClient } from "./page.client";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const { slug } = params;
  try {
    const res = await fetch(`${env.apiBaseUrl}/public/professionals/${encodeURIComponent(slug)}`, {
      cache: "no-store",
    });
    if (!res.ok) throw new Error("not ok");
    const p = (await res.json()) as { name?: string; bio?: string | null };
    return {
      title: `${p.name ?? "Profissional"} | Clínica Massoterapeuta`,
      description: p.bio ?? "Perfil do profissional.",
    };
  } catch {
    return { title: "Profissional | Clínica Massoterapeuta" };
  }
}

export default function ProfessionalDetailsPage() {
  return <ProfessionalDetailsPageClient />;
}

