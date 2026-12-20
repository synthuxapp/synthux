# synthux Workspace Engineering, Release & SEO/GEO Rules (`synthuxapp`)

Whenever adding a new feature, capability, rule pack, AI provider, or MCP tool to **synthux** (`/Users/ufukaydin/Desktop/synthuxapp`), treat **Distribution, Documentation, Website Solutions SEO, and LLM/AI-Search Readiness** as mandatory parts of the definition of done — never leave them as an afterthought or wait for the user to remind you.

## Mandatory 6-Surface Release Synchronization Checklist

Every feature release (`vX.Y.Z`) MUST synchronize all 6 surfaces before delivery:

1. **Chrome Extension (`extension/` & `src/`) — CWS MV3 Safe:**
   - Synchronize `version` in `package.json`, `extension/manifest.json`, and `mcp/package.json`.
   - Keep `extension/_locales/en/messages.json` and `extension/_locales/tr/messages.json` `extDescription` strictly `<= 132` characters.
   - Never add `"debugger"` or remote CDN scripts (`manifest_version: 3` CSP compliant).
   - Run `npm run build` and build a clean `synthux-vX.Y.Z.zip` from `extension/`.
   - Update `CHROMEWEBSTORE.md` and `vX.Y.Z-release-notes.md` (EN + TR store listing & What's New copy).

2. **GitHub Repository Showcase (`README.md`, `CHANGELOG.md` & Repo `About`):**
   - Update **both** `CHANGELOG.md` AND the main `README.md` showcase:
     - Hero tagline & "What is synthux?" summary
     - `## Features` bullet list AND a dedicated feature section (`## ...`) with concrete metrics/architecture
     - `## Page Overlay System`, `## MCP Server`, `## Architecture`, `## Project Structure`, and `## Roadmap` (`### vX.Y.Z (Current)`)
   - Update GitHub repository `About` description, `homepage` (`https://synthux.app`), and topics via `gh repo edit synthuxapp/synthux`.

3. **npm Package Showcase (`mcp/README.md` & `mcp/package.json`):**
   - `mcp/README.md` renders directly as the public landing page on `https://www.npmjs.com/package/synthux-mcp`.
   - Always showcase new capabilities in the **top overview, evaluation modes, quick examples, AND the MCP tools table** — never bury a new feature in a single table row.
   - Update `mcp/package.json` `description`, `keywords`, and `files`, verify `npm run test:mcp`, and note that npm versions are immutable (any README update after publish requires a patch bump, e.g. `2.3.1`).

4. **Website & Solutions SEO Hub (`website/` -> `https://synthux.app`):**
   - Read `.agents/skills/synthux-release-seo/SKILL.md` (plus `seo-audit`, `ai-seo`, and `schema` skills).
   - Update `website/index.html` (meta tags, JSON-LD `SoftwareApplication` `softwareVersion`, features, comparison table, navbar Solutions dropdown, `#solutions` grid, footer discovery links).
   - Update `website/i18n.js` across all **6 languages** (`en`, `tr`, `de`, `zh`, `fr`, `it`).
   - Add a dedicated `website/solutions/<slug>.html` SEO landing page when introducing a major new capability/audience, AND cross-link it in the navbar dropdown and `#other-solutions` grid of every `website/solutions/*.html` page.
   - Validate JSON-LD (`@graph`: `SoftwareApplication`, `TechArticle`, `BreadcrumbList` — match visible HTML facts).

5. **LLM / AI Search / GEO & Agent-Actionable Surfaces (`website/`):**
   - Keep `website/llms.txt` (concise index), `website/llms-full.txt` (single-fetch complete product/AX/MCP technical reference), `website/SKILL.md` (public agent skill), and `website/ai-catalog.json` (`/.well-known/ai-catalog.json` via `firebase.json` rewrite) strictly up to date with every new feature, tool, metric, and solution URL.
   - Keep `website/script.js` W3C WebMCP (`navigator.modelContext`) client tools synced with current features and solution URLs.
   - Keep `website/robots.txt` permissive (`User-agent: *` `Allow: /` + `Sitemap: https://synthux.app/sitemap.xml`) so search and AI discovery crawlers (`Googlebot`, `Bingbot`, `OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`) are never blocked.

6. **XML Sitemap, Firebase Hosting Deploy & Google Search Console Submission:**
   - Update `website/sitemap.xml` with canonical clean URLs (`cleanUrls: true`, no `.html` suffix on HTML routes) and accurate `<lastmod>` dates (only update `<lastmod>` on pages substantively modified).
   - Deploy `website/` to Firebase Hosting (`npx -y --cache /tmp/npm-cache firebase-tools deploy --only hosting --non-interactive --project synthux-app`).
   - Submit/ping `https://synthux.app/sitemap.xml` in **Google Search Console** (`synthux.app`) via GSC API or the browser console so new `solutions/*` pages and updated routes are queued for Google indexing immediately.
