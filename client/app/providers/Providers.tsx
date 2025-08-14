"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, ReactNode, useEffect } from "react";

interface ProvidersProps {
  children: ReactNode;
}

export default function Providers({ children }: ProvidersProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
          },
        },
      })
  );
  useEffect(() => {
    // Refresh every 10 minutes (600,000 ms)
    const interval = setInterval(() => {
      fetch("http://localhost:3001/auth/refresh", { credentials: "include" })
        .then((res) => {
          if (!res.ok) throw new Error("Failed to refresh token");
          return res.json();
        })
        .then((data) => {
          console.log(data);
        })
        .catch((err) => {
          console.error("Token refresh failed", err);
        });
    }, 1000 * 60 * 10);

    return () => clearInterval(interval);
  }, []);
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
