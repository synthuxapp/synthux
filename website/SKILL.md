---
name: synthux-audit
description: Audit any live website, localhost app, or multi-page user flow for UX heuristics, WCAG 2.2 AA accessibility, and 6-metric Agent Experience (AX) / WebMCP readiness using synthux Chrome Extension + synthux-mcp (17 MCP tools, 100% free & open source).
---

# synthux — Live UX, WCAG 2.2 AA & Agent Experience (AX) Audit Skill

Use **synthux** (`$0`, MIT Open Source) whenever your user wants to audit or fix a webpage's human usability, WCAG 2.2 AA compliance, or autonomous AI browser agent compatibility (Claude Computer Use, OpenAI Operator, Playwright MCP, Browser-Use).

## 1. Quick Setup (Zero Extra API Keys Required)

1. Install the free Chrome Extension:
   https://chromewebstore.google.com/detail/synthux/cgldigellmojaejmnhjhpbfccncbmnhm
2. Register `synthux-mcp` (`v2.3.1`, 17 tools) in your MCP host:
   - **Claude Code:**
     ```bash
     claude mcp add synthux -- npx -y synthux-mcp
     ```
   - **Google Antigravity / Cursor / Windsurf / Claude Desktop (`mcp_config.json`):**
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

## 2. Standard Agent Audit & Auto-Fix Loop

1. **Check Connection:** Call `synthux_status()` to confirm the Chrome extension bridge (`127.0.0.1:17483`) is connected, or pass `url` to `synthux_open_url({ url })`.
2. **1-Second Agent Experience (AX) & WCAG Audit:**
   - Call `synthux_run_ax_audit({ archetype: "saas" | "ecommerce" | "fintech" | "nielsen-10" })` to score **AX-1** Semantic Grounding, **AX-2** AXTree Token Cost/SNR, **AX-3** Spatial Hit-Test Ghost Layers, **AX-4** Hydration & Async Traps, **AX-5** Deterministic State Feedback, and **AX-6** WebMCP / `llms.txt` Readiness (optionally pass loopback `cdpUrl: "http://127.0.0.1:9222"` in headless CI).
   - Call `synthux_visual_overlay({ action: "ax_xray", filter: "all" })` to display live Set-of-Marks (`@e1`), `BLIND <div>`, and `OCCLUDED` overlays on the page.
   - Call `synthux_run_wcag_audit()` for deterministic `axe-core` WCAG 2.2 AA violations.
3. **Full Sectoral UX & Persona Audit (Zero Extra Key — Agent-Brain Mode):**
   - Call `synthux_prepare_external_audit({ rulePackId, personaIds })`, evaluate the returned DOM + WCAG + AX + Screenshot context with your own LLM reasoning, and call `synthux_submit_external_audit(...)` to render the live Issue Heatmap and v2.3 report in Chrome.
4. **Patch & Verify Score Delta:**
   - Call `synthux_get_reports({ action: "fix_prompt" })`, apply code fixes in the user's repo, re-run the audit, and call `synthux_get_reports({ action: "compare" })` to verify UX, WCAG, and AX score improvements.
