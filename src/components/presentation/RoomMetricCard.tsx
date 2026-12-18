"use client";

import React from "react";
import { motion } from "framer-motion";
import type { RoomMetric } from "./presentation.types";

export function RoomMetricCard({ metric }: { metric: RoomMetric }) {
  return (
    <div className="space-y-3">
      <div className="text-[11px] font-semibold uppercase tracking-widest text-cyan-300">
        {metric.title}
      </div>

      {metric.kind === "daylight" && (
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between font-mono">
            <span className="text-2xl font-bold text-white">
              {metric.hoursPerDay} <span className="text-xs text-cyan-300">hrs/day</span>
            </span>
            <span className="text-xs text-slate-400">{metric.peakLux} lux peak</span>
          </div>
          <svg width="100%" height={78} viewBox="0 0 220 78">
            <polyline
              fill="rgba(0, 210, 255, 0.14)"
              stroke="#00D2FF"
              strokeWidth={2}
              points={`0,72 ${metric.hourlyCurve
                .map(
                  (v, i) =>
                    `${(i / (metric.hourlyCurve.length - 1)) * 220},${
                      72 - (v / 100) * 60
                    }`
                )
                .join(" ")} 220,72`}
            />
          </svg>
        </div>
      )}

      {metric.kind === "acoustics" && (
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between font-mono">
            <span className="text-2xl font-bold text-white">
              {metric.ambientDb} <span className="text-xs text-cyan-300">dB(A)</span>
            </span>
            <span className="text-xs text-slate-400">STC {metric.stcRating}</span>
          </div>
          <svg width="100%" height={76} viewBox="0 0 220 76">
            {metric.waveform.map((v, i) => {
              const bh = Math.max(8, (v / 55) * 58);
              return (
                <motion.rect
                  key={i}
                  x={i * 18 + 4}
                  y={(76 - bh) / 2}
                  width={10}
                  rx={3}
                  fill="#00D2FF"
                  initial={{ height: 4 }}
                  animate={{ height: bh }}
                  transition={{ duration: 0.6, delay: i * 0.04 }}
                />
              );
            })}
          </svg>
        </div>
      )}

      {metric.kind === "airflow" && (
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between font-mono">
            <span className="text-2xl font-bold text-white">
              {metric.flowM3h} <span className="text-xs text-cyan-300">m³/h</span>
            </span>
            <span className="text-xs text-emerald-300">
              {metric.crossVentilation ? "Cross-Ventilated" : "Single-Aspect"}
            </span>
          </div>
          <svg width="100%" height={80} viewBox="0 0 220 80">
            {metric.zones.map((z, i) => {
              const barH = (z.value / 100) * 52;
              return (
                <g key={z.label} transform={`translate(${i * 54 + 12}, 0)`}>
                  <motion.rect
                    x={0}
                    width={28}
                    rx={4}
                    fill="#3B82F6"
                    initial={{ y: 60, height: 0 }}
                    animate={{ y: 60 - barH, height: barH }}
                    transition={{ duration: 0.6, delay: i * 0.08 }}
                  />
                  <text
                    x={14}
                    y={74}
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize={9}
                    fontFamily="ui-monospace, monospace"
                  >
                    {z.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {metric.kind === "kitchen_triangle" && (
        <div className="space-y-2">
          <div className="flex items-baseline justify-between font-mono">
            <span className="text-xl font-bold text-white">
              {metric.totalPerimeterFt} <span className="text-xs text-cyan-300">ft loop</span>
            </span>
            <span className="text-[11px] text-emerald-300">
              {metric.efficiencyLabel}
            </span>
          </div>
          <svg width="100%" height={98} viewBox="0 0 220 98">
            <motion.polygon
              points="110,14 34,80 186,80"
              fill="rgba(0, 210, 255, 0.12)"
              stroke="#00D2FF"
              strokeWidth={2}
              strokeDasharray="4 3"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7 }}
            />
            {[
              { x: 110, y: 14, label: "SINK" },
              { x: 34, y: 80, label: "STOVE" },
              { x: 186, y: 80, label: "FRIDGE" },
            ].map((node) => (
              <g key={node.label}>
                <circle cx={node.x} cy={node.y} r={6} fill="#00D2FF" />
                <text
                  x={node.x}
                  y={node.y + (node.y < 30 ? -9 : 14)}
                  textAnchor="middle"
                  fill="#E2E8F0"
                  fontSize={9}
                  fontFamily="ui-monospace, monospace"
                >
                  {node.label}
                </text>
              </g>
            ))}
            <text x={60} y={44} fill="#94A3B8" fontSize={9} fontFamily="monospace">
              {metric.sinkToStoveFt}&apos;
            </text>
            <text x={152} y={44} fill="#94A3B8" fontSize={9} fontFamily="monospace">
              {metric.fridgeToSinkFt}&apos;
            </text>
            <text x={110} y={74} textAnchor="middle" fill="#94A3B8" fontSize={9} fontFamily="monospace">
              {metric.stoveToFridgeFt}&apos;
            </text>
          </svg>
        </div>
      )}

      {metric.kind === "ventilation" && (
        <div className="space-y-2">
          <div className="flex items-baseline justify-between font-mono">
            <span className="text-2xl font-bold text-white">
              {metric.ach} <span className="text-xs text-cyan-300">ACH</span>
            </span>
            <span className="text-xs text-slate-400">RH {metric.humidityPercent}%</span>
          </div>
          <svg width="100%" height={76} viewBox="0 0 220 76">
            <motion.polyline
              fill="none"
              stroke="#00D2FF"
              strokeWidth={2.5}
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.8 }}
              points={metric.trend
                .map(
                  (v, i) =>
                    `${(i / (metric.trend.length - 1)) * 210 + 5},${
                      68 - (v / 10) * 56
                    }`
                )
                .join(" ")}
            />
          </svg>
        </div>
      )}

      {metric.kind === "custom" && (
        <div className="space-y-2">
          <div className="font-mono text-2xl font-bold text-white">
            {metric.primaryValue}
          </div>
          <div className="text-xs text-slate-400">{metric.subtitle}</div>
        </div>
      )}
    </div>
  );
}
