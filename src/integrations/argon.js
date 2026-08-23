import { HOOK_DASH } from "../constants.js";
import { grantDashForCurrentTurn } from "../dash.js";

const ARGON_CORE_ID = "enhancedcombathud";
const ARGON_DND5E_ID = "enhancedcombathud-dnd5e";
const ARGON_DASH_NAME_KEY = "enhancedcombathud-dnd5e.items.dash.name";
const ARGON_DASH_ICON = "modules/enhancedcombathud/icons/walking-boot.webp";

function defaultDeps() {
  return {
    isModuleActive: (id) => Boolean(game.modules.get(id)?.active),
    localize: (key) => game.i18n.localize(key),
    currentUserId: () => game.user?.id,
    getCombat: () => game.combat,
    getArgon: () => ui?.ARGON,
    notifyNotTurn: () => ui.notifications.warn(game.i18n.localize("FQRESTRAIN.notifications.dashNotTurn")),
    grantDash: () => grantDashForCurrentTurn("action"),
  };
}

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .trim()
    .toLocaleLowerCase();
}

function documentId(value) {
  if (!value) return null;
  if (typeof value === "string") return value;
  return value.id ?? value._id ?? null;
}

export function extractArgonCardTitle(content) {
  const html = String(content ?? "");
  const match = html.match(/<span\s+class=["'][^"']*\btitle\b[^"']*["'][^>]*>([\s\S]*?)<\/span>/i);
  return match?.[1] ?? "";
}

export function isArgonDashChatContent(content, dashLabel = "Dash") {
  const html = String(content ?? "");
  if (!html.includes("dnd5e2 chat-card item-card")) return false;
  if (!html.includes(ARGON_DASH_ICON)) return false;

  const title = extractArgonCardTitle(html);
  return Boolean(title) && normalizeText(title) === normalizeText(dashLabel);
}

export function speakerMatchesCombatant(speaker, combat) {
  const combatant = combat?.combatant;
  if (!combatant) return false;

  const speakerTokenId = documentId(speaker?.token);
  const currentTokenId = combatant.tokenId ?? documentId(combatant.token);
  if (speakerTokenId && currentTokenId) return speakerTokenId === currentTokenId;

  const speakerActorId = documentId(speaker?.actor);
  const currentActorId = combatant.actorId
    ?? documentId(combatant.actor)
    ?? documentId(combatant.token?.actor);
  if (speakerActorId && currentActorId) return speakerActorId === currentActorId;

  return false;
}

export function markArgonActivationUsed(activationType, argon) {
  const index = activationType === "action" ? 0 : activationType === "bonus" ? 1 : null;
  if (index === null) return false;

  const panel = argon?.components?.main?.[index];
  if (!panel) return false;

  panel.isActionUsed = true;
  try {
    const pending = panel.updateActionUse?.();
    if (pending?.catch) pending.catch(() => {});
  } catch {
    // Argon UI state is cosmetic; Dash enforcement must keep working even if its UI changes.
  }
  return true;
}

function argonShowsTokenActor(argon, tokenDocument) {
  const argonActor = argon?._actor;
  const tokenActor = tokenDocument?.actor;
  if (!argonActor || !tokenActor) return true;
  if (argonActor === tokenActor) return true;
  if (argonActor.uuid && tokenActor.uuid) return argonActor.uuid === tokenActor.uuid;
  return Boolean(argonActor.id && tokenActor.id && argonActor.id === tokenActor.id);
}

export function registerArgonIntegration(deps = {}) {
  const resolved = { ...defaultDeps(), ...deps };

  const argonActive = () =>
    resolved.isModuleActive(ARGON_CORE_ID) && resolved.isModuleActive(ARGON_DND5E_ID);

  Hooks.on(HOOK_DASH, (tokenDocument, grant) => {
    if (!argonActive()) return;
    const argon = resolved.getArgon();
    if (!argonShowsTokenActor(argon, tokenDocument)) return;
    markArgonActivationUsed(grant?.activationType, argon);
  });

  Hooks.on("preCreateChatMessage", (message, data, _options, userId) => {
    if (!argonActive()) return true;

    const localUserId = resolved.currentUserId();
    if (userId && localUserId && userId !== localUserId) return true;

    const content = data?.content ?? message?._source?.content ?? message?.content ?? "";
    const dashLabel = resolved.localize(ARGON_DASH_NAME_KEY);
    if (!isArgonDashChatContent(content, dashLabel)) return true;

    const speaker = data?.speaker ?? message?._source?.speaker ?? message?.speaker;
    if (!speakerMatchesCombatant(speaker, resolved.getCombat())) {
      resolved.notifyNotTurn();
      return false;
    }

    // Argon's built-in Dash fallback only posts this chat card. Replace that
    // fallback with the actual movement grant and suppress the redundant card.
    resolved.grantDash();
    return false;
  });
}
