import { MODULE_ID, HOOK_EVALUATE, HOOK_DASH, RULE_IDS } from "./constants.js";
import { registerInterception } from "./interception.js";
import { registerSettings, registerKeybindings } from "./settings.js";
import { registerRule } from "./engine/registry.js";
import { evaluate } from "./engine/decision.js";
import { makeDistanceRule } from "./rules/distance.js";
import { makeTurnRule } from "./rules/turn.js";
import { makeTakeBackRule } from "./rules/take-back.js";
import { registerTracking } from "./tracking.js";
import { registerDashTracking, grantDash, readDashContext } from "./dash.js";
import { registerArgonIntegration } from "./integrations/argon.js";

Hooks.once("init", () => {
  console.log(`${MODULE_ID} | init FQ Restrain Movement Extended`);
  registerSettings();
  registerKeybindings();
  registerRule(makeDistanceRule());
  registerRule(makeTurnRule());
  registerRule(makeTakeBackRule());
  registerTracking();
  registerDashTracking();
  registerArgonIntegration();
  registerInterception();
});

Hooks.once("setup", () => {
  const module = game.modules.get(MODULE_ID);
  if (module) {
    module.api = {
      evaluate,
      registerRule,
      grantDash,
      readDashContext,
      HOOK_EVALUATE,
      HOOK_DASH,
      RULE_IDS,
    };
  }
});
