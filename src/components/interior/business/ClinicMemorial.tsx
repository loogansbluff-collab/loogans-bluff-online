import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

const portraits = [
  ["Ma Henry", "#efbc91", "#eee9dc", "#92415b", "bun"],
  ["Uncle David", "#a96745", "#382722", "#23676b", "beard"],
  ["Fast Johnny", "#f3b27c", "#ad4928", "#b72f31", "shades"],
  ["Aunt Dot", "#814933", "#241c23", "#755695", "curls"],
  ["Buck Wheeler", "#e99965", "#69432a", "#436587", "cowboy"],
  ["Betty Lou", "#f7cda3", "#ecad43", "#ae415f", "bouffant"],
  ["Lefty Lou", "#bd7650", "#302433", "#396655", "patch"],
  ["Big Barb", "#905035", "#422724", "#b45327", "puffs"],
  ["Slim Jimbo", "#f2b187", "#c6c0ad", "#435579", "bald"],
  ["Lucky Earl", "#d69965", "#4a3026", "#1e735f", "cap"],
];

export function drawMemorial(c: CanvasRenderingContext2D) {
  const ink = "#202e36",
    paper = "#fff3d9",
    gold = "#e9bd72";
  function rect(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function oval(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    tilt = 0,
  ) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, tilt, 0, Math.PI * 2);
    c.fill();
  }
  function label(
    text: string,
    x: number,
    y: number,
    size: number,
    width: number,
    color: string,
  ) {
    c.fillStyle = color;
    c.font = "bold " + size + "px sans-serif";
    c.fillText(text, x, y, width);
  }
  c.textAlign = "center";
  c.textBaseline = "middle";
  rect(0, 0, 2400, 540, ink);
  rect(9, 9, 2382, 522, gold);
  rect(15, 15, 2370, 510, ink);
  rect(20, 20, 2360, 103, "#982c2d");
  label(
    "WARNING: SUCCESSFUL OPERATIONS NOT GUARANTEED",
    1200,
    75,
    85,
    2270,
    paper,
  );
  label(
    "Those who have passed from our failed attempts",
    1200,
    168,
    61,
    2160,
    gold,
  );
  portraits.forEach(([name, skin, hair, coat, style], i) => {
    c.save();
    c.translate(147 + 234 * i, 350);
    rect(-111, -136, 222, 300, paper);
    rect(-104, -129, 208, 232, ["#a2c8c4", "#dfb680", "#a6b7ce"][i % 3]);
    c.save();
    c.beginPath();
    c.rect(-104, -129, 208, 232);
    c.clip();
    oval(0, 116, 103, 59, coat);
    rect(-22, 35, 44, 44, skin);
    if (style === "bun") oval(0, -95, 38, 33, hair);
    if (style === "bouffant") oval(0, -36, 81, 91, hair);
    if (style === "puffs" || style === "curls")
      for (let k = 0; k < 7; k++)
        oval(
          -68 * Math.cos((k * Math.PI) / 6),
          -37 - 51 * Math.sin((k * Math.PI) / 6),
          style === "puffs" ? 36 : 26,
          30,
          hair,
        );
    oval(0, -21, 67, 72, hair);
    for (const s of [-1, 1]) oval(s * 59, 0, 13, 18, skin);
    oval(0, -6, style === "bald" ? 48 : 58, style === "bald" ? 84 : 71, skin);
    if (style !== "bald") {
      oval(-21, -64, 46, 21, hair, -0.32);
      oval(37, -59, 28, 16, hair, 0.5);
    }
    if (style === "cowboy" || style === "cap") {
      const hat = style === "cap" ? coat : "#915631";
      rect(-54, -113, 108, 45, hat);
      rect(-54, -85, 108, 10, gold);
      oval(style === "cap" ? 18 : 0, -69, style === "cap" ? 74 : 98, 11, hat);
    }
    if (style === "beard") oval(0, 41, 55, 40, hair);
    if (["bun", "shades", "curls"].includes(style)) rect(-25, -13, 50, 6, ink);
    for (const s of [-1, 1]) {
      const x = s * 25;
      oval(x, -34, 18, 4, ink, s * ((i % 3) - 1) * 0.22);
      oval(x, -9, 21, 21, ink);
      if (style === "shades" || (style === "patch" && s < 0)) {
        oval(x - 5, -15, 8, 3, "#96acbb", -0.6);
      } else {
        const r = ["bun", "curls"].includes(style) ? 16 : 19;
        oval(x, -9, r, r, "white");
        oval(x + (i % 3) * 4 - 4, -8, 7, 10, ink);
      }
      if (["cowboy", "bald", "cap"].includes(style))
        oval(s * 17, 27, 23, 9, hair, s * 0.28);
    }
    oval(0, 12, 13, 9, "#b96349");
    oval(0, 40, 17, 9, ink);
    if (i % 3 !== 1) rect(-13, 34, 26, 6, paper);
    c.restore();
    label(name, 0, 136, 34, 205, ink);
    c.restore();
  });
}

export default function ClinicMemorial() {
  const map = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 2400;
    canvas.height = 540;
    drawMemorial(canvas.getContext("2d")!);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh position={[-4.81, 2.86, 0]} rotation={[0, Math.PI / 2, 0]}>
      <planeGeometry args={[9.2, 2.07]} />
      <meshBasicMaterial map={map} toneMapped={false} />
    </mesh>
  );
}
