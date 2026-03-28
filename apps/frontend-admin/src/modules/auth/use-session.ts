"use client";

import { useQuery } from "@tanstack/react-query";
import { me } from "./auth.api";

export function useSession() {
  const query = useQuery({
    queryKey: ["auth", "me"],
    queryFn: me,
    retry: 0,
    staleTime: 10_000,
  });

  return query;
}

