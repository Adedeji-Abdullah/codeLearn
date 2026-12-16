"use client";

/**
 * App-wide React providers. Wraps every page (see app/layout.tsx).
 * Right now that's just TanStack Query's cache.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { ApiError } from "@/lib/api";

export function Providers({ children }: { children: ReactNode }) {
  // useState makes sure we create ONE QueryClient per browser tab, not one per render.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000, // data is "fresh" for 30s - avoids refetching on every click
            refetchOnWindowFocus: false,
            // Retry network blips, but not "you can't see this" (4xx) errors.
            retry: (failureCount, error) =>
              !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failureCount < 2,
          },
        },
      }),
  );

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
