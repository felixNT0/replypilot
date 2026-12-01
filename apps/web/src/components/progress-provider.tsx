"use client";

import { AppProgressProvider as BProgressProvider } from "@bprogress/next";
import { useTheme } from "next-themes";

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const { resolvedTheme } = useTheme();
  return (
    <BProgressProvider
      height="3px"
      color={resolvedTheme === "dark" ? "#25D366" : "#128C7E"}
      delay={200}
      stopDelay={200}
      shallowRouting
    >
      {children}
    </BProgressProvider>
  );
}
