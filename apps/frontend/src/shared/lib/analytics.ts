type AnalyticsEvent =
  | "cta_click"
  | "contact_click"
  | "start_booking"
  | "payment_success"
  | "payment_approved";

export function track(event: AnalyticsEvent, props?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  // MVP: stub. Hook GA4/Pixel here later.
  // eslint-disable-next-line no-console
  console.log("[analytics]", event, props ?? {});
}
