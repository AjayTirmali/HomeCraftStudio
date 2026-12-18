"use client";

import React from "react";
import * as THREE from "three";
import { TransformControls } from "@react-three/drei";
import type { FurnitureItem, MeasurementUnit } from "@/types/architecture";
import { fromMeters, toMeters } from "@/lib/geometry/units";
import { getCatalogItem } from "@/features/furniture/furnitureCatalog";
import { useEditorStore } from "@/store/editorStore";
import { useHouseStore } from "@/store/houseStore";

export function FurnitureModelParts({
  item,
  w,
  d,
  h,
  isSelected,
}: {
  item: FurnitureItem;
  w: number;
  d: number;
  h: number;
  isSelected: boolean;
}) {
  const cat = getCatalogItem(item.catalogId);
  const color = isSelected ? "#38BDF8" : item.color || cat.defaultColor;
  const shape = cat.shapeHint;

  if (shape === "sofa") {
    return (
      <group>
        {/* Base */}
        <mesh position={[0, h * 0.22, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h * 0.44, d]} />
          <meshStandardMaterial color={color} roughness={0.85} />
        </mesh>
        {/* Backrest */}
        <mesh position={[0, h * 0.65, -d * 0.38]} castShadow>
          <boxGeometry args={[w, h * 0.6, d * 0.22]} />
          <meshStandardMaterial color={color} roughness={0.85} />
        </mesh>
        {/* Armrests */}
        <mesh position={[-w * 0.44, h * 0.5, 0]} castShadow>
          <boxGeometry args={[w * 0.12, h * 0.45, d]} />
          <meshStandardMaterial color={color} roughness={0.85} />
        </mesh>
        <mesh position={[w * 0.44, h * 0.5, 0]} castShadow>
          <boxGeometry args={[w * 0.12, h * 0.45, d]} />
          <meshStandardMaterial color={color} roughness={0.85} />
        </mesh>
      </group>
    );
  }

  if (shape === "bed") {
    return (
      <group>
        {/* Frame */}
        <mesh position={[0, h * 0.18, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h * 0.25, d]} />
          <meshStandardMaterial color="#6B4423" roughness={0.6} />
        </mesh>
        {/* Mattress */}
        <mesh position={[0, h * 0.36, 0.04]} castShadow receiveShadow>
          <boxGeometry args={[w * 0.94, h * 0.22, d * 0.92]} />
          <meshStandardMaterial color={color} roughness={0.85} />
        </mesh>
        {/* Headboard */}
        <mesh position={[0, h * 0.55, -d * 0.46]} castShadow>
          <boxGeometry args={[w, h * 0.9, d * 0.08]} />
          <meshStandardMaterial color="#475569" roughness={0.7} />
        </mesh>
        {/* Pillows */}
        <mesh position={[-w * 0.22, h * 0.52, -d * 0.32]} castShadow>
          <boxGeometry args={[w * 0.35, h * 0.12, d * 0.18]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.9} />
        </mesh>
        <mesh position={[w * 0.22, h * 0.52, -d * 0.32]} castShadow>
          <boxGeometry args={[w * 0.35, h * 0.12, d * 0.18]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.9} />
        </mesh>
      </group>
    );
  }

  if (shape === "dining-set" || shape === "table" || shape === "desk") {
    return (
      <group>
        {/* Tabletop */}
        <mesh position={[0, h - 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, 0.06, d]} />
          <meshStandardMaterial color={color} roughness={0.45} />
        </mesh>
        {/* 4 Legs */}
        {[
          [-w * 0.44, -d * 0.42],
          [w * 0.44, -d * 0.42],
          [-w * 0.44, d * 0.42],
          [w * 0.44, d * 0.42],
        ].map(([lx, lz], idx) => (
          <mesh key={idx} position={[lx, (h - 0.06) / 2, lz]} castShadow>
            <boxGeometry args={[0.06, h - 0.06, 0.06]} />
            <meshStandardMaterial color="#334155" roughness={0.5} />
          </mesh>
        ))}
        {/* Dining chairs around dining-set */}
        {shape === "dining-set" &&
          [-w * 0.28, 0, w * 0.28].map((cx, i) => (
            <React.Fragment key={i}>
              <mesh position={[cx, 0.24, -d * 0.6]} castShadow>
                <boxGeometry args={[0.38, 0.46, 0.38]} />
                <meshStandardMaterial color="#8B5A2B" roughness={0.6} />
              </mesh>
              <mesh position={[cx, 0.24, d * 0.6]} castShadow>
                <boxGeometry args={[0.38, 0.46, 0.38]} />
                <meshStandardMaterial color="#8B5A2B" roughness={0.6} />
              </mesh>
            </React.Fragment>
          ))}
      </group>
    );
  }

  if (shape === "tv-unit") {
    return (
      <group>
        <mesh position={[0, h * 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h * 0.7, d]} />
          <meshStandardMaterial color={color} roughness={0.5} />
        </mesh>
        {/* Mounted TV above console */}
        <mesh position={[0, h + 0.48, -d * 0.2]} castShadow>
          <boxGeometry args={[w * 0.78, 0.72, 0.06]} />
          <meshStandardMaterial color="#0F172A" roughness={0.2} metalness={0.5} />
        </mesh>
      </group>
    );
  }

  if (shape === "island" || shape === "cabinet" || shape === "stove" || shape === "sink") {
    return (
      <group>
        <mesh position={[0, h * 0.46, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h * 0.92, d]} />
          <meshStandardMaterial color={color} roughness={0.4} />
        </mesh>
        {/* Countertop */}
        <mesh position={[0, h - 0.03, 0]} castShadow receiveShadow>
          <boxGeometry args={[w + 0.04, 0.05, d + 0.04]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.2} />
        </mesh>
        {shape === "stove" && (
          <mesh position={[0, h + 0.01, 0]}>
            <boxGeometry args={[w * 0.75, 0.02, d * 0.75]} />
            <meshStandardMaterial color="#0F172A" metalness={0.8} roughness={0.2} />
          </mesh>
        )}
        {shape === "sink" && (
          <mesh position={[0, h + 0.08, -d * 0.3]}>
            <cylinderGeometry args={[0.02, 0.02, 0.18, 8]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
          </mesh>
        )}
      </group>
    );
  }

  if (shape === "fridge") {
    return (
      <group>
        <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={color} metalness={0.65} roughness={0.25} />
        </mesh>
        <mesh position={[-0.04, h * 0.55, d / 2 + 0.02]}>
          <boxGeometry args={[0.02, h * 0.45, 0.03]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.9} />
        </mesh>
        <mesh position={[0.04, h * 0.55, d / 2 + 0.02]}>
          <boxGeometry args={[0.02, h * 0.45, 0.03]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.9} />
        </mesh>
      </group>
    );
  }

  if (shape === "bathtub") {
    return (
      <group>
        <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.15} />
        </mesh>
        <mesh position={[0, h - 0.04, 0]}>
          <boxGeometry args={[w * 0.84, 0.08, d * 0.78]} />
          <meshStandardMaterial color="#BAE6FD" roughness={0.1} />
        </mesh>
      </group>
    );
  }

  if (shape === "shower") {
    return (
      <group>
        <mesh position={[0, 0.04, 0]} receiveShadow>
          <boxGeometry args={[w, 0.08, d]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.3} />
        </mesh>
        <mesh position={[0, h / 2, 0]}>
          <boxGeometry args={[w, h, d]} />
          <meshPhysicalMaterial
            color="#BAE6FD"
            transparent
            opacity={0.28}
            roughness={0.05}
          />
        </mesh>
      </group>
    );
  }

  if (shape === "toilet") {
    return (
      <group>
        <mesh position={[0, h * 0.28, 0.08]} castShadow>
          <cylinderGeometry args={[w * 0.42, w * 0.34, h * 0.5, 16]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.15} />
        </mesh>
        <mesh position={[0, h * 0.62, -d * 0.28]} castShadow>
          <boxGeometry args={[w * 0.88, h * 0.55, d * 0.34]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.15} />
        </mesh>
      </group>
    );
  }

  if (shape === "lamp") {
    return (
      <group>
        <mesh position={[0, 0.03, 0]} castShadow>
          <cylinderGeometry args={[w * 0.4, w * 0.4, 0.05, 16]} />
          <meshStandardMaterial color="#334155" metalness={0.7} />
        </mesh>
        <mesh position={[0, h * 0.48, 0]} castShadow>
          <cylinderGeometry args={[0.02, 0.025, h * 0.88, 8]} />
          <meshStandardMaterial color="#475569" metalness={0.7} />
        </mesh>
        <mesh position={[0, h * 0.88, 0]}>
          <cylinderGeometry args={[w * 0.26, w * 0.42, 0.32, 16]} />
          <meshStandardMaterial
            color="#FEF3C7"
            emissive="#FDE68A"
            emissiveIntensity={0.6}
          />
        </mesh>
      </group>
    );
  }

  if (shape === "plant") {
    return (
      <group>
        <mesh position={[0, h * 0.22, 0]} castShadow>
          <cylinderGeometry args={[w * 0.34, w * 0.26, h * 0.44, 14]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.6} />
        </mesh>
        <mesh position={[0, h * 0.68, 0]} castShadow>
          <sphereGeometry args={[w * 0.48, 12, 10]} />
          <meshStandardMaterial color="#15803D" roughness={0.85} />
        </mesh>
      </group>
    );
  }

  // Wardrobe / Bookshelf / Generic
  return (
    <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial color={color} roughness={0.55} />
    </mesh>
  );
}

function InteractiveFurnitureNode({
  item,
  elevM,
  unit,
  isSelected,
  allowGizmo,
}: {
  item: FurnitureItem;
  elevM: number;
  unit: MeasurementUnit;
  isSelected: boolean;
  allowGizmo: boolean;
}) {
  const [groupObj, setGroupObj] = React.useState<THREE.Group | null>(null);
  const setSelected = useEditorStore((s) => s.setSelected);
  const transformMode = useEditorStore((s) => s.transformMode);
  const updateFurniture = useHouseStore((s) => s.updateFurniture);
  const pushSnapshot = useHouseStore((s) => s.pushSnapshot);

  const wM = toMeters(item.width, unit);
  const dM = toMeters(item.depth, unit);
  const hM = toMeters(item.height, unit);
  const xM = toMeters(item.x, unit);
  const zM = toMeters(item.y, unit);
  const yM = elevM + toMeters(item.z, unit);

  const node = (
    <group
      ref={setGroupObj}
      position={[xM, yM, zM]}
      rotation={[0, (-item.rotation * Math.PI) / 180, 0]}
      onClick={(e) => {
        e.stopPropagation();
        setSelected({ type: "furniture", id: item.id });
      }}
    >
      <FurnitureModelParts
        item={item}
        w={wM}
        d={dM}
        h={hM}
        isSelected={isSelected}
      />
    </group>
  );

  if (isSelected && allowGizmo && !item.locked && groupObj) {
    return (
      <>
        {node}
        <TransformControls
          object={groupObj}
          mode={transformMode}
          onMouseDown={() => pushSnapshot()}
          onObjectChange={() => {
            const obj = groupObj;
            if (!obj) return;
            const nextX = Number(fromMeters(obj.position.x, unit).toFixed(2));
            const nextY = Number(fromMeters(obj.position.z, unit).toFixed(2));
            const rotDeg = Number(
              (((-obj.rotation.y * 180) / Math.PI) % 360).toFixed(1)
            );
            const sx = obj.scale.x;
            const sz = obj.scale.z;
            const sy = obj.scale.y;
            updateFurniture(
              item.id,
              {
                x: nextX,
                y: nextY,
                rotation: rotDeg,
                ...(transformMode === "scale"
                  ? {
                      width: Number(Math.max(0.3, item.width * sx).toFixed(2)),
                      depth: Number(Math.max(0.3, item.depth * sz).toFixed(2)),
                      height: Number(Math.max(0.3, item.height * sy).toFixed(2)),
                    }
                  : {}),
              },
              false
            );
            if (transformMode === "scale") {
              obj.scale.set(1, 1, 1);
            }
          }}
        />
      </>
    );
  }

  return node;
}

export function FurnitureSystem({
  items,
  floorElevations,
  explodedOffsetMap,
  unit,
  allowGizmo,
}: {
  items: FurnitureItem[];
  floorElevations: Map<string, number>;
  explodedOffsetMap: Map<string, number>;
  unit: MeasurementUnit;
  allowGizmo: boolean;
}) {
  const selected = useEditorStore((s) => s.selected);
  const isolatedRoomId = useEditorStore((s) => s.isolatedRoomId);

  return (
    <group name="FurnitureSystem">
      {items.map((item) => {
        if (isolatedRoomId && item.roomId !== isolatedRoomId) return null;
        const elev =
          (floorElevations.get(item.floorId) ?? 0) +
          (explodedOffsetMap.get(item.floorId) ?? 0);
        const isSelected =
          selected?.type === "furniture" && selected.id === item.id;
        return (
          <InteractiveFurnitureNode
            key={item.id}
            item={item}
            elevM={elev}
            unit={unit}
            isSelected={isSelected}
            allowGizmo={allowGizmo}
          />
        );
      })}
    </group>
  );
}
