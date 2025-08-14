"use client";
import { useEffect, useRef, useState } from "react";

const ROWS = 5;
const COLS = 10;
const SEAT_SIZE = 40;
const SEAT_GAP = 10;

export default function KonvaSeatMapCDN() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<{ row: number; col: number } | null>(
    null
  );
  const [konvaLoaded, setKonvaLoaded] = useState(false);

  // Load Konva from CDN
  useEffect(() => {
    if (typeof window === "undefined" || (window as any).Konva) {
      setKonvaLoaded(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://unpkg.com/konva@9/konva.min.js";
    script.async = true;
    script.onload = () => setKonvaLoaded(true);
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  // Draw seat map when Konva is loaded and selected changes
  useEffect(() => {
    // @ts-ignore
    const Konva = (window as any).Konva;
    if (!konvaLoaded || !Konva || !containerRef.current) return;

    // Clean up previous stage if any
    containerRef.current.innerHTML = "";

    const stage = new Konva.Stage({
      container: containerRef.current,
      width: COLS * (SEAT_SIZE + SEAT_GAP),
      height: ROWS * (SEAT_SIZE + SEAT_GAP),
    });

    const layer = new Konva.Layer();
    stage.add(layer);

    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const isSelected =
          selected && selected.row === row && selected.col === col;
        const rect = new Konva.Rect({
          x: col * (SEAT_SIZE + SEAT_GAP),
          y: row * (SEAT_SIZE + SEAT_GAP),
          width: SEAT_SIZE,
          height: SEAT_SIZE,
          fill: isSelected ? "green" : "#ddd",
          stroke: "#333",
          strokeWidth: 2,
          cornerRadius: 8,
        });

        rect.on("click", () => {
          setSelected({ row, col });
        });

        layer.add(rect);

        const label = new Konva.Text({
          x: col * (SEAT_SIZE + SEAT_GAP) + SEAT_SIZE / 2 - 8,
          y: row * (SEAT_SIZE + SEAT_GAP) + SEAT_SIZE / 2 - 8,
          text: `${String.fromCharCode(65 + row)}${col + 1}`,
          fontSize: 14,
          fill: "#333",
        });
        layer.add(label);
      }
    }

    layer.draw();

    return () => {
      stage.destroy();
    };
  }, [konvaLoaded, selected]);

  return (
    <div>
      <h2 className="text-xl font-bold mb-4">
        Select Your Seat (Konva via CDN)
      </h2>
      {!konvaLoaded && <div>Loading seat map...</div>}
      <div ref={containerRef} />
      {selected && (
        <div className="mt-4">
          Selected Seat:{" "}
          <b>
            {String.fromCharCode(65 + selected.row)}
            {selected.col + 1}
          </b>
        </div>
      )}
    </div>
  );
}
