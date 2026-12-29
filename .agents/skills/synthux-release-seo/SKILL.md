---
name: synthux-release-seo
description: End-to-end release, SEO, Solutions page creation, AI Search / GEO (llms.txt, llms-full.txt, SKILL.md, ai-catalog.json, WebMCP), sitemap.xml, Google Search Console submission, GitHub README/About, npm synthux-mcp README, and Chrome Web Store publishing workflow for synthux (synthux.app). Use whenever shipping a new synthux feature, updating docs/READMEs, adding a solutions page, or optimizing SEO/LLM visibility.
---

# synthux Release, Solutions SEO & AI-Search (GEO) Playbook

Follow this skill together with `seo-audit`, `ai-seo`, `schema`, and `site-architecture` whenever shipping or promoting features in `/Users/ufukaydin/Desktop/synthuxapp`.

## 1. Website & Solutions Hub (`website/` -> `https://synthux.app`)

### Adding or Updating a `website/solutions/<slug>.html` Page
1. **Clean Canonical URLs:** Firebase Hosting uses `"cleanUrls": true, "trailingSlash": false`. Every `<link rel="canonical">`, `og:url`, JSON-LD `url`, `llms.txt` link, and `sitemap.xml` `<loc>` MUST use the clean extensionless URL: `https://synthux.app/solutions/<slug>` (never `.html` in canonicals or `sitemap.xml`).
2. **Extractable AI-SEO Structure (`ai-seo` Pillar 1 & 2):**
   - Lead `<main id="main-content">` with a crisp 40–60 word definition/lead paragraph answering *"What is it and what engineering/UX problem does it solve?"*
   - Include concrete metrics, weights, thresholds, or comparison tables as plain HTML text (never locked inside images).
   - Include `<link rel="llms-txt" type="text/plain" href="/llms.txt">`, `<link rel="ai-catalog" type="application/json" href="/.well-known/ai-catalog.json">`, and the GA4 tracking snippet (`G-LPKF75CVD1`) in `<head>`.
   - Add `<script type="application/ld+json">` `@graph` with `TechArticle` (including `headline`, `description`, `datePublished`, `dateModified`, `author`, `publisher`, `url`, `image`), `SoftwareApplication`, and `BreadcrumbList`.
3. **Cross-Linking & 6-Language Localization (`website/i18n.js`):**
   - Add `sol<N>Tag`, `sol<N>Title`, `sol<N>Desc` in all 6 languages (`en`, `tr`, `de`, `zh`, `fr`, `it`) in `website/i18n.js`, plus `window.SOLUTIONS_PAGE_I18N` inside the solution HTML file.
   - Link the page in:
     - `website/index.html` navbar Solutions dropdown AND `#solutions` grid
     - Every other `website/solutions/*.html` navbar Solutions dropdown AND `#other-solutions` cross-navigation grid (zero orphan pages).

## 2. LLM / Agent Discovery & Actionability (`AgentReady` Find → Read → Act)
Keep all 5 agent discovery surfaces synchronized on every feature update:
1. **`website/robots.txt`**: Keep `User-agent: *` + `Allow: /` and `Sitemap: https://synthux.app/sitemap.xml` (do not use narrow named allowlists that block new AI search crawlers).
2. **`website/llms.txt`**: Concise structured Markdown overview of synthux, core capabilities, metrics, WebMCP tools, MCP tools, and canonical links to all `/solutions/*` pages.
3. **`website/llms-full.txt`**: Complete single-request technical reference (architecture, 6 AX metrics & weights, 4 sectoral rule packs, 17 MCP tools with JSON configs, WebMCP client tools, free MIT open-source pricing & privacy guarantees).
4. **`website/SKILL.md`**: Public agent skill (`https://synthux.app/SKILL.md`) teaching external coding agents how to install and run `npx -y synthux-mcp`.
5. **`website/ai-catalog.json`** (served at **both** `/.well-known/ai-catalog.json` and `/.well-known/ard.json` via `firebase.json` rewrites), **`website/mcp-server-card.json`**, & **`website/script.js` (`registerSynthuxWebMcpTools`)**: Must strictly conform to the official **ARD 1.0 (Agentic Resource Discovery — `ArdManifest`)** specification (`"specVersion": "1.0"`, `"host"`, and required `"entries"` array with `urn:air:synthux.app:<name>:<kind>`, standard media types `application/mcp-server-card+json` / `application/agent-skills+md`, `url`, and 2–5 `representativeQueries`) so Lighthouse's `Agentic Browsing` ARD audit scores `4/4`.

## 3. XML Sitemap & Google Search Console Indexing
1. Update `website/sitemap.xml`:
   - Include `https://synthux.app/`, all `https://synthux.app/solutions/<slug>` routes, `https://synthux.app/privacy`, `https://synthux.app/llms.txt`, and `https://synthux.app/llms-full.txt`.
   - Update `<lastmod>` (`YYYY-MM-DD`) on pages with substantive content updates.
2. Deploy live:
   ```bash
   npx -y --cache /tmp/npm-cache firebase-tools deploy --only hosting --non-interactive --project synthux-app
   ```
3. Submit Sitemap & Request Indexing in Google Search Console:
   - Check Search Console properties (`sc-domain:synthux.app` or `https://synthux.app/`) via GSC Webmasters API (`PUT https://www.googleapis.com/webmasters/v3/sites/<siteUrl>/sitemaps/https%3A%2F%2Fsynthux.app%2Fsitemap.xml`) or open `https://search.google.com/search-console/sitemaps` in the browser subagent to submit `sitemap.xml` and inspect newly added `/solutions/<slug>` URLs.

## 4. GitHub & npm Vitrin Parity
1. **GitHub (`README.md` + `CHANGELOG.md` + Repo `About`):**
   - Ensure `README.md` has a dedicated section for major new engines, updated tool count, updated directory tree, and `### vX.Y.Z (Current)` in `## Roadmap`.
   - Sync GitHub repo `About` description, homepage (`https://synthux.app`), and topics via `gh repo edit synthuxapp/synthux`.
2. **npm (`mcp/README.md` + `mcp/package.json`):**
   - Ensure the top fold of `mcp/README.md` highlights the latest version's headline capabilities, evaluation modes, and copy-paste JSON/tool call examples.
   - Run `npm run build && npm run test:mcp`, then `npm publish ./mcp --access public --cache /tmp/npm-cache` (bumping patch version if the previous version tag was already published to npm).
