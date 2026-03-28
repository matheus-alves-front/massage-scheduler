import type { MetadataRoute } from "next";
import { env } from "@/shared/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    "",
    "/servicos",
    "/profissionais",
    "/agendar",
    "/faq",
    "/contato",
    "/sobre",
    "/politicas",
    "/parceiros",
    "/meus-agendamentos",
  ];

  const now = new Date();

  return routes.map((path) => ({
    url: `${env.siteUrl}${path}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: path === "" ? 1 : 0.7,
  }));
}

