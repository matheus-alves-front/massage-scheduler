import { apiFetch } from "@/shared/lib/http";

export type Review = {
  id: string;
  bookingId: string;
  professionalId: string;
  rating: number;
  comment: string | null;
  createdAt: string;
};

export async function listReviewsByProfessionalSlug(input: { slug: string; page?: number; pageSize?: number }) {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 20;
  return apiFetch<{ items: Review[]; total: number; page: number; pageSize: number }>(
    `/public/professionals/${encodeURIComponent(input.slug)}/reviews?page=${page}&pageSize=${pageSize}`,
  );
}

export async function getRatingSummary(slug: string) {
  return apiFetch<{ average: number; count: number }>(
    `/public/professionals/${encodeURIComponent(slug)}/rating-summary`,
  );
}

export async function createReview(input: { token: string; bookingId: string; rating: number; comment?: string }) {
  return apiFetch(`/client/reviews`, {
    method: "POST",
    headers: { Authorization: `Bearer ${input.token}` },
    json: { bookingId: input.bookingId, rating: input.rating, comment: input.comment },
    noAuthCookie: true,
  });
}

