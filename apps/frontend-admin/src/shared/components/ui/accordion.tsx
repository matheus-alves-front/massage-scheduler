"use client";

import * as React from "react";
import { cn } from "@/shared/lib/utils";

export function Accordion({
  items,
}: {
  items: Array<{ title: string; content: React.ReactNode }>;
}) {
  return (
    <div className="space-y-2">
      {items.map((item) => (
        <details key={item.title} className="group rounded-lg border bg-card p-4">
          <summary className="cursor-pointer list-none font-medium">
            <span className="inline-flex items-center justify-between gap-4">
              <span>{item.title}</span>
              <span
                className={cn(
                  "text-muted-foreground transition-transform group-open:rotate-180",
                )}
              >
                ▾
              </span>
            </span>
          </summary>
          <div className="mt-3 text-sm text-muted-foreground">{item.content}</div>
        </details>
      ))}
    </div>
  );
}

