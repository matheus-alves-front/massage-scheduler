import type { Metadata } from "next";
import { ServicesPageClient } from "./page.client";

export const metadata: Metadata = {
  title: "Serviços | Clínica Massoterapeuta",
  description: "Catálogo de serviços para agendamento.",
};

export default function ServicesPage() {
  return <ServicesPageClient />;
}

