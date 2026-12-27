import { describe, expect, it } from "vitest";
import { contrastRatio, isDarkPalette, resolvePalette, THEMES } from "@/lib/themes";

const custom = {
  primary: "#b83f63",
  secondary: "#f4d5df",
  accent: "#e3b27e",
  background: "#fff9f8",
  surface: "#ffffff",
  text: "#442730",
  mutedText: "#80606a",
};

describe("Platform colors", () => {
  it.each(Object.values(THEMES))("keeps $id readable on its light and dark surfaces", (theme) => {
    for (const palette of [theme.light, theme.dark]) {
      expect(contrastRatio(palette.primary, palette.primaryText)).toBeGreaterThanOrEqual(4.5);
      for (const background of [palette.bg, palette.surface, palette.surfaceAlt]) {
        for (const foreground of [palette.text, palette.muted, palette.primary]) {
          expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  it("applies dark controls even when the selected theme is dark by default", () => {
    expect(isDarkPalette(resolvePalette("midnight-dark", false, custom))).toBe(true);
    expect(isDarkPalette(resolvePalette("soft-pink", false, custom))).toBe(false);
  });

  it("derives custom night colors without changing the saved light colors", () => {
    const light = resolvePalette("custom", false, custom);
    const night = resolvePalette("custom", true, custom);
    expect(light.primary).toBe(custom.primary);
    expect(isDarkPalette(night)).toBe(true);
    expect(contrastRatio(night.primary, night.primaryText)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(night.muted, night.surface)).toBeGreaterThanOrEqual(4.5);
    expect(resolvePalette("custom", false, custom)).toEqual(light);
  });

  it("keeps a light custom button readable on dark paper", () => {
    const palette = resolvePalette("custom", false, {
      ...custom, background: "#161616", surface: "#222222", primary: "#ededed",
    });
    expect(palette.primary).toBe("#ededed");
    expect(contrastRatio(palette.primary, palette.primaryText)).toBeGreaterThanOrEqual(4.5);
  });
});
