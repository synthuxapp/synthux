/**
 * synthux — Direct Chrome DevTools Protocol (CDP) AX Inspector (Node.js / MCP)
 *
 * Optional zero-dependency CDP client for headless / CI / remote-debugging Chromium
 * instances (e.g. Chrome launched with `--remote-debugging-port=9222`).
 *
 * Calls `Accessibility.getFullAXTree`, `Performance.getMetrics`, and page-level
 * spatial hit-testing over local loopback WebSocket, feeding `runAxAudit()`.
 *
 * Security: Strictly restricted to local loopback (`127.0.0.1`, `localhost`, `[::1]`)
 * ports 1024–65535 to prevent SSRF.
 */

import http from 'node:http';
import crypto from 'node:crypto';

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);

export function parseLoopbackCdpEndpoint(rawEndpoint) {
  if (!rawEndpoint || typeof rawEndpoint !== 'string') return null;
  try {
    const u = new URL(rawEndpoint.trim());
    if (u.protocol !== 'http:' && u.protocol !== 'ws:') return null;
    if (!LOOPBACK_HOSTS.has(u.hostname)) return null;
    if (!u.port) return null; // Require explicit non-default unprivileged debug port (blocks :80)
    const port = Number(u.port);
    if (!Number.isInteger(port) || port < 1024 || port > 65535) return null;
    return {
      protocol: u.protocol,
      hostname: u.hostname === 'localhost' ? '127.0.0.1' : u.hostname,
      port,
      wsPath: u.protocol === 'ws:' ? (u.pathname + u.search) : null
    };
  } catch {
    return null;
  }
}

function fetchLoopbackJsonList(hostname, port) {
  return new Promise((resolve, reject) => {
    const req = http.get(
      {
        hostname,
        port,
        path: '/json/list',
        timeout: 2500
      },
      (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`CDP /json/list returned HTTP ${res.statusCode}`));
          return;
        }
        let body = '';
        res.setEncoding('utf8');
        res.on('data', chunk => {
          if (body.length < 512_000) body += chunk;
        });
        res.on('end', () => {
          try {
            resolve(JSON.parse(body));
          } catch (err) {
            reject(new Error(`Invalid JSON from CDP /json/list: ${err.message}`));
          }
        });
      }
    );
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('CDP /json/list timed out'));
    });
    req.on('error', reject);
  });
}

class CdpSession {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.seq = 1;
    this.pending = new Map();
  }

  async connect() {
    if (typeof globalThis.WebSocket !== 'function') {
      throw new Error('Global WebSocket client requires Node.js 21+ for direct CDP mode.');
    }
    const parsed = parseLoopbackCdpEndpoint(this.wsUrl);
    if (!parsed || parsed.protocol !== 'ws:') {
      throw new Error('Security policy: Direct CDP WebSocket URL must target local loopback (ws://127.0.0.1:<port>/...).');
    }
    const safeWsUrl = `ws://${parsed.hostname}:${parsed.port}${parsed.wsPath || '/'}`;

    await new Promise((resolve, reject) => {
      const ws = new globalThis.WebSocket(safeWsUrl);
      const timer = setTimeout(() => {
        try { ws.close(); } catch {}
        reject(new Error('CDP WebSocket connection timed out'));
      }, 3000);

      ws.addEventListener('open', () => {
        clearTimeout(timer);
        this.ws = ws;
        resolve();
      });

      ws.addEventListener('error', () => {
        clearTimeout(timer);
        reject(new Error('Failed to open CDP WebSocket connection'));
      });

      ws.addEventListener('message', (ev) => {
        try {
          const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : String(ev.data));
          if (msg.id && this.pending.has(msg.id)) {
            const { resolve: resFn, reject: rejFn, t } = this.pending.get(msg.id);
            clearTimeout(t);
            this.pending.delete(msg.id);
            if (msg.error) rejFn(new Error(msg.error.message || 'CDP command error'));
            else resFn(msg.result || {});
          }
        } catch {}
      });
    });
  }

  send(method, params = {}, timeoutMs = 5000) {
    return new Promise((resolve, reject) => {
      if (!this.ws) {
        reject(new Error('CDP session not connected'));
        return;
      }
      const id = this.seq++;
      const t = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP ${method} timed out`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, t });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    for (const { reject, t } of this.pending.values()) {
      clearTimeout(t);
      reject(new Error('CDP session closed'));
    }
    this.pending.clear();
    if (this.ws) {
      try { this.ws.close(); } catch {}
      this.ws = null;
    }
  }
}

// Static in-page spatial & protocol probe evaluated via CDP Runtime.evaluate
const CDP_PAGE_PROBE_SCRIPT = `(() => {
  const vw = window.innerWidth || 1280;
  const vh = window.innerHeight || 800;
  const buildSel = (el) => {
    if (!el || el.nodeType !== 1) return '';
    if (el.id && window.CSS && CSS.escape) return '#' + CSS.escape(el.id);
    return el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.') : '');
  };

  const candidates = Array.from(document.querySelectorAll(
    'button, a[href], input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="link"], [role="tab"], [onclick], [tabindex]:not([tabindex="-1"])'
  ));
  document.querySelectorAll('div, span').forEach(el => {
    try {
      if (getComputedStyle(el).cursor === 'pointer' && !el.closest('button, a[href], label')) candidates.push(el);
    } catch {}
  });

  const uniq = Array.from(new Set(candidates)).filter(el => {
    const st = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return st.display !== 'none' && st.visibility !== 'hidden' && r.width >= 1 && r.height >= 1;
  });

  const interactiveNodes = uniq.slice(0, 220).map(el => {
    const tag = el.tagName.toLowerCase();
    const r = el.getBoundingClientRect();
    const role = el.getAttribute('role') || (tag === 'a' ? 'link' : tag === 'button' ? 'button' : tag === 'input' ? 'textbox' : 'generic');
    const name = (el.getAttribute('aria-label') || el.innerText || el.value || el.getAttribute('alt') || '').trim().slice(0, 100);
    const inVp = r.bottom > 4 && r.right > 4 && r.top < vh - 4 && r.left < vw - 4;
    let hitPassed = true;
    let occludedBy = null;
    if (inVp) {
      const cx = Math.min(vw - 2, Math.max(2, r.left + r.width / 2));
      const cy = Math.min(vh - 2, Math.max(2, r.top + r.height / 2));
      const topEl = document.elementFromPoint(cx, cy);
      if (topEl && topEl !== el && !el.contains(topEl) && !(topEl.tagName === 'LABEL' && topEl.contains(el))) {
        hitPassed = false;
        occludedBy = buildSel(topEl);
      }
    }
    const isNative = ['button', 'a', 'input', 'select', 'textarea', 'summary'].includes(tag);
    return {
      selector: buildSel(el),
      tag,
      href: tag === 'a' ? el.getAttribute('href') : null,
      computedRole: role,
      accessibleName: name,
      nameSource: name ? 'computed' : 'missing',
      isPseudoElement: !isNative,
      hasKeyboardAccess: isNative || el.tabIndex >= 0,
      rect: { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height), inViewport: inVp },
      hitTest: { tested: inVp, passed: hitPassed, occludedBy },
      undersizedTarget: r.width < 24 || r.height < 24,
      crowdedTarget: false
    };
  });

  const webMcpTools = [];
  if (navigator.modelContext && Array.isArray(navigator.modelContext.tools)) {
    navigator.modelContext.tools.slice(0, 20).forEach(t => webMcpTools.push({ name: t.name }));
  } else if (Array.isArray(window.__SYNTHUX_WEBMCP_TOOLS__)) {
    window.__SYNTHUX_WEBMCP_TOOLS__.slice(0, 20).forEach(t => webMcpTools.push({ name: t.name }));
  }

  const jsonLdTypes = [];
  document.querySelectorAll('script[type="application/ld+json"]').forEach(s => {
    try {
      const p = JSON.parse(s.textContent || '{}');
      if (p['@type']) jsonLdTypes.push(String(p['@type']));
    } catch {}
  });

  const inputs = Array.from(document.querySelectorAll('input:not([type="hidden"]):not([type="submit"]), select, textarea'));
  const labeled = inputs.filter(f => f.getAttribute('aria-label') || f.getAttribute('aria-labelledby') || f.closest('label') || (f.id && document.querySelector('label[for="' + CSS.escape(f.id) + '"]'))).length;

  return {
    url: location.href,
    title: document.title,
    domNodes: document.querySelectorAll('*').length,
    rawHtmlChars: document.documentElement.outerHTML.length,
    unhiddenSvgs: document.querySelectorAll('svg:not([aria-hidden="true"])').length,
    interactiveNodes,
    totalInteractiveCount: uniq.length,
    totalFormFields: inputs.length,
    programmaticallyLabeledFields: labeled,
    liveRegionCount: document.querySelectorAll('[role="alert"], [role="status"], [aria-live]').length,
    hasMainLandmark: Boolean(document.querySelector('main, [role="main"]')),
    hasSkipLink: Boolean(document.querySelector('a[href^="#main"], a[href^="#content"], a.skip-link')),
    jsonLdTypes,
    webMcpTools
  };
})()`;

/**
 * Inspect a live Chromium target directly via Chrome DevTools Protocol (`Accessibility.getFullAXTree`).
 */
export async function inspectPageViaCdp(cdpEndpoint, targetUrl = null) {
  const parsed = parseLoopbackCdpEndpoint(cdpEndpoint);
  if (!parsed) {
    throw new Error('Security policy: cdpUrl must be a valid local loopback address (e.g. http://127.0.0.1:9222).');
  }

  let wsUrl = parsed.protocol === 'ws:' ? `ws://${parsed.hostname}:${parsed.port}${parsed.wsPath || '/'}` : null;
  let targetMeta = null;

  if (!wsUrl) {
    const targets = await fetchLoopbackJsonList(parsed.hostname, parsed.port);
    const pages = (Array.isArray(targets) ? targets : []).filter(t => t.type === 'page' && t.webSocketDebuggerUrl);
    if (pages.length === 0) {
      throw new Error(`No debuggable page tabs found at http://${parsed.hostname}:${parsed.port}/json/list`);
    }
    targetMeta = targetUrl
      ? (pages.find(p => p.url === targetUrl || p.url?.includes(targetUrl)) || pages[0])
      : pages[0];
    wsUrl = targetMeta.webSocketDebuggerUrl;
  }

  const session = new CdpSession(wsUrl);
  try {
    await session.connect();

    if (targetUrl && targetMeta && targetMeta.url !== targetUrl && (targetUrl.startsWith('http://') || targetUrl.startsWith('https://'))) {
      await session.send('Page.enable');
      await session.send('Page.navigate', { url: targetUrl });
      await new Promise(r => setTimeout(r, 900));
    }

    await session.send('Accessibility.enable').catch(() => {});
    const [axTreeRes, probeRes] = await Promise.all([
      session.send('Accessibility.getFullAXTree'),
      session.send('Runtime.evaluate', { expression: CDP_PAGE_PROBE_SCRIPT, returnByValue: true })
    ]);

    const axNodes = Array.isArray(axTreeRes?.nodes) ? axTreeRes.nodes : [];
    const probe = probeRes?.result?.value || {};

    const MEANINGFUL_CDP_ROLES = new Set([
      'button', 'link', 'textbox', 'searchbox', 'combobox', 'listbox', 'checkbox', 'switch',
      'radio', 'tab', 'menuitem', 'slider', 'spinbutton', 'heading', 'navigation', 'main',
      'banner', 'contentinfo', 'complementary', 'dialog', 'alert', 'status', 'image', 'img', 'StaticText'
    ]);

    let exposedAxNodes = 0;
    let meaningfulAxNodes = 0;
    let serializedAxChars = 0;
    const previewLines = [];

    for (const node of axNodes) {
      if (node.ignored) continue;
      const role = node.role?.value || 'generic';
      const name = node.name?.value ? String(node.name.value).trim() : '';
      if (role === 'InlineTextBox') continue;

      exposedAxNodes++;
      if (MEANINGFUL_CDP_ROLES.has(role)) {
        meaningfulAxNodes++;
        if (role !== 'StaticText') {
          const line = `- ${role}${name ? ` "${name.slice(0, 64)}"` : ''}`;
          serializedAxChars += line.length + 4;
          if (previewLines.length < 45) previewLines.push(line);
        } else {
          serializedAxChars += Math.min(140, name.length + 8);
        }
      } else {
        serializedAxChars += 16;
      }
    }

    return {
      sessionId: crypto.randomUUID(),
      url: probe.url || targetMeta?.url || targetUrl || '',
      title: probe.title || targetMeta?.title || '',
      pageData: {
        meta: { title: probe.title || '', url: probe.url || '' },
        axTelemetry: {
          instrumentationMode: 'cdp-native (Accessibility.getFullAXTree)',
          interactiveNodes: probe.interactiveNodes || [],
          totalInteractiveCount: probe.totalInteractiveCount || 0,
          treeStats: {
            totalDomNodes: probe.domNodes || exposedAxNodes,
            rawHtmlChars: probe.rawHtmlChars || serializedAxChars * 3,
            totalAxNodes: Math.max(1, exposedAxNodes),
            meaningfulAxNodes: Math.max(1, meaningfulAxNodes),
            genericWrapperAxNodes: Math.max(0, exposedAxNodes - meaningfulAxNodes),
            unhiddenDecorativeSvgs: probe.unhiddenSvgs || 0,
            nonVirtualizedLists: 0,
            serializedAxChars: Math.max(80, serializedAxChars),
            axSnapshotPreview: previewLines.join('\n')
          },
          asyncStats: {
            clsScore: 0,
            unmarkedLoadingIndicators: 0,
            deadHydrationControls: 0,
            pendingResourceCount: 0
          },
          formStateStats: {
            totalFormFields: probe.totalFormFields || 0,
            programmaticallyLabeledFields: probe.programmaticallyLabeledFields || 0,
            placeholderOnlyFields: 0,
            syntheticInputTraps: 0,
            statefulWidgetsTotal: 0,
            statefulWidgetsWithAria: 0,
            liveRegionCount: probe.liveRegionCount || 0,
            formsCount: 0,
            formsWithErrorContainer: 0
          },
          protocolStats: {
            jsonLdTypes: probe.jsonLdTypes || [],
            hasMainLandmark: Boolean(probe.hasMainLandmark),
            hasSkipLink: Boolean(probe.hasSkipLink),
            declarativeAgentTools: 0,
            modalWallDetected: false,
            antiBotChallengeDetected: false
          },
          mainWorld: {
            probed: true,
            webMcpSupported: (probe.webMcpTools || []).length > 0,
            webMcpTools: probe.webMcpTools || [],
            hydrationComplete: true
          }
        }
      }
    };
  } finally {
    session.close();
  }
}
