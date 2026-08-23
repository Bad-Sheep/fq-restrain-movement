/**
 * dnd5e movement-mode readers and unit conversion helpers.
 *
 * Speeds on an Actor are stored in `actor.system.attributes.movement` and carry
 * their own `movement.units` value. Movement-path costs, however, are measured
 * in the Scene grid unit. The original module assumed both were feet. This
 * fork normalises known dnd5e units so metric worlds (and mixed-unit scenes)
 * are enforced correctly.
 */

import { DEFAULT_MOVEMENT_ACTION, WALK_FALLBACK_ACTIONS } from "./constants.js";

function defaultDeps() {
  return {
    getActionConfig: (action) =>
      typeof CONFIG !== "undefined" ? CONFIG?.Token?.movement?.actions?.[action] : undefined,
    getActionIds: () =>
      typeof CONFIG !== "undefined" ? Object.keys(CONFIG?.Token?.movement?.actions ?? {}) : [],
    getMovementTypeConfig: (action) =>
      typeof CONFIG !== "undefined" ? CONFIG?.DND5E?.movementTypes?.[action] : undefined,
    getMovementUnitConfig: (unit) =>
      typeof CONFIG !== "undefined" ? CONFIG?.DND5E?.movementUnits?.[unit] : undefined,
    getMovementUnitIds: () =>
      typeof CONFIG !== "undefined" ? Object.keys(CONFIG?.DND5E?.movementUnits ?? {}) : [],
    getSceneUnit: () =>
      typeof canvas !== "undefined" ? canvas?.scene?.grid?.units : undefined,
    localize: (key) => (typeof game !== "undefined" ? game.i18n.localize(key) : key),
  };
}

function toSpeed(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

function normText(value) {
  return typeof value === "string" ? value.trim().toLocaleLowerCase() : "";
}

export function normalizeMovementUnit(unit, deps = {}) {
  const resolved = { ...defaultDeps(), ...deps };
  const raw = normText(unit);
  if (!raw) return null;

  if (resolved.getMovementUnitConfig(unit)) return unit;

  const aliases = {
    ft: "ft",
    foot: "ft",
    feet: "ft",
    "'": "ft",
    m: "m",
    meter: "m",
    meters: "m",
    metre: "m",
    metres: "m",
  };
  if (aliases[raw]) return aliases[raw];

  for (const id of resolved.getMovementUnitIds()) {
    const config = resolved.getMovementUnitConfig(id) ?? {};
    const candidates = [
      id,
      config.abbreviation,
      config.label,
      config.formattingUnit,
      config.abbreviation ? resolved.localize(config.abbreviation) : null,
      config.label ? resolved.localize(config.label) : null,
    ];
    if (candidates.some((candidate) => normText(candidate) === raw)) return id;
  }

  return null;
}

export function convertMovementDistance(value, fromUnit, toUnit, deps = {}) {
  if (typeof value !== "number" || !Number.isFinite(value)) return value;
  if (!fromUnit || !toUnit || fromUnit === toUnit) return value;

  const resolved = { ...defaultDeps(), ...deps };
  const from = resolved.getMovementUnitConfig(fromUnit);
  const to = resolved.getMovementUnitConfig(toUnit);
  const fromConversion = Number(from?.conversion);
  const toConversion = Number(to?.conversion);

  if (!Number.isFinite(fromConversion) || !Number.isFinite(toConversion) || toConversion === 0) return value;
  return value * fromConversion / toConversion;
}

export function getMovementUnitLabel(unit, deps = {}) {
  if (!unit) return "";
  const resolved = { ...defaultDeps(), ...deps };
  const config = resolved.getMovementUnitConfig(unit) ?? {};
  const raw = config.abbreviation ?? config.label ?? unit;
  return typeof raw === "string" ? resolved.localize(raw) : unit;
}

export function getMovementAction(tokenDocument, changes) {
  return changes?.movementAction ?? tokenDocument?.movementAction ?? DEFAULT_MOVEMENT_ACTION;
}

export function usesWalkFallback(action, deps) {
  if (WALK_FALLBACK_ACTIONS.includes(action)) return true;
  const config = deps.getMovementTypeConfig(action);
  return !config || Boolean(config.walkFallback);
}

export function resolveActionSpeed(action, movement, deps) {
  if (!movement) return null;
  if (deps.getActionConfig(action)?.teleport) return null;

  const own = toSpeed(movement[action]);

  if (usesWalkFallback(action, deps)) {
    const walk = toSpeed(movement.walk);
    if (own === null && walk === null) return null;
    return Math.max(own ?? 0, walk ?? 0);
  }

  return own;
}

export function getActionLabel(action, deps) {
  const key = deps.getMovementTypeConfig(action)?.label ?? deps.getActionConfig(action)?.label;
  return key ? deps.localize(key) : action;
}

export function readMovementContext(tokenDocument, changes, deps = {}) {
  const resolved = { ...defaultDeps(), ...deps };
  const movement = tokenDocument?.actor?.system?.attributes?.movement ?? null;
  const movementAction = getMovementAction(tokenDocument, changes);

  const actorUnit = normalizeMovementUnit(movement?.units, resolved);
  const sceneUnit = normalizeMovementUnit(resolved.getSceneUnit(), resolved);
  const measurementUnit = sceneUnit ?? actorUnit;

  const actions = new Set([...resolved.getActionIds(), movementAction]);
  const speedByAction = {};
  const actionLabels = {};

  for (const action of actions) {
    const actorSpeed = resolveActionSpeed(action, movement, resolved);
    speedByAction[action] = (typeof actorSpeed === "number" && actorUnit && measurementUnit)
      ? convertMovementDistance(actorSpeed, actorUnit, measurementUnit, resolved)
      : actorSpeed;
    actionLabels[action] = getActionLabel(action, resolved);
  }

  return {
    movementAction,
    speed: speedByAction[movementAction] ?? undefined,
    speedByAction,
    actionLabels,
    actorMovementUnit: actorUnit,
    movementUnit: measurementUnit,
    movementUnitLabel: getMovementUnitLabel(measurementUnit, resolved),
  };
}
