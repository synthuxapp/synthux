<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="extension/assets/logo.svg" />
    <source media="(prefers-color-scheme: light)" srcset="extension/assets/logo-dark.svg" />
    <img src="extension/assets/logo-dark.svg" alt="synthux" height="48" />
  </picture>
</p>

<p align="center"><strong>AI-powered UX, WCAG 2.2 AA &amp; Agent Experience (AX) audit in your browser and via MCP. Open source.</strong></p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/synthux/cgldigellmojaejmnhjhpbfccncbmnhm">Chrome Web Store</a> ·
  <a href="https://synthux.app">Website</a> ·
  <a href="https://synthux.app/solutions/agent-experience-ax-audit">AX Engine Guide</a> ·
  <a href="https://www.npmjs.com/package/synthux-mcp">npm (<code>synthux-mcp</code>)</a> ·
  <a href="https://synthux.app/llms-full.txt">llms-full.txt</a> ·
  <a href="https://github.com/synthuxapp/synthux/releases">Releases</a> ·
  <a href="https://github.com/synthuxapp/synthux/issues">Issues</a>
</p>

---

## What is synthux?

**synthux** (**`synthux: AI UX, WCAG & Agent Experience (AX) Audit`** on Chrome Web Store) is an open-source Chrome extension (`v2.3.2`) and 17-tool Model Context Protocol server (`synthux-mcp@2.3.2`) that audits any webpage, authenticated web app, localhost build, or multi-page user journey for **two audiences at once**:

1. **Human Users (UX, Business Goals & WCAG 2.2 AA):** Evaluates pages with **Sectoral UX Rule Packs** (Nielsen's 10, SaaS, E-Commerce, Fintech, or custom JSON packs), **Synthetic User Personas**, multi-page **Flow Builder 2.0**, **Business & Must-Haves Alignment**, and deterministic **`axe-core` WCAG 2.2 AA** checks.
2. **Autonomous AI Browser Agents (AX — Agent Experience & WebMCP):** Evaluates how **Claude Computer Use**, **OpenAI Operator**, **Playwright MCP**, and **Browser-Use** agents perceive and operate your UI across the **Accessibility Tree (`AXTree`)** and **Screen Coordinates (`Vision + Spatial Hit-Testing`)** in 1 second — complete with a live **Agent Vision (AX X-Ray)** overlay on any webpage.

Run 100% locally for free with **Ollama**, ** Apple Intelligence** (macOS 26/27 built-in `FoundationModels`), or **Chrome Built-in AI** (Gemini Nano `window.LanguageModel`), connect your own **BYOK Cloud API key** (Gemini, OpenAI, Claude), or orchestrate everything from **Google Antigravity**, **Claude Code/Desktop**, **Cursor**, **OpenAI Codex**, or **Windsurf** via `npx -y synthux-mcp`.

## Features

- **AX (Agent Experience) 6-Metric Test Engine (`v2.3.0`)** — Deterministic 1-second engineering audit for autonomous AI browser agents across **AX-1** Semantic Grounding, **AX-2** AXTree SNR & Token Cost/Step, **AX-3** Spatial Hit-Test & Ghost Layer Occlusion, **AX-4** Hydration & Async State Traps, **AX-5** Deterministic State/Form Feedback, and **AX-6** Agentic Protocols (`WebMCP` `navigator.modelContext` & `/llms.txt`)
- **Live Agent Vision (AX X-Ray) Overlay (`v2.3.0`)** — Toggle `Agent X-Ray` on any webpage to inspect green Set-of-Marks (`@e1 button "Checkout"`), purple `BLIND <div>` traps, and red striped `OCCLUDED` ghost layers with an interactive `All / SoM / Blind / Occluded` HUD
- **17-Tool MCP Server & AI Agent Bridge (`synthux-mcp v2.3.2`)** — Let Google Antigravity, Claude Desktop/Code, Cursor, OpenAI Codex, or Windsurf control 100% of synthux over Stdio or Streamable HTTP (`127.0.0.1:17483`), including `synthux_run_ax_audit` (Extension Bridge or optional Direct Loopback CDP `cdpUrl`) and `ax_xray`
- **Business, Goal & Department Context (`v2.2.0`)** — Evaluate pages and flows against primary conversion goals, non-negotiable Must-Haves (`PASS / PARTIAL / MISSING` verification table), marketing metrics, and 5 built-in + custom department lenses
- **Multi-Provider Local & Cloud AI** — **Ollama** (`gemma4`, `gemma4:e4b`, `qwen3.8`, `llama4:scout`, `deepseek-r1`), **Apple Intelligence** (macOS `FoundationModels` / Private Cloud Compute), **Chrome Built-in AI** (Gemini Nano), **Google Gemini**, **OpenAI**, **Anthropic Claude**
- **Sectoral Rule Packs & Plugin Ecosystem** — Built-in packs for General UX (Nielsen's 10), E-Commerce & Checkout, SaaS & Dashboards, and Fintech & Banking — plus custom `.json` rule pack import
- **Flow Builder 2.0** — Visual canvas for multi-page user journey analysis with Open Browser Tabs import, step goals, drop-off metrics, transition inspection, auto-layout, and Flow JSON import/export
- **Instant WCAG 2.2 AA & Instant AX (1-Second Scans)** — Run deterministic `axe-core` WCAG 2.2 AA or 6-metric AX audits in 1 second with zero LLM wait time
- **Before vs After Report Comparison (Audit Diff) & AI Fix Prompt** — Compare any two audits to track UX, WCAG, and AX score deltas, resolved issues, and regressions; copy structured remediation prompts for coding agents in one click
- **Enhanced v2.3 PDF & Markdown Export** — Executive KPI & AX Engineering scorecards, AXTree token/USD per-step cost simulations, business goal checklists, annotated viewport issue maps, and 2×2 Impact × Effort priority matrix
- **100% Private & Zero-Debugger MV3 Safe** — Zero telemetry, zero middleman servers, and zero intrusive Chrome `"debugger"` permission required

---

## AX (Agent Experience) Test Engine — UX for AI Browser Agents (`v2.3`)

An autonomous browser agent (**Claude Computer Use**, **OpenAI Operator**, **Playwright MCP**, **Browser-Use**) does not "see" CSS visual polish like a human. It reads one or both of two channels:
1. **Accessibility Tree (`AXTree`)** — semantic roles, accessible names, states, and landmarks
2. **Screen Coordinates (`Vision + Bounding Boxes`)** — center-point `(x, y)` click dispatch

Modern React/Next.js interfaces that look sleek to human eyes frequently stall agents inside unnamed `<div onClick>` wrappers, click-intercepting ghost layers, bloated SVG DOM trees, and unhydrated SSR dead-click windows. synthux measures **6 concrete engineering metrics**, automatically calibrating weights to your active Sectoral Rule Pack:

| Code | Engineering Metric | General (`nielsen-10`) | SaaS (`saas`) | E-Commerce (`ecommerce`) | Fintech (`fintech`) | What synthux Measures & Flags |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **AX-1** | **Semantic Grounding & Locator Uniqueness** | 22% | **24%** | 20% | 20% | Clickable `<div onClick>` / `cursor:pointer` traps missing ARIA roles or keyboard focus, unnamed icon-only buttons, and duplicate `role + name` collisions (e.g., 12 identical `"Edit"` buttons) that break `getByRole`. |
| **AX-2** | **AXTree Signal-to-Noise Ratio & Token Cost** | 18% | **22%** | 16% | 14% | Serialized AXTree token footprint per agent step, meaningful-to-total AX node SNR, unhidden decorative `<svg>` noise (`aria-hidden="true"` missing), unvirtualized lists, and estimated USD/step cost across Claude Sonnet 4.6, GPT-4.1, and Gemini 2.5. |
| **AX-3** | **Spatial Hit-Test & Ghost Layer Occlusion** | 20% | 16% | **24%** | 18% | Center-coordinate `elementsFromPoint` hit-testing across visible interactive targets to expose transparent modal backdrops, sticky headers/cookie bars intercepting clicks, `<24×24px` VLM misclick targets, and crowded controls. |
| **AX-4** | **Hydration Readiness & Async State Traps** | 16% | 16% | 16% | 18% | `MAIN`-world React/Next.js/Vue listener probe catching SSR hydration dead-click windows, Cumulative Layout Shift (CLS) coordinate drift, and skeletons/spinners lacking `aria-busy="true"` or `role="progressbar"`. |
| **AX-5** | **Deterministic Action Feedback & State** | 14% | 14% | 14% | **20%** | Disclosures/tabs/switches missing `aria-expanded` / `aria-selected` / `aria-checked`, inputs missing programmatic `<label for>`, synthetic custom select traps, and missing live `role="alert"` / `role="status"` feedback regions. |
| **AX-6** | **Agentic Protocols (`WebMCP` & `llms.txt`)** | 10% | 8% | 10% | 10% | Native W3C **WebMCP (`navigator.modelContext`)** client tool registrations, same-origin `/llms.txt` discovery indexes, and `Schema.org` JSON-LD `potentialAction` metadata, while penalizing blocking modal walls and opaque cross-origin iframes. |

- **Chrome Web Store Safe by Design:** Computes W3C Accessible Names/Roles, spatial `elementsFromPoint` occlusion, and non-mutating `MAIN`-world signals with **zero new manifest permissions** (no `"debugger"` banner).
- **Optional Headless / CI Direct CDP Mode (`mcp/ax-cdp.js`):** In Node.js or CI workflows, pass `cdpUrl: "http://127.0.0.1:9222"` to `synthux_run_ax_audit` to query raw Chromium `Accessibility.getFullAXTree` directly over loopback.
- **Learn more:** [Agent Experience (AX) Audit & WebMCP Guide on synthux.app](https://synthux.app/solutions/agent-experience-ax-audit)

---

## Quick Start

### Option A — Local AI (Free)

**1. Install [Ollama](https://ollama.com)**

```bash
# macOS
brew install ollama
```

**2. Pull a model**

```bash
ollama pull gemma4         # Gemma 4 — recommended (Multimodal Vision)
ollama pull gemma4:e4b     # Gemma 4 E4B — fast, low RAM vision model
ollama pull qwen3.8        # Qwen 3.8 — top structured JSON & code fixes
ollama pull qwen3.5        # Qwen 3.5 — multimodal vision alternative
ollama pull llama4:scout   # Meta Llama 4 Scout — multimodal MoE
ollama pull deepseek-r1    # DeepSeek R1 — deep reasoning model
```

**3. Enable CORS**

```bash
# macOS
launchctl setenv OLLAMA_ORIGINS "*"
# Then quit and reopen Ollama
```

```bash
# Linux
export OLLAMA_ORIGINS="*" && ollama serve
```

```powershell
# Windows
[Environment]::SetEnvironmentVariable("OLLAMA_ORIGINS", "*", "User")
# Then restart Ollama
```

> **Ollama updates may reset this setting.** If you get a CORS error after updating, repeat and restart. synthux detects this automatically and shows a fix wizard.

### Option A2 — Built-in OS & Browser AI (Free, Zero Model Download)

- ** Apple Intelligence (macOS 26 / 27 `FoundationModels`):**
  1. Ensure Apple Intelligence is enabled in **System Settings → Apple Intelligence & Siri** on an Apple Silicon Mac (M1+).
  2. Start the local synthux bridge: `npx -y synthux-mcp` (or `npm run mcp`).
  3. In synthux **Settings → AI Provider**, select ** Apple Intelligence (macOS)** (`apple-on-device`, `apple-pcc`, or `apple-content-tagging`).
- **🌐 Chrome Built-in AI (Gemini Nano `window.LanguageModel`):**
  1. In Chrome 138+, enable `chrome://flags/#optimization-guide-on-device-model` (**Enabled BypassPerfRequirement**) and `chrome://flags/#prompt-api-for-gemini-nano` (**Enabled**), then relaunch Chrome.
  2. In synthux **Settings → AI Provider**, select **🌐 Chrome Built-in AI** (`gemini-nano`). Runs 100% inside the browser with no external process or API key.

### Option B — Cloud API (BYOK)

No local setup needed. Enter your API key in Settings:

| Provider | Models | Cost (Quick scan) |
|:--|:--|:--|
| **Google Gemini** | Gemini 2.5 Flash, Pro | ~$0.05 |
| **OpenAI** | GPT-5.4, GPT-5.4-mini | ~$0.15 |
| **Anthropic** | Claude Sonnet 4.6, Haiku 4.5 | ~$0.20 |

### Install Extension

**Option 1 — Chrome Web Store** (recommended)

[**Install from Chrome Web Store**](https://chromewebstore.google.com/detail/synthux/cgldigellmojaejmnhjhpbfccncbmnhm)

**Option 2 — From Source** (for development)

1. Clone: `git clone https://github.com/synthuxapp/synthux.git`
2. Run `npm install && npm run build`
3. Open Chrome → `chrome://extensions`
4. Enable **Developer mode**
5. Click **Load unpacked** → Select the `extension/` folder

### Analyze

1. Navigate to any website
2. Open the **synthux** Side Panel
3. Click **Instant AX (1s)** or **Instant WCAG (1s)** for immediate deterministic diagnostics — or choose **Quick / Deep / Custom** and click **Analyze Page** for a full AI UX + WCAG + AX evaluation
4. Toggle **Heatmap** or **Agent X-Ray** on the live page, filter issues, copy the **AI Fix Prompt**, or export **PDF / Markdown**

---

## MCP Server & AI Coding Agents (`synthux-mcp v2.3.2`)

Desktop AI coding agents (**Google Antigravity**, **Claude Desktop**, **Claude Code**, **Cursor**, **OpenAI Codex**, **Windsurf**) and local LLM MCP hosts can control `synthux` end-to-end via the **Model Context Protocol (MCP)**.

### 1. Add to your Agent's `mcp_config.json` (Stdio)

```json
{
  "mcpServers": {
    "synthux": {
      "command": "npx",
      "args": ["-y", "synthux-mcp"]
    }
  }
}
```

Or install in one command for **Claude Code**:

```bash
claude mcp add synthux -- npx -y synthux-mcp
```

Or connect via **Streamable HTTP** (`http://127.0.0.1:17483/mcp`) after starting `npx -y synthux-mcp`.

### 2. Three Evaluation Modes

- **Deterministic 1-Second AX & WCAG Mode (`v2.3`):** Call `synthux_run_ax_audit` (via Chrome Extension Bridge or optional loopback `cdpUrl`) and `synthux_run_wcag_audit` for instant engineering & accessibility diagnostics, then call `synthux_visual_overlay({ action: "ax_xray" })` to project live Set-of-Marks and Ghost Layer boxes onto the page.
- **Agent-Brain Mode (Zero Extra API Keys Needed):** Call `synthux_prepare_external_audit` to capture the live DOM, `axe-core` WCAG 2.2 AA violations, 6-metric AX scorecard, full-page screenshot, and Sectoral Rule Pack + Business Context prompts; evaluate with your host IDE/agent LLM; then call `synthux_submit_external_audit` to render the live Issue Heatmap and sync the v2.3 report to the Chrome Side Panel.
- **Extension AI Engine Mode:** Call `synthux_run_ux_audit` (`quick`, `deep`, `custom`, `wcag-only`, `ax-only`) to run the extension's configured provider (Local Ollama, Apple Intelligence, Chrome Built-in AI, or Cloud BYOK).

### 3. Available MCP Tools (17 Tools)

| Tool | Description |
|:--|:--|
| `synthux_status` | Live WebSocket bridge status, active AI provider, rule packs, personas, and security boundary |
| `synthux_open_url` | Open or navigate a Chrome tab to a target URL and wait for load completion |
| `synthux_list_tabs` | List open audit-eligible Chrome tabs (`http://` & `https://`) |
| `synthux_scan_page` | Extract DOM structure, headings, landmarks, forms, contrast, AX telemetry, navigation, and performance |
| `synthux_run_wcag_audit` | Run deterministic DOM accessibility checks + live `axe-core` WCAG 2.2 AA compliance audit |
| `synthux_run_ax_audit` | Run the 6-metric **AX (Agent Experience) Test Engine** (Semantic Grounding, AXTree Token Cost, Hit-Test Ghost Layers, Hydration Traps, State Feedback, WebMCP/`llms.txt`) via Extension Bridge, Direct CDP (`cdpUrl`), or standalone mode |
| `synthux_run_ux_audit` | Execute full UX audit (`quick`, `deep`, `custom`, `wcag-only`, `ax-only`) with Rule Packs & Synthetic Personas |
| `synthux_prepare_external_audit` | Capture DOM + WCAG + AX + Screenshot + Rule Pack + Business Context prompts for host Agent-Brain evaluation |
| `synthux_submit_external_audit` | Compile Agent-Brain findings into a v2.3 report, render live Heatmap, and sync to the Chrome Side Panel |
| `synthux_run_flow_audit` | Run multi-page User Journey (Flow Builder 2.0) analysis across 2+ URLs |
| `synthux_visual_overlay` | Trigger live `highlight`, `heatmap`, `ax_xray` (Agent Vision Set-of-Marks & Ghost Layers), `clear_ax_xray`, `clear_all`, `annotated_screenshot`, or `full_screenshot` |
| `synthux_manage_rule_packs` | List, inspect, import/validate custom `.json` Sectoral Rule Packs, or delete custom rule packs |
| `synthux_manage_personas` | List, create custom synthetic user personas, or delete custom personas |
| `synthux_manage_business_context` | Manage Company/Product Goal Context, Must-Haves, Metrics, Custom Departments, and generate user discovery questions |
| `synthux_manage_flows` | Read, add/edit/remove steps, connectors, notes, auto-layout, and save/load Flow Builder 2.0 canvases |
| `synthux_configure_ai` | Configure Local Ollama, Apple Intelligence, Chrome Built-in AI, or Cloud AI settings and test connectivity |
| `synthux_get_reports` | Retrieve latest report, history, Flow reports, Before vs After comparison (`compare`), AI Fix Prompt (`fix_prompt`), or workspace backup |

See [`mcp/README.md`](mcp/README.md) for full protocol, Direct CDP, and security details.

---

## Page Overlay System

After analysis, synthux projects interactive visual diagnostics directly onto the live webpage via `overlay-manager.js`:

- **Agent Vision (AX X-Ray) (`v2.3.0`)** — Toggle `Agent X-Ray` to visualize the page through an AI browser agent's eyes:
  - **Green Set-of-Marks (`@e1 button "Add to Cart"`):** Cleanly grounded & center hit-test verified agent targets
  - **Purple Dashed Blind-Spot Boxes (`BLIND <div>`):** Interactive containers missing ARIA roles or accessible names
  - **Red Striped Occlusion Boxes (`OCCLUDED`):** Controls whose center coordinate is intercepted by an overlapping ghost layer
  - **Live Filter HUD:** Filter markers on the page by `All`, `SoM`, `Blind`, or `Occluded` with live `AX Score` and `Tokens/Step` badges
- **Issue Heatmap Toggle** — Render a canvas-based severity heatmap over problem areas on the page
- **Hover-to-Highlight** — Hover any issue in the Side Panel report to highlight the affected DOM element with a severity-colored border and tooltip
- **Annotated Screenshot** — Capture viewport PNGs with numbered severity markers embedded directly into PDF exports

## Vision Analysis

When enabled, synthux captures a full-page screenshot and sends it alongside DOM + WCAG + AX telemetry to vision-capable AI models to evaluate visual hierarchy, color harmony, whitespace balance, CTA prominence, and typography. Toggle in **Settings → Analysis → Screenshot Analysis**.

## Flow Builder 2.0

Map and analyze complete multi-page user journeys across connected URLs:

- **Visual Canvas & Open Tab Picker** — Import open browser tabs, auto-layout nodes horizontally, and connect steps
- **Step & Transition Inspector** — Define per-step conversion goals (`stepGoal`), drop-off metrics, and transition triggers
- **Cross-Page AI Evaluation** — Audit navigation consistency, visual coherence, terminology, and persona friction across steps
- **JSON Import/Export & MCP Sync** — Save/load multiple flows or drive the canvas programmatically via `synthux_manage_flows`

## Architecture

```
Desktop AI Agent (Antigravity / Claude Code / Cursor / Codex)
    ↕ Stdio or Streamable HTTP (127.0.0.1:17483/mcp)
synthux-mcp Server (17 Tools + Optional Loopback CDP + macOS Apple FM Swift Bridge)
    ↕ Hardened Loopback WebSocket (ws://127.0.0.1:17483/ws)
Extension Service Worker (MV3 Background + MAIN-World Static Agent Probe)
    ↕ Chrome Messaging
Content Script (DOM + axe-core WCAG 2.2 AA + W3C AccName & Hit-Test AX Telemetry) ←→ Active Page
    ↕
Side Panel UI (Lit Web Components) & Live Overlays (Heatmap + Agent Vision AX X-Ray)
    ↕
AI Provider:
  ├── Ollama (localhost:11434) — Local, free
  ├── Apple Intelligence (macOS FoundationModels) — On-device, free
  ├── Chrome Built-in AI (Gemini Nano) — In-browser, free
  └── Gemini / OpenAI / Claude — Cloud, BYOK
```

## Project Structure

```
synthuxapp/
├── extension/                    # Chrome Extension (MV3, v2.3.2)
│   ├── manifest.json             # Manifest V3 (zero debugger permission)
│   ├── background/               # Service Worker, MCP Bridge & MAIN-world AX probe
│   ├── content/                  # DOM + AX telemetry scanner & Heatmap / AX X-Ray overlays
│   ├── sidepanel/                # Side Panel UI (HTML + CSS + bundled Lit JS)
│   ├── flow/                     # Flow Builder 2.0 multi-page journey studio
│   ├── core/                     # Audit engines & report generators
│   │   ├── ax-engine.js          # 6-Metric AX (Agent Experience) Test Engine & Token Simulator
│   │   ├── analyzer.js           # Audit orchestrator (Quick, Deep, Custom, Instant WCAG, Instant AX)
│   │   ├── business-context.js   # Company, Goal, Must-Haves, Custom Depts & Report Diff engine
│   │   ├── mcp-bridge.js         # Local WebSocket bridge to synthux-mcp (127.0.0.1:17483)
│   │   ├── ai-client.js          # Multi-provider AI client abstraction
│   │   ├── providers.js          # Ollama, Apple Intelligence, Chrome AI, OpenAI, Gemini, Claude
│   │   ├── heuristics.js         # Prompt builder + structured JSON parser
│   │   ├── screenshot.js         # Full-page capture + annotated screenshots
│   │   ├── flow-manager.js       # Multi-page flow analysis orchestrator
│   │   ├── pdf-export.js         # Vector PDF v2.3 report & AX scorecard exporter
│   │   └── report-generator.js   # Markdown, JSON & AI Fix Prompt generator
│   ├── rules/                    # Sectoral Heuristic Rule Packs (nielsen-10, saas, ecommerce, fintech)
│   └── _locales/                 # Chrome i18n (en, tr)
├── mcp/                          # Model Context Protocol Server (synthux-mcp v2.3.2)
│   ├── server.js                 # 17-tool Stdio + Streamable HTTP MCP server & WS bridge
│   ├── ax-cdp.js                 # Zero-dependency loopback CDP Accessibility.getFullAXTree client
│   ├── apple-fm-bridge.swift     # Native macOS FoundationModels (Apple Intelligence) bridge
│   ├── test-suite.js             # Automated 21-test E2E, AX, CDP & Agent-Brain suite
│   ├── package.json              # Publishable npm package (npx -y synthux-mcp)
│   └── README.md                 # npm package documentation & MCP setup guide
├── src/                          # Lit Web Component sources (Scanner, Report, Settings, Score)
├── website/                      # Agent-ready site (synthux.app — WebMCP, llms.txt, llms-full.txt, 8 Solutions)
└── docs/                         # Contributor & architecture guides
```

## Development

```bash
# Install dependencies
npm install

# Build Side Panel, Flow PDF bundle & MCP CLI bundle
npm run build

# Run 21-test MCP + AX Engine + CDP automated test suite
npm run test:mcp

# Watch mode (auto-rebuild on changes)
npm run dev

# Lint extension
npm run lint:ext
```

After building, load the `extension/` folder in Chrome via `chrome://extensions` → **Load unpacked**.

## Security & Privacy

- **Privacy-first:** Local analysis via Ollama, Apple Intelligence, or Chrome Built-in AI never leaves your machine. Cloud providers connect directly using your own API key — no middleman servers.
- **Hardened Loopback MCP:** `synthux-mcp` binds exclusively to `127.0.0.1:17483`, enforces an `Origin` CSRF firewall blocking web origins, redacts stored API keys, and supports optional `SYNTHUX_MCP_TOKEN` pairing.
- **Zero telemetry:** synthux collects zero usage data, analytics, or telemetry. See [SECURITY.md](SECURITY.md) and [PRIVACY.md](PRIVACY.md).

## Roadmap

### v1.0 – v2.0.0
- [x] Chrome MV3 Extension + Local Ollama + BYOK Cloud APIs (Gemini, OpenAI, Claude)
- [x] Deterministic `axe-core` WCAG 2.2 AA compliance engine, Issue Heatmap, Hover-to-Highlight & Annotated Screenshots
- [x] Multi-page User Journey Flow Builder, Sectoral Rule Packs (`nielsen-10`, `ecommerce`, `saas`, `fintech`), custom JSON plugins, and Enhanced PDF/Markdown exports

### v2.1.0 – v2.2.0
- [x] **Model Context Protocol (`synthux-mcp`) Server & Chrome Extension Bridge** — Stdio + Streamable HTTP (`127.0.0.1:17483`) and zero-key Agent-Brain evaluation mode
- [x] **Apple Intelligence (macOS `FoundationModels`) & Chrome Built-in AI (`window.LanguageModel`)** — Free built-in OS and browser AI providers
- [x] **Business, Goal, Must-Haves & Custom Department Context + Flow Builder 2.0 + Audit Diff** — `PASS / PARTIAL / MISSING` Must-Haves verification, custom departments, Instant WCAG (1s), and Before/After report comparison

### v2.3.0 – v2.3.2 (Current)
- [x] **AX (Agent Experience) 6-Metric Engineering Test Engine (`extension/core/ax-engine.js`)** — Deterministic 1-second audit for Claude Computer Use, OpenAI Operator, Playwright MCP, and Browser-Use across Semantic Grounding (`AX-1`), AXTree SNR & Token Cost (`AX-2`), Spatial Hit-Test Ghost Layers (`AX-3`), Hydration & Async Traps (`AX-4`), Deterministic State Feedback (`AX-5`), and WebMCP / `llms.txt` (`AX-6`), calibrated per Sectoral Rule Pack
- [x] **Live Agent Vision (AX X-Ray) Page Overlay (`extension/content/overlay-manager.js`)** — Set-of-Marks (`@e1`), `BLIND <div>`, and `OCCLUDED` ghost-layer visualization with an interactive filter HUD and zero new Chrome permissions
- [x] **17-Tool MCP Server (`synthux-mcp@2.3.2`) & Optional Loopback CDP (`mcp/ax-cdp.js`)** — Added `synthux_run_ax_audit`, `ax_xray` overlay actions, raw loopback `Accessibility.getFullAXTree` support, AX score deltas in `compare`, and AX remediation items in `fix_prompt`
- [x] **Agent-Ready `synthux.app` Website & Chrome Web Store ASO Title (`v2.3.2`)** — Native W3C WebMCP (`navigator.modelContext`) client tools, `/llms.txt`, `/llms-full.txt`, `/SKILL.md`, `/.well-known/ai-catalog.json`, 8 localized Solutions guides across 6 languages, and localized store display name (`synthux: AI UX, WCAG & Agent Experience (AX) Audit`)

### Future
- [ ] **synthux insights** — Auto-fetched UX research citations from NNGroup and Baymard Institute
- [ ] Interactive guided walkthrough mode on live pages

## Contributing & License

Contributions are welcome! See [CONTRIBUTING.md](docs/CONTRIBUTING.md). Released under the [MIT License](LICENSE).

---

<p align="center">
  Made by <a href="https://github.com/ufhouck">Ufuk Aydın</a> · <a href="https://github.com/synthuxapp">synthuxapp</a>
</p>
