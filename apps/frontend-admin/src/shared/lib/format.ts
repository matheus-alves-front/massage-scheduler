import { DateTime } from "luxon";

export function formatCurrencyBRL(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function formatDateTimeBR(input: string | Date, tz = "America/Sao_Paulo") {
  const dt =
    typeof input === "string"
      ? DateTime.fromISO(input, { zone: tz })
      : DateTime.fromJSDate(input, { zone: tz });
  return dt.setLocale("pt-BR").toFormat("dd/LL/yyyy 'às' HH:mm");
}

export function toIsoStartOfDay(date: string, tz = "America/Sao_Paulo") {
  return DateTime.fromFormat(date, "yyyy-LL-dd", { zone: tz }).startOf("day").toISO();
}

export function toIsoEndOfDay(date: string, tz = "America/Sao_Paulo") {
  return DateTime.fromFormat(date, "yyyy-LL-dd", { zone: tz }).endOf("day").toISO();
}

