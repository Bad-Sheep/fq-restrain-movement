import { describe, expect, it, vi } from "vitest";
import {
  extractArgonCardTitle,
  isArgonDashChatContent,
  markArgonActivationUsed,
  speakerMatchesCombatant,
} from "../src/integrations/argon.js";

const dashCard = (title = "Dash", icon = "modules/enhancedcombathud/icons/walking-boot.webp") => `
<div class="dnd5e2 chat-card item-card" data-display-challenge="">
  <section class="card-header description collapsible">
    <header class="summary">
      <img class="gold-icon" src="${icon}">
      <div class="name-stacked border">
        <span class="title">${title}</span>
        <span class="subtitle">Feature</span>
      </div>
    </header>
  </section>
</div>`;

describe("Argon Combat HUD integration", () => {
  it("extracts the special-action card title", () => {
    expect(extractArgonCardTitle(dashCard())).toBe("Dash");
  });

  it("recognises Argon's built-in Dash fallback card", () => {
    expect(isArgonDashChatContent(dashCard(), "Dash")).toBe(true);
  });

  it("supports a localized Dash label", () => {
    expect(isArgonDashChatContent(dashCard("Sprint"), "Sprint")).toBe(true);
  });

  it("does not hijack another Argon special action", () => {
    expect(isArgonDashChatContent(
      dashCard("Dodge", "modules/enhancedcombathud/icons/armor-upgrade.webp"),
      "Dash",
    )).toBe(false);
  });

  it("does not hijack an unrelated D&D5e card merely named Dash", () => {
    const content = dashCard("Dash", "icons/svg/wing.svg");
    expect(isArgonDashChatContent(content, "Dash")).toBe(false);
  });

  it("matches the current combatant by token before actor", () => {
    const combat = { combatant: { tokenId: "token-1", actorId: "actor-1" } };
    expect(speakerMatchesCombatant({ token: "token-1", actor: "other" }, combat)).toBe(true);
    expect(speakerMatchesCombatant({ token: "token-2", actor: "actor-1" }, combat)).toBe(false);
  });

  it("falls back to actor matching when no token id is available", () => {
    const combat = { combatant: { actorId: "actor-1" } };
    expect(speakerMatchesCombatant({ actor: { id: "actor-1" } }, combat)).toBe(true);
  });

  it("marks Argon's action panel as used and refreshes it", () => {
    const updateActionUse = vi.fn();
    const argon = { components: { main: [{ isActionUsed: false, updateActionUse }] } };

    expect(markArgonActivationUsed("action", argon)).toBe(true);
    expect(argon.components.main[0].isActionUsed).toBe(true);
    expect(updateActionUse).toHaveBeenCalledOnce();
  });

  it("marks the bonus-action panel for Cunning Action Dash", () => {
    const updateActionUse = vi.fn();
    const argon = {
      components: {
        main: [
          { isActionUsed: false },
          { isActionUsed: false, updateActionUse },
        ],
      },
    };

    expect(markArgonActivationUsed("bonus", argon)).toBe(true);
    expect(argon.components.main[1].isActionUsed).toBe(true);
    expect(updateActionUse).toHaveBeenCalledOnce();
  });
});
