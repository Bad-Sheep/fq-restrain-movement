import { beforeEach, describe, expect, it } from "vitest";
import { SETTINGS } from "../src/constants.js";
import { canGrantDash, clearDashTracking, grantDash } from "../src/dash.js";

function makeFixture(persisted = null) {
  const token = {
    id: "t1",
    actor: { id: "a1", isOwner: true, items: [] },
    getFlag: () => persisted,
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
    readPersistedState: () => persisted,
    persistState: () => Promise.resolve(),
    emitDash: () => {},
    isGM: () => false,
    notifyInfo: () => {},
    notifyWarn: () => {},
  };
  return { token, deps };
}

describe("Dash action economy", () => {
  beforeEach(() => clearDashTracking());

  it("blocks an action Dash if the normal action was already used", () => {
    const { token, deps } = makeFixture({
      turnKey: "c1:1:0:cb1",
      grants: [],
      usedActivations: ["action"],
    });

    expect(canGrantDash(token, "action", deps)).toEqual({
      allowed: false,
      reason: "activationAlreadyUsed",
    });
  });

  it("still allows a bonus-action Dash when only the normal action was used", () => {
    const { token, deps } = makeFixture({
      turnKey: "c1:1:0:cb1",
      grants: [],
      usedActivations: ["action"],
    });

    expect(canGrantDash(token, "bonus", deps).allowed).toBe(true);
  });

  it("records an action Dash as spent for the rest of the turn", () => {
    const { token, deps } = makeFixture();

    expect(grantDash(token, "action", "dash", deps).allowed).toBe(true);
    expect(canGrantDash(token, "action", deps)).toEqual({
      allowed: false,
      reason: "alreadyUsed",
    });
  });
});
