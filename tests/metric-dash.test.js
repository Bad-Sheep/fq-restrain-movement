import { describe, expect, it, beforeEach } from "vitest";
import { SETTINGS } from "../src/constants.js";
import {
  convertMovementDistance,
  normalizeMovementUnit,
  readMovementContext,
} from "../src/movement.js";
import {
  clearDashTracking,
  grantDash,
  isDashActivity,
  readDashContext,
} from "../src/dash.js";
import { makeDistanceRule } from "../src/rules/distance.js";

const UNITS = {
  ft: { conversion: 1, abbreviation: "ft" },
  m: { conversion: 10 / 3, abbreviation: "m" },
};

function movementDeps(sceneUnit = "m") {
  return {
    getActionConfig: () => undefined,
    getActionIds: () => ["walk"],
    getMovementTypeConfig: (action) => action === "walk" ? { label: "Speed" } : undefined,
    getMovementUnitConfig: (unit) => UNITS[unit],
    getMovementUnitIds: () => Object.keys(UNITS),
    getSceneUnit: () => sceneUnit,
    localize: (value) => value,
  };
}

describe("metric movement", () => {
  it("recognises common metric Scene unit aliases", () => {
    expect(normalizeMovementUnit("meters", movementDeps())).toBe("m");
    expect(normalizeMovementUnit("m", movementDeps())).toBe("m");
  });

  it("uses the dnd5e 5 ft = 1.5 m conversion", () => {
    expect(convertMovementDistance(30, "ft", "m", movementDeps())).toBe(9);
  });

  it("keeps a 7.5 m Actor speed at 7.5 m on a metric Scene", () => {
    const token = {
      actor: { system: { attributes: { movement: { walk: 7.5, units: "m" } } } },
    };
    expect(readMovementContext(token, {}, movementDeps()).speed).toBe(7.5);
  });

  it("converts a 30 ft Actor speed to 9 m on a metric Scene", () => {
    const token = {
      actor: { system: { attributes: { movement: { walk: 30, units: "ft" } } } },
    };
    expect(readMovementContext(token, {}, movementDeps()).speed).toBe(9);
  });
});

function distanceContext(cost, dashCount = 0) {
  return {
    inCombat: true,
    isYourTurn: true,
    movementAction: "walk",
    dashCount,
    speed: 7.5,
    speedByAction: { walk: 7.5 },
    actionLabels: { walk: "Speed" },
    movementUnit: "m",
    movementUnitLabel: "m",
    from: { x: 0, y: 0 },
    to: { x: 1, y: 1 },
    grid: { isGridless: false, measurePath: () => ({ cost }) },
  };
}

describe("Dash movement budget", () => {
  const rule = makeDistanceRule({
    getSetting: (key) => key === SETTINGS.distanceEnabled,
  });

  it("caps normal movement at 7.5 m", () => {
    expect(rule.evaluate(distanceContext(7.5)).allowed).toBe(true);
    expect(rule.evaluate(distanceContext(9)).allowed).toBe(false);
  });

  it("allows 15 m after one Dash", () => {
    expect(rule.evaluate(distanceContext(15, 1)).allowed).toBe(true);
    expect(rule.evaluate(distanceContext(16.5, 1)).allowed).toBe(false);
  });

  it("allows 22.5 m after action Dash plus bonus-action Dash", () => {
    expect(rule.evaluate(distanceContext(22.5, 2)).allowed).toBe(true);
    expect(rule.evaluate(distanceContext(24, 2)).allowed).toBe(false);
  });
});

describe("Dash tracking", () => {
  beforeEach(() => clearDashTracking());

  it("detects the 2024 Cunning Action Dash Activity but not Hide", () => {
    expect(isDashActivity({
      name: "Dash",
      activation: { type: "bonus" },
      item: { system: { identifier: "cunning-action" } },
    })).toBe(true);

    expect(isDashActivity({
      name: "Hide",
      activation: { type: "bonus" },
      item: { system: { identifier: "cunning-action" } },
    })).toBe(false);
  });

  it("tracks action and bonus-action Dash separately within one turn", () => {
    const token = {
      id: "t1",
      actor: { id: "a1", isOwner: true, items: [] },
      getFlag: () => null,
      setFlag: () => Promise.resolve(),
    };
    const combat = {
      id: "c1",
      started: true,
      round: 1,
      turn: 0,
      combatant: { id: "cb1", tokenId: "t1", token },
    };
    const deps = {
      getCombat: () => combat,
      getSetting: (key) => key === SETTINGS.dashEnabled,
      readPersistedState: () => null,
      persistState: () => Promise.resolve(),
      emitDash: () => {},
      isGM: () => false,
      notifyInfo: () => {},
      notifyWarn: () => {},
    };

    expect(grantDash(token, "action", "dash", deps).allowed).toBe(true);
    expect(grantDash(token, "action", "dash", deps).allowed).toBe(false);
    expect(grantDash(token, "bonus", "feature", deps).allowed).toBe(true);
    expect(readDashContext(token, deps).dashCount).toBe(2);
  });
});
