# synthux-mcp — Official Model Context Protocol (MCP) Server & AX Test Engine (`v2.3.2`)

Connect desktop AI coding agents (**Google Antigravity**, **Claude Code / Claude Desktop**, **Cursor**, **OpenAI Codex**, **Windsurf**, or **Local LLM MCP Hosts**) directly to the **synthux: AI UX, WCAG & Agent Experience (AX) Audit** Chrome Extension, **`axe-core` WCAG 2.2 AA Engine**, and **6-Metric AX Test Engine**.

- **Website:** [https://synthux.app](https://synthux.app)
- **AX Engine Guide:** [https://synthux.app/solutions/agent-experience-ax-audit](https://synthux.app/solutions/agent-experience-ax-audit)
- **MCP Integration Guide:** [https://synthux.app/solutions/mcp-agentic-ux-audit](https://synthux.app/solutions/mcp-agentic-ux-audit)
- **Chrome Extension (Free):** [synthux: AI UX, WCAG & Agent Experience (AX) Audit on Chrome Web Store](https://chromewebstore.google.com/detail/synthux/cgldigellmojaejmnhjhpbfccncbmnhm)
- **LLM Reference:** [llms-full.txt](https://synthux.app/llms-full.txt) · **GitHub:** [synthuxapp/synthux](https://github.com/synthuxapp/synthux)

---

## What's New in v2.3 — AX (Agent Experience) Engine & Agent Vision X-Ray

Autonomous browser agents (**Claude Computer Use**, **OpenAI Operator**, **Playwright MCP**, **Browser-Use**) perceive web pages through the **Accessibility Tree (`AXTree`)** and **Screen Coordinates (`Vision + Spatial Hit-Testing`)** — not visual CSS polish. `synthux-mcp v2.3` adds deterministic 1-second AX auditing (`synthux_run_ax_audit`) and live **Agent Vision (`ax_xray`)** overlays across **6 concrete engineering metrics**, calibrated automatically per application archetype (`nielsen-10`, `saas`, `ecommerce`, `fintech`):

| Metric | General | SaaS | E-Com | Fintech | What It Measures |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **AX-1: Semantic Grounding & Locator Uniqueness** | 22% | **24%** | 20% | 20% | Clickable `<div onClick>` / `cursor:pointer` traps missing ARIA roles/focus, unnamed icon buttons, and duplicate `role + name` collisions breaking `getByRole`. |
| **AX-2: AXTree SNR & Token Cost** | 18% | **22%** | 16% | 14% | Serialized AXTree token footprint per agent step, meaningful-to-total node SNR, unhidden decorative `<svg>` noise, unvirtualized lists, and USD/step cost across Claude Sonnet 4.6, GPT-4.1, and Gemini 2.5. |
| **AX-3: Spatial Hit-Test & Ghost Layers** | 20% | 16% | **24%** | 18% | Center-coordinate `elementsFromPoint` hit-testing on viewport targets to detect transparent overlays, sticky headers/cookie bars, `<24×24px` VLM misclick targets, and crowded controls. |
| **AX-4: Hydration & Async State Traps** | 16% | 16% | 16% | 18% | React/Next.js/Vue `MAIN`-world listener probe catching SSR dead-click windows, CLS coordinate drift, and skeletons/spinners lacking `aria-busy="true"` or `role="progressbar"`. |
| **AX-5: Deterministic State & Feedback** | 14% | 14% | 14% | **20%** | `aria-expanded` / `aria-selected` / `aria-checked` state sync on disclosures/tabs/switches, `<label for>` bindings, synthetic input traps, and live `role="alert"` / `role="status"` containers. |
| **AX-6: Agentic Protocols (`WebMCP` & `llms.txt`)** | 10% | 8% | 10% | 10% | W3C **WebMCP (`navigator.modelContext`)** client tool registrations, same-origin `/llms.txt` discovery, and `Schema.org` JSON-LD `potentialAction` blocks, plus modal wall & opaque iframe friction penalties. |

---

## Quick Setup (`mcp_config.json`)

### Option 1 — `npx` (Google Antigravity, Claude Desktop, Cursor, Windsurf, Codex)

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

### Option 2 — Claude Code CLI One-Liner

```bash
claude mcp add synthux -- npx -y synthux-mcp
```

### Option 3 — Streamable HTTP Transport

Start the local daemon (`npx -y synthux-mcp`), then connect any Streamable HTTP MCP client to:

```json
{
  "mcpServers": {
    "synthux": {
      "url": "http://127.0.0.1:17483/mcp"
    }
  }
}
```

---

## Architecture, Security & 3 Evaluation Modes

- **Dual MCP Transport:** Zero-dependency Node.js (`>=18`) server supporting both **Stdio** (`npx -y synthux-mcp`) and **Streamable HTTP** (`http://127.0.0.1:17483/mcp`).
- **Live Chrome Extension Bridge:** Connects to the synthux MV3 Chrome Extension over loopback WebSocket (`ws://127.0.0.1:17483/ws`) to inspect real authenticated tabs and localhost dev servers with **zero Chrome `"debugger"` permission**.
- **Three Evaluation Modes:**
  1. **1-Second Deterministic AX & WCAG Mode (`v2.3`):** Call `synthux_run_ax_audit` (via the Chrome Extension Bridge or optional direct loopback CDP `cdpUrl: "http://127.0.0.1:9222"` querying `Accessibility.getFullAXTree`) and `synthux_run_wcag_audit` for instant engineering diagnostics with zero LLM latency.
  2. **Agent-Brain Mode (Zero Extra API Keys):** Your connected MCP Agent calls `synthux_prepare_external_audit` to gather the live DOM, `axe-core` WCAG 2.2 AA results, 6-metric AX scorecard, full-page screenshot, Sectoral Rule Pack, and Business Context prompts — evaluates them with its own intelligence — and calls `synthux_submit_external_audit` to render live Issue Heatmaps, annotated screenshots, and Enhanced v2.3 Markdown/JSON/PDF reports in Chrome.
  3. **Extension AI Engine Mode:** Trigger `synthux_run_ux_audit` (`quick`, `deep`, `custom`, `wcag-only`, `ax-only`) using the extension's configured **Local Ollama (`gemma4`, `qwen3.8`, `deepseek-r1`)**, ** Apple Intelligence (macOS 26/27 `FoundationModels`)**, **Chrome Built-in AI (`window.LanguageModel`)**, or **Cloud BYOK (`Gemini`, `OpenAI`, `Claude`)**.
- **Native macOS Apple Intelligence Bridge (`apple-fm-bridge.swift`):** Automatically compiles and caches a native Swift bridge to Apple's `FoundationModels.framework`, exposing `/apple-fm/*`, Ollama-compatible `/api/*`, and OpenAI-compatible `/v1/chat/completions` endpoints on `127.0.0.1:17483`.
- **Hardened Loopback Security:** Strictly bound to `127.0.0.1` (never `0.0.0.0`), strict `Origin` CSRF firewall blocking all `http://` and `https://` web pages from accessing `/ws` or `/mcp`, optional `SYNTHUX_MCP_TOKEN` pairing secret, automatic API key redaction, and zero telemetry.

---

## Common MCP Agent Workflows

```javascript
// 1. Open or focus your target URL in Chrome
await callTool("synthux_open_url", { url: "http://localhost:3000" });

// 2. Run 1-second 6-metric AX (Agent Experience) audit calibrated for SaaS
//    (Optionally pass cdpUrl: "http://127.0.0.1:9222" for direct loopback CDP AXTree inspection)
await callTool("synthux_run_ax_audit", { archetype: "saas" });

// 3. Project live Agent Vision X-Ray onto the webpage (@e1 Set-of-Marks, BLIND divs, OCCLUDED layers)
await callTool("synthux_visual_overlay", { action: "ax_xray", filter: "all" });

// 4. Run 1-second deterministic axe-core WCAG 2.2 AA compliance audit
await callTool("synthux_run_wcag_audit", {});

// 5. Generate ready-to-apply remediation instructions & verify Before/After score deltas
await callTool("synthux_get_reports", { action: "fix_prompt" });
await callTool("synthux_get_reports", { action: "compare" });
```

---

## Available MCP Tools (17 Tools)

| Tool | Description |
| :--- | :--- |
| `synthux_status` | Check MCP bridge, Chrome extension connection, active tab, Rule Packs, Personas, and AI status |
| `synthux_open_url` | Open or navigate a Chrome tab to a target URL and wait for load completion |
| `synthux_list_tabs` | List open web tabs in Chrome (`http://` and `https://`) |
| `synthux_scan_page` | Extract DOM structure, headings, landmarks, forms, navigation, CTAs, contrast, AX telemetry, and performance |
| `synthux_run_wcag_audit` | Run deterministic DOM accessibility checks + live `axe-core` WCAG 2.2 AA audit |
| `synthux_run_ax_audit` | Run the 6-metric **AX (Agent Experience) Test Engine** (Semantic Grounding, AXTree Token/SNR Cost, Spatial Hit-Test & Ghost Layers, Hydration/Async Traps, Deterministic State Feedback, WebMCP/`llms.txt`) via Extension Bridge, Direct Loopback CDP (`cdpUrl`), or standalone engine |
| `synthux_run_ux_audit` | Run full autonomous UX audit (`quick`, `deep`, `custom`, `wcag-only`, `ax-only`) via Local Ollama, Apple Intelligence, Chrome AI, or BYOK Cloud API |
| `synthux_prepare_external_audit` | Prepare DOM + WCAG + AX + Screenshot + Sectoral Rule Pack + Business Context prompts for external MCP Agent-Brain evaluation |
| `synthux_submit_external_audit` | Submit external MCP Agent evaluations to render live Heatmap, Annotated Screenshot, and v2.3 Report in Chrome |
| `synthux_run_flow_audit` | Run multi-page Flow Builder 2.0 user journey evaluation across 2+ URLs |
| `synthux_visual_overlay` | Trigger live `highlight`, `heatmap`, `ax_xray` (Agent Vision Set-of-Marks & Ghost Layers), `clear_ax_xray`, `clear_all`, `annotated_screenshot`, or `full_screenshot` |
| `synthux_manage_rule_packs` | List, inspect, import/validate custom JSON rule packs, or delete custom rule packs |
| `synthux_manage_personas` | List, create custom synthetic user personas, or delete custom personas |
| `synthux_manage_business_context` | Manage Company/Product Goal Context, Must-Haves (`PASS / PARTIAL / MISSING`), Metrics, Custom Departments, and discovery questions |
| `synthux_manage_flows` | Read, add/edit/remove steps, connectors, notes, auto-layout, and save/load Flow Builder 2.0 canvases |
| `synthux_configure_ai` | Configure Local Ollama, Apple Intelligence, Chrome Built-in AI, or Cloud AI provider settings and test connectivity |
| `synthux_get_reports` | Retrieve latest report, history, Flow reports, Before vs After comparison (`compare` with UX/WCAG/AX deltas), AI Fix Prompt (`fix_prompt`), or workspace backup |

---

## License

MIT © [synthuxapp](https://github.com/synthuxapp/synthux)
