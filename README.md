# FQ Restrain Movement Extended

A Foundry VTT v14 / dnd5e movement-enforcement module. This repository is a maintained fork of **FQ Restrain Movement** by Lyrkhan and keeps the original MIT license.

The module intercepts both mouse and keyboard token movement and applies the same rules to each.

## Features

- Combat movement is limited to the actor's configured movement speed.
- Metric and imperial dnd5e movement units are converted automatically to the Scene grid unit.
- Movement modes such as walk, fly, swim, climb, burrow and teleport keep the original FQ behaviour.
- Dash grants one additional movement-speed budget for the current turn.
- Cunning Action: Dash grants the same additional movement budget while using the bonus-action slot.
- Action economy is tracked for Dash and Cunning Action: Dash.
- Argon Combat HUD (DND5E) integration: Argon's built-in Dash special-action button is converted into a real Dash grant instead of only posting its informational chat card. Argon's Action/Bonus Action indicator is synchronized when Dash is granted.
- Optional blocking of movement outside the active token's turn.
- Optional take-back prevention.
- GM bypass and extension hooks remain available.

## Argon Combat HUD

When both `enhancedcombathud` and `enhancedcombathud-dnd5e` are active, the module recognises Argon's built-in fallback Dash card. Clicking **Dash** in Argon's Action panel therefore grants the additional movement budget and consumes/synchronises the Action panel instead of posting only the rules text to chat. Real dnd5e Dash Activities continue to use the normal dnd5e Activity hooks.

## Compatibility

- Foundry VTT v14+
- dnd5e 5.0+
- Argon Combat HUD integration is optional; Argon is not a required dependency.

## Licence

MIT — see [LICENSE](LICENSE).
