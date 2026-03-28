import type { Metadata } from "next";
import { PoliciesPageClient } from "./page.client";

export const metadata: Metadata = {
  title: "Políticas | Clínica Massoterapeuta",
  description: "Regras de cancelamento, reagendamento e no-show do MVP.",
};

export default function PoliciesPage() {
  return <PoliciesPageClient />;
}

