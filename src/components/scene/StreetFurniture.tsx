"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { CanvasTexture, Color, DoubleSide, InstancedMesh, Object3D, SRGBColorSpace } from "three";
import { doorWalkways } from "./DoorWalkway";
import { sidewalkHeight, stopSigns, streetBlocks, type Edge } from "@/lib/streetLayout";

function stopTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#c21b18";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = ctx.fillStyle = "#fffdf5";
  ctx.lineWidth = 8;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * Math.PI / 4;
    ctx.lineTo(128 + 119 * Math.cos(a), 128 + 119 * Math.sin(a));
  }
  ctx.closePath();
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 85px Arial, sans-serif";
  ctx.fillText("STOP", 128, 133, 196);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export default function StreetFurniture({ edges }: { edges: Edge[] }) {
  const blocks = useMemo(() => {
    const pieces = streetBlocks(edges);
    for (const p of doorWalkways()) {
      pieces.push([p.x, sidewalkHeight / 2, p.z, p.width, sidewalkHeight, p.length, "#abaea6"]);
    }
    return pieces;
  }, [edges]);
  const texture = useMemo(stopTexture, []);
  const concrete = useRef<InstancedMesh>(null);
  const faces = useRef<InstancedMesh>(null);
  const backs = useRef<InstancedMesh>(null);
  useEffect(() => () => texture.dispose(), [texture]);
  useLayoutEffect(() => {
    const obj = new Object3D();
    const color = new Color();
    blocks.forEach(([x, y, z, w, h, d, tint, rise = 0], i) => {
      obj.position.set(x, y, z);
      obj.scale.set(w, h, d);
      obj.updateMatrix();
      // The unit box spans local z = -0.5 to 0.5.
      obj.matrix.elements[9] = rise;
      concrete.current!.setMatrixAt(i, obj.matrix);
      concrete.current!.setColorAt(i, color.set(tint));
    });
    obj.scale.setScalar(1);
    stopSigns.forEach(({ x, z, yaw }, i) => {
      obj.rotation.set(0, yaw, 0);
      obj.position.set(x, 2.01, z);
      obj.translateZ(0.046);
      obj.updateMatrix();
      backs.current!.setMatrixAt(i, obj.matrix);
      obj.translateZ(0.016);
      obj.updateMatrix();
      faces.current!.setMatrixAt(i, obj.matrix);
    });
    for (const batch of [concrete.current!, faces.current!, backs.current!]) {
      batch.instanceMatrix.needsUpdate = true;
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
      batch.computeBoundingSphere();
    }
  }, [blocks]);

  return (
    <>
      <instancedMesh ref={concrete} args={[undefined, undefined, blocks.length]}>
        <boxGeometry />
        <meshStandardMaterial roughness={0.93} />
      </instancedMesh>
      <instancedMesh ref={backs} args={[undefined, undefined, stopSigns.length]}>
        <circleGeometry args={[0.445, 8, Math.PI / 8]} />
        <meshStandardMaterial color="#929b9f" side={DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={faces} args={[undefined, undefined, stopSigns.length]}>
        <circleGeometry args={[0.44, 8, Math.PI / 8]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </instancedMesh>
    </>
  );
}
