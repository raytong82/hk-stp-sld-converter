import { describe, expect, it } from "vitest";
import { convertCircuitToSld } from "@/lib/engine/converter";
import {
  computeSldLayout,
  DEFAULT_SLD_RENDER_OPTIONS,
} from "@/lib/engine/sld-layout";
import { buildStandaloneSldSvg } from "@/lib/engine/sld-svg-builder";
import { HK_STP_PRESETS } from "@/lib/presets/hk-stp-presets";

describe("sld-layout & sld-svg-builder", () => {
  it("computes non-overlapping feeder columns and valid standalone SVG for all presets", () => {
    for (const preset of HK_STP_PRESETS) {
      const converted = convertCircuitToSld(preset.schematic);
      const layout = computeSldLayout(converted, DEFAULT_SLD_RENDER_OPTIONS);

      expect(layout.width).toBeGreaterThanOrEqual(1400);
      expect(layout.height).toBeGreaterThan(700);
      expect(layout.feeders.length).toBe(preset.schematic.feeders.length);

      // Sort feeder X positions and ensure zero column collision (deltaX >= 150)
      const xs = layout.feeders.map((f) => f.x).sort((a, b) => a - b);
      for (let i = 1; i < xs.length; i++) {
        expect(xs[i] - xs[i - 1]).toBeGreaterThanOrEqual(150);
      }

      // Build standalone inline-attribute SVG
      const svg = buildStandaloneSldSvg(layout, DEFAULT_SLD_RENDER_OPTIONS);
      expect(svg.startsWith("<svg ")).toBe(true);
      expect(svg.trim().endsWith("</svg>")).toBe(true);
      expect(svg).toContain(`viewBox="0 0 ${layout.width} ${layout.height}"`);
      expect(svg).toContain(preset.schematic.metadata.plantName);
      expect(svg).toContain(preset.schematic.metadata.drawingNo);

      for (const f of preset.schematic.feeders) {
        expect(svg).toContain(f.tag);
      }

      // Verify zero Tailwind CSS classes or CSS custom properties inside exported SVG
      expect(svg).not.toMatch(/\bclass=/);
      expect(svg).not.toContain("var(--");
    }
  });
});
