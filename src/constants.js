export const MODULE_ID = "fq-restrain-movement";

export const SETTINGS = {
  distanceEnabled: "distanceEnabled",
  dashEnabled: "dashEnabled",
  turnEnabled: "turnEnabled",
  gmNotRestrained: "gmNotRestrained",
  takeBackEnabled: "takeBackEnabled",
  takeBackGraceSeconds: "takeBackGraceSeconds",
};

export const FLAGS = {
  exempt: "exempt",
  distanceLimit: "distanceLimit",
  dashState: "dashState",
};

export const HOOK_EVALUATE = "fq-restrain-movement.evaluate";
export const HOOK_DASH = "fq-restrain-movement.dash";

export const DEFAULT_MOVEMENT_ACTION = "walk";
export const WALK_FALLBACK_ACTIONS = ["walk", "jump"];

export const KEYBINDINGS = {
  bypass: "bypass",
  dash: "dash",
  cunningDash: "cunningDash",
};

export const RULE_IDS = {
  lock: "lock",
  turn: "turn",
  takeBack: "take-back",
  distance: "distance",
};

export const PRECEDENCE = ["lock", "turn", "take-back", "distance"];
