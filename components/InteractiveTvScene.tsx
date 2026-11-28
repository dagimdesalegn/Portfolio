"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import type { TvPortfolioData } from "@/components/InteractiveTvRuntime";

const InteractiveTvRuntime = dynamic(() => import("@/components/InteractiveTvRuntime"), {
  ssr: false,
  loading: () => <div className="smart-tv-stage" aria-busy="true" />,
});

export default function InteractiveTvScene({ children, ...props }: TvPortfolioData & { children?: ReactNode }) {
  return (
    <main id="top" className="smart-tv-page portfolio-story" aria-label="Interactive television and portfolio">
      <InteractiveTvRuntime {...props} />
      {children}
    </main>
  );
}
