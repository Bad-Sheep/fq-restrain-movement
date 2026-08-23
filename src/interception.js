import { computeOverride } from "./overrides.js";
import { readCombatContext } from "./combat.js";
import { readMovementContext, getMovementAction } from "./movement.js";
import { readDashContext } from "./dash.js";
import { getEngagedPosition, updateEngagedPosition } from "./tracking.js";
import { evaluate } from "./engine/decision.js";

function toWaypoint(point, fallbackAction) {
  const waypoint = { x: point.x, y: point.y, action: point.action ?? fallbackAction };
  if (point.elevation !== undefined) waypoint.elevation = point.elevation;
  return waypoint;
}

function extractPath(tokenDocument, changes, to, movementAction) {
  if (Array.isArray(changes?._movementHistory) && changes._movementHistory.length > 1) {
    return changes._movementHistory.map((point) => toWaypoint(point, movementAction));
  }

  const history = Array.isArray(tokenDocument?.movementHistory) ? tokenDocument.movementHistory : [];
  if (history.length > 0) {
    return [
      ...history.map((point) => toWaypoint(point, movementAction)),
      toWaypoint({ ...to, elevation: changes?.elevation }, movementAction),
    ];
  }

  return null;
}

export function buildMovementContext(tokenDocument, changes, options, userId) {
  const from = { x: tokenDocument.x, y: tokenDocument.y };
  const to = { x: changes.x ?? tokenDocument.x, y: changes.y ?? tokenDocument.y };
  const movementAction = getMovementAction(tokenDocument, changes);

  return {
    from,
    to,
    path: extractPath(tokenDocument, changes, to, movementAction),
    tokenDocument,
    userId,
    isGM: game.user?.isGM,
    grid: canvas.grid,
    measurePath: (waypoints) =>
      typeof tokenDocument.measureMovementPath === "function"
        ? tokenDocument.measureMovementPath(waypoints)
        : canvas.grid.measurePath(waypoints),
    changes,
    options,
    ...readCombatContext(tokenDocument),
    ...readMovementContext(tokenDocument, changes),
    ...readDashContext(tokenDocument),
    engagedPosition: getEngagedPosition(tokenDocument.id),
  };
}

export function registerInterception() {
  Hooks.on("preUpdateToken", (tokenDocument, changes, options, userId) => {
    if (userId !== game.user.id) return true;
    if (changes.x === undefined && changes.y === undefined) return true;

    const context = buildMovementContext(tokenDocument, changes, options, userId);
    context.override = computeOverride(context);

    const decision = evaluate(context);
    if (decision.allowed === false) {
      const msg = decision.reason?.key
        ? game.i18n.format(decision.reason.key, decision.reason.data ?? {})
        : game.i18n.localize("FQRESTRAIN.notifications.distanceBlocked");
      ui.notifications.warn(msg);
      return false;
    }

    updateEngagedPosition(context);
    return true;
  });
}
