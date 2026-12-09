import { describe, expect, it } from "vitest";
import { DEFAULT_AGENTS, createInitialStudioState, presetLabel } from "../src/api/client.js";

describe("Web Studio State & 90/10 Defaults", () => {
  it("initializes Balanced 90% Charter, 12-agent roster, and grouped Waiting Cards", () => {
    const state = createInitialStudioState();
    expect(state.charter.autonomyPreset).toBe("balanced_90");
    expect(presetLabel(state.charter.autonomyPreset)).toBe("Balanced 90%");
    expect(DEFAULT_AGENTS).toHaveLength(12);
    expect(state.schedules).toHaveLength(5);
    expect(state.decisionCards.some((c) => c.category === "stalled")).toBe(true);
    expect(state.decisionCards.some((c) => c.category === "inter_agent")).toBe(true);
    expect(state.decisionCards.some((c) => c.category === "physical")).toBe(true);
  });
});
