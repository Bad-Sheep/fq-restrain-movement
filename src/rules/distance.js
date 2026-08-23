import { DEFAULT_MOVEMENT_ACTION, MODULE_ID, RULE_IDS, SETTINGS } from "../constants.js";

function defaultDeps() {
  return {
    getSetting: (key) => game.settings.get(MODULE_ID, key),
  };
}

function distanceOf(measured) {
  return typeof measured?.cost === "number" ? measured.cost : measured?.distance;
}

function dashMultiplier(context) {
  const count = Number(context?.dashCount ?? 0);
  return 1 + (Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0);
}

function limitFor(context, action) {
  const speeds = context.speedByAction;
  const base = speeds && Object.hasOwn(speeds, action)
    ? speeds[action]
    : (typeof context.speed === "number" && context.speed >= 0 ? context.speed : null);

  return typeof base === "number" ? base * dashMultiplier(context) : base;
}

function blockedReason(context, action, limit) {
  const label = context.actionLabels?.[action];
  const named = Boolean(label) && action !== DEFAULT_MOVEMENT_ACTION;
  const unit = context.movementUnitLabel || context.movementUnit;

  if (limit === 0) {
    return named
      ? { key: "FQRESTRAIN.notifications.actionSpeedMissing", data: { action: label } }
      : { key: "FQRESTRAIN.notifications.speedZero", data: {} };
  }

  if (unit) {
    return named
      ? {
        key: "FQRESTRAIN.notifications.distanceBlockedActionUnits",
        data: { speed: limit, action: label, unit },
      }
      : {
        key: "FQRESTRAIN.notifications.distanceBlockedUnits",
        data: { speed: limit, unit },
      };
  }

  return named
    ? {
      key: "FQRESTRAIN.notifications.distanceBlockedAction",
      data: { speed: limit, action: label },
    }
    : { key: "FQRESTRAIN.notifications.distanceBlocked", data: { speed: limit } };
}

export function makeDistanceRule(deps = {}) {
  const { getSetting } = { ...defaultDeps(), ...deps };

  return {
    id: RULE_IDS.distance,
    isEnabled: () => Boolean(getSetting(SETTINGS.distanceEnabled)),

    evaluate(context) {
      if (!context.inCombat || !context.isYourTurn) return { allowed: true, reason: null };
      if (context.grid?.isGridless) return { allowed: true, reason: null };

      const currentAction = context.movementAction ?? DEFAULT_MOVEMENT_ACTION;
      const hasPath = Array.isArray(context.path) && context.path.length > 1;
      const waypoints = hasPath ? context.path : [context.from, context.to];
      const measure = context.measurePath ?? ((points) => context.grid.measurePath(points));
      const result = measure(waypoints);

      const total = distanceOf(result);
      context.distance = total;

      const cumulative = Array.isArray(result?.waypoints) ? result.waypoints : null;
      if (cumulative && cumulative.length === waypoints.length) {
        for (let index = 1; index < waypoints.length; index += 1) {
          const action = waypoints[index]?.action ?? currentAction;
          const limit = limitFor(context, action);
          if (limit === null) continue;

          const travelled = distanceOf(cumulative[index]);
          if (typeof travelled !== "number") continue;

          if (travelled > limit) {
            return { allowed: false, reason: blockedReason(context, action, limit) };
          }
        }
        return { allowed: true, reason: null };
      }

      const limit = limitFor(context, currentAction);
      if (limit === null || typeof total !== "number") return { allowed: true, reason: null };

      const allowed = total <= limit;
      return { allowed, reason: allowed ? null : blockedReason(context, currentAction, limit) };
    },
  };
}
