"use client";

import dynamic from "next/dynamic";
import type { TvPortfolioData } from "@/components/InteractiveTvRuntime";

const InteractiveTvRuntime = dynamic(() => import("@/components/InteractiveTvRuntime"), {
  ssr: false,
  loading: () => <main className="smart-tv-page" aria-busy="true" />,
});

export default function InteractiveTvScene(props: TvPortfolioData) {
  return <InteractiveTvRuntime {...props} />;
}
