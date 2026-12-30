# Grok Build Usage

Raycast widget that shows Grok Build plan usage as circular gauges for **SpaceX Models** and **Other Models**.

The card uses the same pools as Grok Build settings. Each gauge shows used percent, the pool name, and the Grok Build cube. A tooltip adds the plan, reset date, and whether the reading is stale.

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

## Publish to the Raycast Store

There is no separate widget store. Widgets ship inside an extension, and the extension is published to the Raycast Store.

1. Log in to the Raycast CLI:

```bash
npx ray login
```

2. Set `author` in `package.json` to your Raycast username.
3. Capture Store screenshots with Raycast's **Capture Window** command and save them to `metadata/`. Use 2000×1250 PNG files, the same background, and no other apps in the frame.
4. Validate the extension:

```bash
npm run lint
npm run build
```

5. Open the Store pull request:

```bash
npm run publish
```

`npm run publish` authenticates with GitHub and opens a pull request in [raycast/extensions](https://github.com/raycast/extensions). Raycast reviews that pull request. After it is merged, the extension appears in the Store, and **Plan Usage** shows up in **Manage Widgets**.

If the Store pull request later receives commits on GitHub, pull them back before publishing again:

```bash
npx @raycast/api@latest pull-contributions
```

After the extension is live, open **Manage Extensions**, find **Grok Build Usage**, and press `⌘⌥.` to copy the Store link.

## Privacy

This extension talks only to the local Grok Build session file and the Grok Build usage service. It does not include analytics.

## License

MIT
