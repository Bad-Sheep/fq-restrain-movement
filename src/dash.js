import { FLAGS, HOOK_DASH, MODULE_ID, SETTINGS } from "./constants.js";

const DASH_NAMES = new Set(["dash", "sprint", "spurt"]);
const CUNNING_IDENTIFIERS = new Set(["cunning-action"]);

let turnKey = null;
let grantsByToken = new Map();

function defaultDeps() {
  return {
    getCombat: () => game.combat,
    getSetting: (key) => game.settings.get(MODULE_ID, key),
    notifyInfo: (key, data = {}) => ui.notifications.info(game.i18n.format(key, data)),
    notifyWarn: (key, data = {}) => ui.notifications.warn(game.i18n.format(key, data)),
    isGM: () => Boolean(game.user?.isGM),
    readPersistedState: (tokenDocument) => tokenDocument?.getFlag?.(MODULE_ID, FLAGS.dashState),
    persistState: (tokenDocument, state) => tokenDocument?.setFlag?.(MODULE_ID, FLAGS.dashState, state),
    emitDash: (tokenDocument, grant) => Hooks.callAll(HOOK_DASH, tokenDocument, grant),
  };
}

function normalizeName(value) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleLowerCase();
}

function combatTurnKey(combat) {
  if (!combat?.started || !combat?.combatant) return null;
  return `${combat.id ?? "combat"}:${combat.round ?? 0}:${combat.turn ?? 0}:${combat.combatant.id ?? "combatant"}`;
}

function syncTurn(combat) {
  const next = combatTurnKey(combat);
  if (next !== turnKey) {
    turnKey = next;
    grantsByToken = new Map();
  }
  return next;
}

function combatantToken(combat) {
  return combat?.combatant?.token ?? null;
}

function tokenId(tokenDocument) {
  return tokenDocument?.id ?? tokenDocument?._id ?? null;
}

function combatantTokenId(combat) {
  return combat?.combatant?.tokenId ?? tokenId(combatantToken(combat));
}

function grantsForToken(tokenDocument, deps) {
  const id = tokenId(tokenDocument);
  const local = grantsByToken.get(id);
  if (local) return local;

  const persisted = deps.readPersistedState(tokenDocument);
  if (persisted?.turnKey !== turnKey || !Array.isArray(persisted?.grants)) return [];

  const grants = persisted.grants.map((grant) => ({ ...grant }));
  grantsByToken.set(id, grants);
  return grants;
}

function sameActor(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.uuid && b.uuid && a.uuid === b.uuid) return true;
  return Boolean(a.id && b.id && a.id === b.id);
}

export function getActivityActivationType(activity) {
  return activity?.activation?.type ?? activity?.system?.activation?.type ?? null;
}

export function isDashActivity(activity) {
  if (!activity) return false;

  const activityName = normalizeName(activity.name);
  const itemName = normalizeName(activity.item?.name);
  const identifier = normalizeName(activity.item?.system?.identifier);

  if (DASH_NAMES.has(activityName)) return true;
  if (identifier === "dash" || DASH_NAMES.has(itemName)) return true;

  if (CUNNING_IDENTIFIERS.has(identifier)) {
    return DASH_NAMES.has(activityName) && getActivityActivationType(activity) === "bonus";
  }

  return false;
}

export function actorHasCunningAction(actor) {
  const items = actor?.items;
  if (!items) return false;
  const iterable = typeof items.values === "function" ? items.values() : items;
  for (const item of iterable ?? []) {
    if (CUNNING_IDENTIFIERS.has(normalizeName(item?.system?.identifier))) return true;
    if (normalizeName(item?.name) === "cunning action") return true;
  }
  return false;
}

export function readDashContext(tokenDocument, deps = {}) {
  const resolved = { ...defaultDeps(), ...deps };
  const combat = resolved.getCombat();
  if (!resolved.getSetting(SETTINGS.dashEnabled) || !syncTurn(combat)) {
    return { dashCount: 0, dashGrants: [] };
  }

  if (combatantTokenId(combat) !== tokenId(tokenDocument)) return { dashCount: 0, dashGrants: [] };

  const grants = grantsForToken(tokenDocument, resolved);
  return { dashCount: grants.length, dashGrants: grants.map((grant) => ({ ...grant })) };
}

export function canGrantDash(tokenDocument, activationType, deps = {}) {
  const resolved = { ...defaultDeps(), ...deps };
  if (!resolved.getSetting(SETTINGS.dashEnabled)) return { allowed: false, reason: "disabled" };

  const combat = resolved.getCombat();
  if (!syncTurn(combat)) return { allowed: false, reason: "notInCombat" };
  if (combatantTokenId(combat) !== tokenId(tokenDocument)) return { allowed: false, reason: "notTurn" };

  const grants = grantsForToken(tokenDocument, resolved);
  if (grants.some((grant) => grant.activationType === activationType)) {
    return { allowed: false, reason: "alreadyUsed" };
  }

  if (tokenDocument?.actor?.isOwner === false && !resolved.isGM()) {
    return { allowed: false, reason: "notOwner" };
  }

  return { allowed: true, reason: null };
}

export function grantDash(tokenDocument, activationType = "action", source = "manual", deps = {}) {
  const resolved = { ...defaultDeps(), ...deps };
  const check = canGrantDash(tokenDocument, activationType, resolved);
  if (!check.allowed) return check;

  const id = tokenId(tokenDocument);
  const grants = grantsForToken(tokenDocument, resolved);
  const grant = { activationType, source };
  grants.push(grant);
  grantsByToken.set(id, grants);

  const persisted = { turnKey, grants: grants.map((entry) => ({ ...entry })) };
  try {
    const pending = resolved.persistState(tokenDocument, persisted);
    if (pending?.catch) pending.catch((error) => console.warn(`${MODULE_ID} | Could not persist Dash state`, error));
  } catch (error) {
    console.warn(`${MODULE_ID} | Could not persist Dash state`, error);
  }
  resolved.emitDash(tokenDocument, grant);

  return { allowed: true, reason: null, dashCount: grants.length };
}

function findTurnTokenForActor(actor, combat) {
  const token = combatantToken(combat);
  if (!token) return null;
  if (sameActor(token.actor, actor)) return token;
  if (combat?.combatant?.actorId && actor?.id === combat.combatant.actorId) return token;
  return null;
}

function warnForReason(reason, deps) {
  const key = {
    disabled: "FQRESTRAIN.notifications.dashDisabled",
    notInCombat: "FQRESTRAIN.notifications.dashNotInCombat",
    notTurn: "FQRESTRAIN.notifications.dashNotTurn",
    alreadyUsed: "FQRESTRAIN.notifications.dashAlreadyUsed",
    noCunningAction: "FQRESTRAIN.notifications.cunningActionMissing",
    notOwner: "FQRESTRAIN.notifications.dashNotOwner",
    noToken: "FQRESTRAIN.notifications.dashNoToken",
  }[reason];
  if (key) deps.notifyWarn(key);
}

export function grantDashForCurrentTurn(activationType = "action", deps = {}) {
  const resolved = { ...defaultDeps(), ...deps };
  const combat = resolved.getCombat();
  syncTurn(combat);
  const token = combatantToken(combat);
  if (!token) {
    warnForReason("noToken", resolved);
    return false;
  }

  if (activationType === "bonus" && !actorHasCunningAction(token.actor)) {
    warnForReason("noCunningAction", resolved);
    return false;
  }

  const result = grantDash(token, activationType, activationType === "bonus" ? "cunning-action" : "dash", resolved);
  if (!result.allowed) {
    warnForReason(result.reason, resolved);
    return false;
  }

  resolved.notifyInfo(
    activationType === "bonus"
      ? "FQRESTRAIN.notifications.cunningDashGranted"
      : "FQRESTRAIN.notifications.dashGranted",
    { count: result.dashCount },
  );
  return true;
}

export function registerDashTracking(deps = {}) {
  const resolved = { ...defaultDeps(), ...deps };

  Hooks.on("updateCombat", () => syncTurn(resolved.getCombat()));

  Hooks.on("dnd5e.preUseActivity", (activity) => {
    if (!isDashActivity(activity)) return true;
    const activationType = getActivityActivationType(activity) === "bonus" ? "bonus" : "action";
    const token = findTurnTokenForActor(activity?.item?.actor, resolved.getCombat());
    if (!token) return true;

    const check = canGrantDash(token, activationType, resolved);
    if (check.allowed) return true;
    warnForReason(check.reason, resolved);
    return false;
  });

  Hooks.on("dnd5e.postUseActivity", (activity) => {
    if (!isDashActivity(activity)) return true;
    const activationType = getActivityActivationType(activity) === "bonus" ? "bonus" : "action";
    const token = findTurnTokenForActor(activity?.item?.actor, resolved.getCombat());
    if (!token) return true;

    const result = grantDash(token, activationType, activity?.item?.system?.identifier ?? activity?.name ?? "activity", resolved);
    if (result.allowed) {
      resolved.notifyInfo(
        activationType === "bonus"
          ? "FQRESTRAIN.notifications.cunningDashGranted"
          : "FQRESTRAIN.notifications.dashGranted",
        { count: result.dashCount },
      );
    }
    return true;
  });
}

export function clearDashTracking() {
  turnKey = null;
  grantsByToken = new Map();
}
