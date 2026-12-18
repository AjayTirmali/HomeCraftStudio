"use client";

import React from "react";
import { motion } from "framer-motion";
import type { PresentationMetadata } from "./presentation.types";

export function RadarChart({
  metrics,
  overallScore,
}: {
  metrics: PresentationMetadata["radarMetrics"];
  overallScore: number;
}) {
  const axes = [
    { key: "daylight", label: "Daylight", val: metrics.daylight },
    { key: "airflow", label: "Airflow", val: metrics.airflow },
    { key: "acoustics", label: "Acoustics", val: metrics.acoustics },
    { key: "privacy", label: "Privacy", val: metrics.privacy },
    { key: "circulation", label: "Circulation", val: metrics.circulation },
    { key: "comfort", label: "Comfort", val: metrics.comfort },
  ];

  const cx = 110;
  const cy = 105;
  const rMax = 68;

  const pointAt = (idx: number, ratio: number) => {
    const angle = (idx / axes.length) * Math.PI * 2 - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * rMax * ratio,
      y: cy + Math.sin(angle) * rMax * ratio,
    };
  };

  const polygonPoints = axes
    .map((a, i) => {
      const p = pointAt(i, a.val / 100);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <div className="flex flex-col items-center">
      <div className="mb-1 flex items-baseline gap-2">
        <span className="text-xs uppercase tracking-widest text-cyan-300">
          Architectural Index
        </span>
        <span className="font-mono text-2xl font-bold text-[#00D2FF]">
          {overallScore}
          <span className="text-xs text-slate-400">/100</span>
        </span>
      </div>

      <svg width={220} height={210} className="overflow-visible">
        {[0.25, 0.5, 0.75, 1].map((ring) => (
          <polygon
            key={ring}
            points={axes
              .map((_, i) => {
                const p = pointAt(i, ring);
                return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
              })
              .join(" ")}
            fill="none"
            stroke="rgba(0, 210, 255, 0.18)"
            strokeWidth={1}
          />
        ))}

        {axes.map((a, i) => {
          const end = pointAt(i, 1);
          const lbl = pointAt(i, 1.24);
          return (
            <g key={a.key}>
              <line
                x1={cx}
                y1={cy}
                x2={end.x}
                y2={end.y}
                stroke="rgba(59, 130, 246, 0.25)"
                strokeWidth={1}
              />
              <text
                x={lbl.x}
                y={lbl.y}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#CBD5E1"
                fontSize={10}
                fontFamily="ui-monospace, monospace"
              >
                {a.label}
              </text>
            </g>
          );
        })}

        <motion.polygon
          initial={{ opacity: 0, scale: 0.3 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          style={{ transformOrigin: `${cx}px ${cy}px` }}
          points={polygonPoints}
          fill="rgba(0, 210, 255, 0.24)"
          stroke="#00D2FF"
          strokeWidth={2}
        />

        {axes.map((a, i) => {
          const p = pointAt(i, a.val / 100);
          return (
            <circle
              key={`dot-${a.key}`}
              cx={p.x}
              cy={p.y}
              r={3.5}
              fill="#00D2FF"
              stroke="#040812"
              strokeWidth={1.5}
            />
          );
        })}
      </svg>
    </div>
  );
}
