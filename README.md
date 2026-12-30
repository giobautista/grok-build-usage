# Grok Build Usage

Raycast widget that shows Grok Build plan usage as circular gauges for **SpaceX Models** and **Other Models**.

The card uses the same pools as Grok Build settings. Each gauge shows used percent, the pool name, and the Grok Build cube. A tooltip adds the plan, reset date, and whether the reading is stale.

## Screenshots

A card that is wide enough shows both pools. These readings are from a live Grok Build session.

![Plan Usage showing the SpaceX and Other gauges](media/plan-usage.png)

On a quarter-width card, Raycast shows one pool at a time. Page the card to switch between SpaceX and Other.

![Plan Usage on a narrow card showing the SpaceX gauge](media/plan-usage-compact.png)

## Features

- Two rings: SpaceX Models and Other Models
- Used percent, matching Grok Build settings: any usage above 0% and below 1% displays as 1%
- Default dark gauges, yellow from 50% used, red from 80% used
- Plan name, billing period, and reset date in the tooltip
- Actions to refresh, open the Grok usage dashboard, and copy a usage summary
- Last successful reading stays on the card if a later refresh fails

## Requirements

- macOS
- Raycast 2.16 or later, with widget support
- Grok Build signed in on this Mac

No extra macOS permissions are required. The widget does not need Full Disk Access, Accessibility, or Screen Recording. Nothing from this repository has to stay running in a terminal.

## Install for local use

1. Sign in to Grok Build on this Mac.
2. Clone this repository and install dependencies:

```bash
git clone https://github.com/giobautista/grok-build-usage.git
cd grok-build-usage
npm install
npm run build
```

3. Open Raycast, run **Manage Widgets**, and add **Plan Usage**.

`npm run build` installs the extension into Raycast. Use `npm run dev` only while you are changing the code.

Anyone can install it this way from this repository. The Raycast Store is a separate review process, described below.

## Use the widget

Plan Usage appears in the widget row at the top of Root Search.

| Card size | What you see |
| --- | --- |
| Quarter width | One gauge. Raycast pages between SpaceX and Other. |
| Third width or wider | Both gauges, SpaceX first. |

Select the card and press `⌘K` for actions:

- **Refresh** fetches usage again
- **Open Grok Usage** opens [https://grok.com/dashboard](https://grok.com/dashboard)
- **Copy Usage Summary** copies the plan, both pools, and the reset date

Raycast refreshes a visible widget about every minute. When the widget is hidden, Raycast refreshes it every 5 minutes. Raycast itself must be running. Grok Build does not need to stay open.

## How it works

1. The widget reads the signed-in Grok Build session from `~/.grok/auth.json`.
2. It requests the current plan and period usage from the same dashboard service Grok Build already uses.
3. `autoPercentUsed` becomes the SpaceX Models gauge. `apiPercentUsed` becomes the Other Models gauge.
4. If either pool is missing, that ring is omitted. If both are missing, the widget falls back to one overall plan ring.

The session token is used only for those requests. The extension does not log it, cache it, or write it anywhere else. The last usage snapshot is cached so the card can keep showing numbers if a refresh fails.

If the session is missing or expired, the card shows **Signed out**. Open Grok Build and sign in again, then refresh the widget.

## Troubleshooting

| What you see | What to do |
| --- | --- |
| Signed out | Open Grok Build, sign in, then refresh Plan Usage. |
| Couldn't load usage | Check the network, then refresh. The card keeps the last good reading when one exists. |
| Only one ring | That plan did not report both pools. The remaining ring is the pool that was returned. |
| Stale numbers | The latest refresh failed. The tooltip shows when the saved reading was fetched. |

## Development

```bash
npm install
npm test
npm run lint
npm run build
```

| Script | Purpose |
| --- | --- |
| `npm test` | Runs the percent, color, and usage-mapping tests |
| `npm run lint` | Checks the manifest, ESLint, and Prettier |
| `npm run build` | Builds the extension for Raycast |
| `npm run dev` | Watches the source and reloads the extension while you edit |

Project layout:

```
assets/                 Runtime icons
src/format.ts           Percent, color, and date formatting
src/usage.ts            Session read and usage fetch
src/widgets/plan-usage.tsx
src/open-usage.ts       Opens the Grok usage dashboard
```

## Share the widget

**Plan Usage** ships inside this extension. Sharing it on the Raycast Store means publishing **Grok Build Usage**. After the extension is approved, people install it from the Store and add **Plan Usage** in **Manage Widgets**.

Until then, share this repository. A clone plus `npm install` and `npm run build` is enough for local use.

### Publish to the Raycast Store

1. Create a Raycast account if you do not have one, then log in to the Raycast CLI:

```bash
npx ray login
```

2. Set `author` in `package.json` to that Raycast username. Replace the current value, `gio`, with that username.
3. Capture Store screenshots with Raycast's **Capture Window** command. Assign it a hotkey, open the widget in development mode, tick **Save to Metadata**, and capture. Save PNG files in `metadata/` at 2000×1250. Use one background, show only Raycast, and keep usage numbers free of anything sensitive. Raycast recommends at least three screenshots and allows up to six. Useful frames are both gauges together, a narrow card that pages between SpaceX and Other, and the signed-out card.
4. Validate the extension:

```bash
npm run lint
npm run build
```

5. Open the Store pull request:

```bash
npm run publish
```

`npm run publish` asks you to authenticate with GitHub and opens a pull request in [raycast/extensions](https://github.com/raycast/extensions). Raycast reviews that pull request, usually with a first reply within about a week. After it is merged, the extension appears in the Store, and **Plan Usage** shows up in **Manage Widgets**.

If the Store pull request later receives commits on GitHub, pull them back before publishing again:

```bash
npx @raycast/api@latest pull-contributions
```

After the extension is live, open **Manage Extensions**, find **Grok Build Usage**, and press `⌘⌥.` to copy the Store link.

Review can ask about the dashboard API this widget calls. The Store also already has [Agent Usage](https://www.raycast.com/thuggyduck/agent-usage), which tracks Cursor usage and can show Auto and API quotas on a Root Search widget. This extension shows the same SpaceX Models and Other Models pools as Grok Build settings. If review asks for that work to live in Agent Usage, the other path is a contribution to that extension.

## Privacy

This extension talks only to the local Grok Build session file and the Grok Build usage service. It does not include analytics.

## License

MIT
