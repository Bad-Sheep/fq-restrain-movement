import { MODULE_ID, SETTINGS, KEYBINDINGS } from "./constants.js";
import { grantDashForCurrentTurn } from "./dash.js";

let bypassHeld = false;

export function isBypassHeld() {
  return bypassHeld;
}

export function registerSettings() {
  game.settings.register(MODULE_ID, SETTINGS.distanceEnabled, {
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    name: "FQRESTRAIN.settings.distanceEnabled.name",
    hint: "FQRESTRAIN.settings.distanceEnabled.hint",
  });

  game.settings.register(MODULE_ID, SETTINGS.dashEnabled, {
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    name: "FQRESTRAIN.settings.dashEnabled.name",
    hint: "FQRESTRAIN.settings.dashEnabled.hint",
  });

  game.settings.register(MODULE_ID, SETTINGS.turnEnabled, {
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    name: "FQRESTRAIN.settings.turnEnabled.name",
    hint: "FQRESTRAIN.settings.turnEnabled.hint",
  });

  game.settings.register(MODULE_ID, SETTINGS.gmNotRestrained, {
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    name: "FQRESTRAIN.settings.gmNotRestrained.name",
    hint: "FQRESTRAIN.settings.gmNotRestrained.hint",
  });

  game.settings.register(MODULE_ID, SETTINGS.takeBackEnabled, {
    scope: "world",
    config: true,
    type: Boolean,
    default: false,
    name: "FQRESTRAIN.settings.takeBackEnabled.name",
    hint: "FQRESTRAIN.settings.takeBackEnabled.hint",
  });

  game.settings.register(MODULE_ID, SETTINGS.takeBackGraceSeconds, {
    scope: "world",
    config: true,
    type: Number,
    default: 0,
    name: "FQRESTRAIN.settings.takeBackGraceSeconds.name",
    hint: "FQRESTRAIN.settings.takeBackGraceSeconds.hint",
  });
}

export function registerKeybindings() {
  game.keybindings.register(MODULE_ID, KEYBINDINGS.bypass, {
    name: "FQRESTRAIN.keybindings.bypass.name",
    hint: "FQRESTRAIN.keybindings.bypass.hint",
    editable: [{ key: "AltLeft" }],
    onDown: () => {
      bypassHeld = true;
    },
    onUp: () => {
      bypassHeld = false;
    },
    precedence: CONST.KEYBINDING_PRECEDENCE.NORMAL,
  });

  game.keybindings.register(MODULE_ID, KEYBINDINGS.dash, {
    name: "FQRESTRAIN.keybindings.dash.name",
    hint: "FQRESTRAIN.keybindings.dash.hint",
    editable: [],
    onDown: () => grantDashForCurrentTurn("action"),
    precedence: CONST.KEYBINDING_PRECEDENCE.NORMAL,
  });

  game.keybindings.register(MODULE_ID, KEYBINDINGS.cunningDash, {
    name: "FQRESTRAIN.keybindings.cunningDash.name",
    hint: "FQRESTRAIN.keybindings.cunningDash.hint",
    editable: [],
    onDown: () => grantDashForCurrentTurn("bonus"),
    precedence: CONST.KEYBINDING_PRECEDENCE.NORMAL,
  });
}
