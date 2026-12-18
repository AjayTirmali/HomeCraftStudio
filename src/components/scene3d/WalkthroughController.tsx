"use client";

import React, { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { HousePlan } from "@/types/architecture";
import { fromMeters, toMeters } from "@/lib/geometry/units";
import {
  calculatePolygonBounds,
  isPointInPolygon,
  projectPointToSegment,
} from "@/lib/geometry/polygon";
import { useEditorStore } from "@/store/editorStore";

export function WalkthroughController({ plan }: { plan: HousePlan }) {
  const { get, gl } = useThree();
  const unit = plan.metadata.measurementUnit;

  const walkSpeed = useEditorStore((s) => s.walkSpeed);
  const eyeHeight = useEditorStore((s) => s.eyeHeight);
  const walkFov = useEditorStore((s) => s.walkFov);
  const headBob = useEditorStore((s) => s.headBob);
  const wallCollision = useEditorStore((s) => s.wallCollision);
  const flashlightOn = useEditorStore((s) => s.flashlightOn);
  const pointerLockEnabled = useEditorStore((s) => s.pointerLockEnabled);
  const walkTeleportPos = useEditorStore((s) => s.walkTeleportPos);
  const setWalkPlayerPose = useEditorStore((s) => s.setWalkPlayerPose);

  const keysRef = useRef<Record<string, boolean>>({});
  const yawRef = useRef(0);
  const pitchRef = useRef(-0.04);
  const draggingRef = useRef(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });
  const bobPhaseRef = useRef(0);
  const baseFloorYMRef = useRef(0);
  const lightRef = useRef<THREE.SpotLight | null>(null);
  const lightTargetRef = useRef<THREE.Object3D>(new THREE.Object3D());
  const hudTimerRef = useRef(0);

  // Initialize camera inside first room or center of plot
  useEffect(() => {
    const firstFloor = plan.floors[0];
    const firstRoom = firstFloor?.rooms[0];
    let startX = toMeters(plan.metadata.plotWidth * 0.5, unit);
    let startZ = toMeters(plan.metadata.plotLength * 0.12, unit);
    let floorElev = firstFloor ? toMeters(firstFloor.elevation, unit) : 0;

    if (firstRoom) {
      const b = calculatePolygonBounds(firstRoom.polygon2D);
      startX = toMeters(b.centerX, unit);
      startZ = toMeters(b.centerY, unit);
    }

    baseFloorYMRef.current = floorElev;
    get().camera.position.set(startX, floorElev + eyeHeight, startZ);
    yawRef.current = Math.PI;
    pitchRef.current = -0.04;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan.id]);

  // Handle Teleport Requests (Room chips / Floor switch)
  useEffect(() => {
    if (!walkTeleportPos) return;
    baseFloorYMRef.current = walkTeleportPos.y;
    get().camera.position.set(
      walkTeleportPos.x,
      walkTeleportPos.y + eyeHeight,
      walkTeleportPos.z
    );
    if (walkTeleportPos.yaw !== undefined) {
      yawRef.current = walkTeleportPos.yaw;
    }
  }, [walkTeleportPos, get, eyeHeight]);

  // Update Camera FOV dynamically
  useEffect(() => {
    const cam = get().camera;
    if (cam instanceof THREE.PerspectiveCamera) {
      cam.fov = walkFov;
      cam.updateProjectionMatrix();
    }
  }, [get, walkFov]);

  // Attach spotlight target to scene
  useEffect(() => {
    const cam = get().camera;
    const target = lightTargetRef.current;
    cam.add(target);
    target.position.set(0, 0, -5);
    return () => {
      cam.remove(target);
    };
  }, [get]);

  // Keyboard & Mouse Look listeners
  useEffect(() => {
    const dom = gl.domElement;

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "SELECT"
      ) {
        return;
      }
      keysRef.current[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    const onMouseDown = (e: MouseEvent) => {
      if (pointerLockEnabled && document.pointerLockElement !== dom) {
        dom.requestPointerLock?.();
      }
      draggingRef.current = true;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
    };
    const onMouseUp = () => {
      draggingRef.current = false;
    };
    const onMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement === dom) {
        yawRef.current -= e.movementX * 0.0028;
        pitchRef.current = Math.max(
          -1.2,
          Math.min(1.2, pitchRef.current - e.movementY * 0.0024)
        );
      } else if (draggingRef.current) {
        const dx = e.clientX - lastMouseRef.current.x;
        const dy = e.clientY - lastMouseRef.current.y;
        lastMouseRef.current = { x: e.clientX, y: e.clientY };
        yawRef.current -= dx * 0.0045;
        pitchRef.current = Math.max(
          -1.2,
          Math.min(1.2, pitchRef.current - dy * 0.0038)
        );
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    dom.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("mousemove", onMouseMove);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      dom.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("mousemove", onMouseMove);
    };
  }, [gl.domElement, pointerLockEnabled]);

  useFrame((state, rawDelta) => {
    const camera = state.camera;
    const delta = Math.min(0.05, rawDelta);
    const keys = keysRef.current;
    const cmd = useEditorStore.getState().walkCommand;

    // Turning via Q/E or virtual turn buttons
    const turnInput =
      (keys["KeyQ"] ? 1 : 0) - (keys["KeyE"] ? 1 : 0) + cmd.turn;
    if (turnInput !== 0) {
      yawRef.current += turnInput * delta * 1.9;
    }

    // Apply orientation
    const euler = new THREE.Euler(pitchRef.current, yawRef.current, 0, "YXZ");
    camera.quaternion.setFromEuler(euler);

    // Movement vector
    let fwd =
      (keys["KeyW"] || keys["ArrowUp"] ? 1 : 0) -
      (keys["KeyS"] || keys["ArrowDown"] ? 1 : 0) +
      cmd.forward;
    let strafe =
      (keys["KeyD"] || keys["ArrowRight"] ? 1 : 0) -
      (keys["KeyA"] || keys["ArrowLeft"] ? 1 : 0) +
      cmd.right;

    const sprint = keys["ShiftLeft"] || keys["ShiftRight"] ? 1.8 : 1.0;
    const crouchOffset = keys["KeyC"] ? -0.5 : 0;

    const len = Math.hypot(fwd, strafe);
    if (len > 1) {
      fwd /= len;
      strafe /= len;
    }

    const forwardVec = new THREE.Vector3(
      -Math.sin(yawRef.current),
      0,
      -Math.cos(yawRef.current)
    );
    const rightVec = new THREE.Vector3(
      Math.cos(yawRef.current),
      0,
      -Math.sin(yawRef.current)
    );

    const moveDist = walkSpeed * sprint * delta;
    const nextX =
      camera.position.x +
      (forwardVec.x * fwd + rightVec.x * strafe) * moveDist;
    const nextZ =
      camera.position.z +
      (forwardVec.z * fwd + rightVec.z * strafe) * moveDist;

    // Check door-aware wall collision on active floor height
    let canMoveX = true;
    let canMoveZ = true;
    if (wallCollision) {
      const playerFloor =
        plan.floors.reduce((best, fl) => {
          const eM = toMeters(fl.elevation, unit);
          const bestEM = toMeters(best.elevation, unit);
          return Math.abs(eM - baseFloorYMRef.current) <
            Math.abs(bestEM - baseFloorYMRef.current)
            ? fl
            : best;
        }, plan.floors[0]) ?? plan.floors[0];

      const checkBlocked = (txM: number, tzM: number): boolean => {
        const ptUnit = {
          x: fromMeters(txM, unit),
          y: fromMeters(tzM, unit),
        };
        const floorWalls = plan.walls.filter(
          (w) => w.floorId === playerFloor.id && w.visible !== false
        );
        for (const w of floorWalls) {
          const proj = projectPointToSegment(ptUnit, w.start, w.end);
          const hitDistM = toMeters(proj.distance, unit);
          const halfThickM = toMeters(w.thickness, unit) / 2 + 0.28;
          if (hitDistM < halfThickM) {
            // Check if there is a door opening at proj.t
            const wallLenM = toMeters(
              Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y),
              unit
            );
            const hasDoor = plan.doors.some((d) => {
              if (d.wallId !== w.id) return false;
              const doorHalfT =
                (toMeters(d.width, unit) * 0.5) / Math.max(0.1, wallLenM);
              return Math.abs(proj.t - d.positionAlongWall) <= doorHalfT + 0.04;
            });
            if (!hasDoor) return true;
          }
        }
        return false;
      };

      if (checkBlocked(nextX, camera.position.z)) canMoveX = false;
      if (checkBlocked(camera.position.x, nextZ)) canMoveZ = false;
    }

    if (canMoveX) camera.position.x = nextX;
    if (canMoveZ) camera.position.z = nextZ;

    // Optional manual vertical ascend/descend
    if (keys["Space"] || cmd.ascend > 0) {
      baseFloorYMRef.current += delta * 2.5;
    } else if (keys["KeyV"] || cmd.ascend < 0) {
      baseFloorYMRef.current = Math.max(0, baseFloorYMRef.current - delta * 2.5);
    }

    // Head bob
    let bobY = 0;
    if (headBob && len > 0.05) {
      bobPhaseRef.current += delta * walkSpeed * sprint * 2.4;
      bobY = Math.sin(bobPhaseRef.current) * 0.035;
    }

    const targetY = baseFloorYMRef.current + eyeHeight + crouchOffset + bobY;
    camera.position.y += (targetY - camera.position.y) * Math.min(1, delta * 12);

    // Sync Flashlight
    if (lightRef.current) {
      lightRef.current.position.copy(camera.position);
      lightRef.current.target = lightTargetRef.current;
    }

    // Throttled Mini-Map HUD sync
    hudTimerRef.current += delta;
    if (hudTimerRef.current > 0.1) {
      hudTimerRef.current = 0;
      const ux = fromMeters(camera.position.x, unit);
      const uy = fromMeters(camera.position.z, unit);
      const curFloor =
        plan.floors.reduce((best, fl) => {
          const eM = toMeters(fl.elevation, unit);
          const bestEM = toMeters(best.elevation, unit);
          return Math.abs(eM - baseFloorYMRef.current) <
            Math.abs(bestEM - baseFloorYMRef.current)
            ? fl
            : best;
        }, plan.floors[0]) ?? plan.floors[0];

      const curRoom = curFloor.rooms.find((r) =>
        isPointInPolygon({ x: ux, y: uy }, r.polygon2D)
      );

      setWalkPlayerPose({
        x: ux,
        z: uy,
        yaw: yawRef.current,
        floorName: curFloor.name,
        roomName: curRoom ? curRoom.name : "Exterior / Courtyard",
      });
    }
  });

  return (
    <>
      {flashlightOn && (
        <spotLight
          ref={lightRef}
          intensity={14}
          distance={18}
          angle={0.55}
          penumbra={0.5}
          color="#FFF7ED"
          decay={1.5}
        />
      )}
    </>
  );
}
