# Chrome Web Store Listing — synthux: AI UX, WCAG & Agent Experience (AX) Audit

> Last Updated: 2026-12-27

## Store Listing

**Extension Name** [REQUIRED]
synthux: AI UX, WCAG & Agent Experience (AX) Audit
*(Turkish `_locales/tr`: `synthux: AI UX, WCAG ve Ajan Deneyimi (AX) Denetimi` · `short_name`: `synthux`)*

**Short Description** [REQUIRED]
AI-powered UX, WCAG 2.2 AA & Agent Experience (AX) audit in Chrome. Rule packs, Flow Builder, MCP Bridge & local or cloud AI.

**Detailed Description** [REQUIRED]
Evaluate any webpage or multi-page user journey for human usability, WCAG 2.2 AA accessibility, and AI browser agent compatibility directly inside Chrome.

What's New in v2.3.0 — Agent Experience (AX) Test Engine & Agent Vision X-Ray:
Measure 6 concrete engineering metrics that determine whether autonomous browser agents can complete tasks reliably and affordably on your site: Semantic Role & Label Coverage, Accessibility Snapshot Token Cost, Click Coordinate & Overlapping Layer Checks, Page Readiness & Async Loading States, Form & Error Feedback Visibility, and Agent Discovery Standards (WebMCP & llms.txt).
Toggle the live Agent Vision X-Ray overlay on any webpage to see valid agent targets, unlabeled blind spots, and click-blocking layers at a glance.
Updated local MCP Agent Bridge with 17 tools so desktop coding assistants can audit and fix both human UX and AI agent UX automatically.

Core Capabilities:
Instant 1-Second Audits: Run deterministic WCAG 2.2 AA accessibility checks or the 6-metric Agent Experience (AX) audit in one second with zero AI wait time.
Business & Goal Context: Evaluate pages against your primary conversion goals, non-negotiable must-haves, marketing metrics, and custom department perspectives.
Sectoral UX Rule Packs: Audit with built-in packs for General Usability (Nielsen's 10), E-Commerce & Checkout, SaaS & Dashboards, and Fintech & Banking — or import your own custom JSON rule packs.
Synthetic User Personas: Test pages through First-Time Visitor, Power User, Accessibility User, and up to 5 custom user personas.
Visual Flow Builder: Map multi-page user journeys on an interactive canvas, import open tabs, and identify drop-off friction across steps.
Live Page Overlays: View severity Issue Heatmaps, Agent Vision X-Ray markers, hover-to-highlight element borders, and numbered visual audit screenshots.
Local or Cloud AI Choice: Run 100% locally on your own machine for free (Ollama, Apple Intelligence on macOS, or Chrome Built-in AI) or connect your own Gemini, OpenAI, or Claude API key.
Executive PDF & Markdown Reports: Export structured scorecards, 2x2 priority matrices, before/after report comparisons, and ready-to-paste code fixes.

Privacy & Security:
100% private and open source (MIT License). Zero telemetry, zero tracking, and zero middleman servers. Local analysis stays on your device, and cloud mode connects directly to your chosen AI provider using your own key.

Support & Open Source Repository:
https://github.com/synthuxapp/synthux

**Category** [REQUIRED]
Developer Tools

**Single Purpose** [REQUIRED]
Audits webpages and multi-page user flows for usability, WCAG 2.2 AA accessibility, and AI browser agent compatibility with visual overlays and exportable reports.

**Primary Language** [REQUIRED]
English (with Turkish localization in `_locales/tr`)

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon [REQUIRED] | 128×128 PNG | ✅ Ready | `extension/assets/icons/icon-128.png` |
| Screenshot 1 [REQUIRED] | 1280×800 | ✅ Ready | Store Dashboard |
| Small Promo Tile [RECOMMENDED] | 440×280 | ✅ Ready | Store Dashboard |

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `activeTab` | permissions | Allows the user to trigger a UX, WCAG, or Agent Experience audit on the currently open webpage when clicking the extension action. |
| `sidePanel` | permissions | Displays the synthux audit controls, live progress, interactive scores, and issue reports inside Chrome's Side Panel alongside the audited webpage. |
| `scripting` | permissions | Injects the local audit scanner and visual highlight/heatmap/X-Ray overlays into the webpage the user chooses to inspect. |
| `storage` | permissions | Saves user preferences, custom rule packs, custom personas, business goal profiles, and recent audit report history locally in `chrome.storage.local`. |
| `tabs` | permissions | Reads tab titles and URLs so users can import open tabs into the multi-page Flow Builder and capture viewport screenshots of audited pages. |
| `contextMenus` | permissions | Adds the "Analyze in synthux Flow" right-click menu item so users can send a page or link directly to the Flow Builder canvas. |
| `http://localhost:11434/*`, `http://127.0.0.1:11434/*` | host_permissions | Connects to the user's local Ollama AI server on their own machine for offline, private UX evaluations. |
| `http://127.0.0.1:17483/*`, `http://localhost:17483/*` | host_permissions | Connects exclusively over local loopback to the user's optional `synthux-mcp` desktop coding-agent bridge and local macOS Apple Intelligence bridge. |
| `https://api.openai.com/*`, `https://generativelanguage.googleapis.com/*`, `https://api.anthropic.com/*` | host_permissions | Allows users who opt into Bring-Your-Own-Key (BYOK) cloud mode to send audit prompts directly from their browser to OpenAI, Google Gemini, or Anthropic without any intermediary server. |
| `https://raw.githubusercontent.com/*` | host_permissions | Checks open-source version metadata from the official `synthuxapp/synthux` repository when requested. |
| `<all_urls>` | host_permissions | Required because synthux is a web development and UX/accessibility auditing tool that users run on any public website, staging environment, intranet, or localhost port from the Side Panel and multi-page Flow Builder. |

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** No — synthux has zero developer-operated servers, zero analytics, and zero telemetry. All audit data remains in local browser storage (`chrome.storage.local`) or is sent directly by the user's browser to the local or BYOK AI endpoint explicitly configured by the user.

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL** [REQUIRED]
https://synthux.app/privacy

## Distribution

**Visibility**: Public
**Regions**: All regions

## Developer Info

**Publisher Name** [REQUIRED]
synthuxapp

**Contact Email** [REQUIRED]
ufuk@ufukaydin.com

**Support URL / Email** [RECOMMENDED]
https://github.com/synthuxapp/synthux/issues

**Homepage URL** [RECOMMENDED]
https://synthux.app

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 2.3.2 | 2026-12-27 | Updated localized Chrome Web Store ASO display title (`synthux: AI UX, WCAG & Agent Experience (AX) Audit` / TR: `synthux: AI UX, WCAG ve Ajan Deneyimi (AX) Denetimi`), added `short_name: "synthux"`, and synchronized `v2.3.2` across Extension, `synthux-mcp@2.3.2`, and `synthux.app` SEO/GEO discovery surfaces. | Ready for Upload (`synthux-v2.3.2.zip`) |
| 2.3.0 | 2026-12-20 | Added 6-Metric AX (Agent Experience) Test Engine, Instant AX (1s) mode, live Agent Vision (AX X-Ray) page overlay, AX Token/Cost simulation, PDF/Markdown v2.3 AX scorecards, and 17-tool MCP Server parity (`synthux_run_ax_audit`) with zero new manifest permissions. | Submitted |
| 2.2.0 | 2026-11-20 | Business & Goal Context engine, Custom Departments, Flow Builder 2.0, Instant WCAG (1s), Before/After Report Diff, and 16-tool MCP parity. | Published |
| 2.1.1 | 2026-11-09 | Apple Intelligence (`FoundationModels`) & Chrome Built-in AI (`Gemini Nano`) providers. | Published |
| 2.1.0 | 2026-11-09 | Model Context Protocol (`synthux-mcp`) Server & Chrome Extension Agent Bridge. | Published |
| 2.0.0 | 2026-11-01 | Sectoral Rule Packs, Custom JSON plugins, and Enhanced PDF/Markdown v2.0 reporting. | Published |
