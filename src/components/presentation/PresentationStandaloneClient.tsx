"use client";

import React from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import type { HousePlan } from "@/types/architecture";
import { sampleHousePlan } from "./sampleHousePlan";

const PresentationMode = dynamic(
  () => import("./PresentationMode").then((m) => m.PresentationMode),
  { ssr: false }
);

export function PresentationStandaloneClient({
  projectPlan,
}: {
  projectPlan: HousePlan | null;
}) {
  const router = useRouter();
  return (
    <div className="h-screen w-screen overflow-hidden bg-[#040812]">
      <PresentationMode
        housePlan={projectPlan ?? sampleHousePlan}
        onExit={() => router.push("/dashboard")}
      />
    </div>
  );
}
