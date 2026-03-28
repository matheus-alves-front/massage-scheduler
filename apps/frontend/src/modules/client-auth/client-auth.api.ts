import { apiFetch } from "@/shared/lib/http";

export async function requestMagicLink(email: string) {
  return apiFetch(`/public/client/magic-link`, {
    method: "POST",
    json: { email },
  });
}

