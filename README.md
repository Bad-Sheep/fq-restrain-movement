# FQ Restrain Movement Extended

A Foundry VTT v14 / dnd5e movement-enforcement module. This repository is a maintained fork of **FQ Restrain Movement** by Lyrkhan and keeps the original MIT license.

The module intercepts both mouse and keyboard token movement and applies the same rules to each.

## Features

- **Combat speed enforcement** — on its turn, a token cannot exceed the speed of the movement mode it is currently using (walk, fly, burrow, climb, swim). A speed of `0` prevents movement in that mode. Teleport movement is not capped.
- **Metric + imperial support** — Actor movement units and Scene grid units are resolved through dnd5e's movement-unit configuration. Mixed-unit cases are converted with the system conversion values (D&D's simplified `5 ft = 1.5 m`).
- **Dash** — using Dash grants one additional movement-speed budget for the current turn. Example: `7.5 m` becomes `15 m`.
- **Cunning Action: Dash** — a bonus-action Dash grants another movement-speed budget. Example: `7.5 m` normal + action Dash + bonus-action Dash = `22.5 m`.
- **Action economy integration** — Dash consumes its action type. If an action was already used, action Dash is rejected; if Dash spent the action, later action Activities are rejected. The same applies to bonus-action Dash. Ordinary multiple Attack Activities remain possible unless Dash spent the action, preserving Extra Attack behavior.
- **dnd5e Activity detection** — Dash Activities are detected through `dnd5e.preUseActivity` / `dnd5e.postUseActivity`.
- **2014 Cunning Action fallback** — the 2014 dnd5e Cunning Action Activity does not expose whether Dash, Disengage or Hide was chosen. A dedicated configurable **Cunning Action: Dash** keybinding is therefore provided.
- **Shared turn state** — Dash/action state is stored turn-bound on the token so player and GM clients use the same movement budget.
- **Block movement out of turn** — optional; can be disabled when another module such as Illandril's Turn Marker already owns that responsibility.
- **GM bypass and take-back rules** — retained from the upstream module.

## Example

A character has a walking speed of **7.5 m**:

1. The character may move up to **7.5 m** normally.
2. Attempting to move farther is blocked.
3. After using **Dash** as an action, the cap becomes **15 m** for that turn.
4. A Rogue using **Cunning Action: Dash** can raise the cap to **22.5 m** if its bonus action is still available.
5. The state resets automatically on the next combat turn.

## Settings

| Setting | Effect | Default |
|---|---|---|
| Enable combat speed limit | Enforces the current movement-mode speed | On |
| Enable Dash movement | Enables Dash/Cunning Dash tracking | On |
| Block movement out of turn | Prevents movement outside the token's turn | On |
| GM is not restrained | Exempts the GM from movement restrictions | On |
| Block taking back a move | Prevents returning toward the engaged position | Off |
| Take-back grace window | Delay before the position is locked | 0 s |

## Keybindings

The existing bypass key remains `Left Alt` by default.

Two additional keybindings are available under Foundry's **Configure Controls** screen and intentionally have no default key to avoid conflicts:

- **Use Dash action**
- **Use Cunning Action: Dash**

If a character sheet or another UI already activates a recognisable Dash Activity, the keybinding is not required.

## Compatibility

- Foundry VTT v14+, verified against `14.367`
- dnd5e `5.0.0`+, verified against `5.3.3`
- No runtime dependencies
- English, French and German localization

## Current scope

The fork handles the normal action Dash and bonus-action Dash/Cunning Action. Special action-economy sources that create additional actions, such as Action Surge or Haste, are not yet modelled as extra Dash slots.

## License

MIT — see [LICENSE](LICENSE). Original project copyright and authorship remain credited in the module manifest.
