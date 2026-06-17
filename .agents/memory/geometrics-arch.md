---
name: GeoMetrics Architecture
description: Tab structure, globe metric pipeline, and key architectural decisions for GeoMetrics economic intelligence app.
---

## Tab Structure (4 tabs)
- HomeTab → GlobeStackNavigator → GlobeScreen (3D globe with metric selector)
- CountriesTab → DataStackNavigator → DataExplorerScreen
- MarketsTab → MarketsStackNavigator → DashboardScreen (Bloomberg-style)
- ProfileTab → ProfileStackNavigator → ProfileScreen

## Globe Metric Coloring Pipeline
1. GlobeScreen: user taps chip → `setMetricKey(key)` → `useEffect` fires
2. Compute `{ values: Record<string, number>, invert: boolean }` from `countries` data
3. Call `globeRef.current?.setMetric(payload)` (GlobeWebViewHandle)
4. GlobeWebView: `sendCommandWithArg("globeSetMetric", payload)` → WebView injects JS
5. HTML JS: `window.globeSetMetric(payload)` normalizes values, colors markers
6. Color scale: `invert=false` = blue→green (higher is better); `invert=true` = green→red (higher is worse)

## Globe Label Tap Fix
- Label sprites in `labels[]` array now have `sprite.userData.countryCode = country.code`
- `getMarkerAtPoint()` includes `[...markers, ...visibleLabels]` in raycaster so tapping country name works

## Key Data Facts
- `c.gdp` is raw USD (e.g., US = ~2.74e13). Divide by 1e9 for billions, by 1e12 for trillions.
- `c.gdpFormatted` is pre-formatted display string (e.g., "$27.4T").
- `c.population` exists (used in DataExplorer sort keys).
- `colors.accent`, `colors.warning` exist in both light/dark theme objects.

## Metro Config Fix
- `metro.config.js` at workspace root: `config.resolver.blockList = [/.*[\/\\]\.local[\/\\].*/]`
- Prevents ENOENT crashes from Replit skill temp files in `.local/skills/`

## DashboardScreen Insights
- `buildInsights()` is a pure function generating 4 AI-style insights from static country data
- Inflation insight only appears if any country has inflation > 15%; debt insight fallback if none

**Why:** The metro blockList must live at workspace root (not server/client) so Expo's Metro bundler picks it up. The globe label fix required both adding userData.countryCode in createLabels AND including labels[] in the raycaster call.
