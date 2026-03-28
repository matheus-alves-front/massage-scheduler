import type { Metadata } from "next";
import { ContactPageClient } from "./page.client";

export const metadata: Metadata = {
  title: "Contato | Clínica Massoterapeuta",
  description: "Fale com a clínica via WhatsApp/Instagram.",
};

export default function ContactPage() {
  return <ContactPageClient />;
}

