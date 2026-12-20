/**
 * synthux — Background Service Worker
 * 
 * Responsibilities:
 * - Opens Side Panel on extension icon click
 * - Routes messages between Content Script ↔ Side Panel
 * - Captures page screenshots via chrome.tabs API
 * - Coordinates the scan → analyze → report workflow
 * - Monitors Ollama connection status
 */

import { AIClient } from '../core/ai-client.js';
import { Analyzer } from '../core/analyzer.js';
import { captureScreenshot } from '../core/screenshot.js';
import { FlowManager } from '../core/flow-manager.js';
import { MCPBridge } from '../core/mcp-bridge.js';

// ─── Side Panel Management ───────────────────────────────────────────────────

// Open side panel when extension icon is clicked
chrome.action.onClicked.addListener(async (tab) => {
  try {
    await chrome.sidePanel.open({ tabId: tab.id });
  } catch (err) {
    console.error('[synthux] Failed to open side panel:', err);
  }
});

// Enable side panel on all tabs
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })
  .catch((err) => console.error('[synthux] Failed to set panel behavior:', err));

// ─── Context Menu Integration ────────────────────────────────────────────────

function setupContextMenus() {
  if (!chrome.contextMenus) return;
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'synthux-analyze-flow',
      title: 'Analyze in synthux Flow',
      contexts: ['page', 'link']
    });
  });
}

chrome.runtime.onInstalled.addListener(() => {
  setupContextMenus();
});

if (chrome.contextMenus?.onClicked) {
  chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === 'synthux-analyze-flow') {
      const targetUrl = info.linkUrl || info.pageUrl || tab?.url || '';
      const targetTitle = info.linkUrl ? '' : (tab?.title || '');
      const flowUrl = chrome.runtime.getURL(
        `flow/index.html?url=${encodeURIComponent(targetUrl)}&title=${encodeURIComponent(targetTitle)}`
      );
      chrome.tabs.create({ url: flowUrl });
    }
  });
}

// ─── State ───────────────────────────────────────────────────────────────────

let currentAnalysis = null;
let currentFlowManager = null;
let currentFlowSessionId = null;
let ollamaStatus = { connected: false, models: [] };
let sidePanelPort = null;
let lastActiveTab = null;

// Track last active website tab
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    if (tab && tab.url && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
      lastActiveTab = { id: tab.id, url: tab.url, title: tab.title };
    }
  } catch {}
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (tab.active && tab.url && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
    lastActiveTab = { id: tab.id, url: tab.url, title: tab.title };
  }
});

// ─── Side Panel Disconnect → Clean Overlays ──────────────────────────────────

chrome.runtime.onConnect.addListener((port) => {
  if (port.name === 'sidepanel') {
    sidePanelPort = port;
    port.onDisconnect.addListener(async () => {
      sidePanelPort = null;
      // Clean up any overlays left on the page
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab?.id) {
          chrome.tabs.sendMessage(tab.id, { type: 'CLEAR_OVERLAYS' }).catch(() => {});
        }
      } catch { /* tab may not exist */ }
    });
  }
});

// ─── Ollama Connection Monitor ───────────────────────────────────────────────

async function checkOllamaConnection() {
  try {
    const settings = await chrome.storage.local.get({
      ollamaEndpoint: 'http://localhost:11434',
      ollamaModel: 'gemma4',
      providerId: 'ollama',
      apiKey: ''
    });

    const client = new AIClient(settings.ollamaEndpoint, {
      provider: settings.providerId,
      apiKey: settings.apiKey
    });
    const pingResult = await client.ping();

    // Cloud providers still return boolean from ping()
    const isConnected = typeof pingResult === 'object'
      ? pingResult.status === 'connected'
      : !!pingResult;
    const isCorsBlocked = typeof pingResult === 'object' && pingResult.status === 'cors-blocked';

    if (isConnected) {
      const models = await client.listModels();
      ollamaStatus = { connected: true, models, provider: settings.providerId };

      // Track Ollama version changes (Ollama provider only)
      if (settings.providerId === 'ollama' && pingResult.version) {
        const stored = await chrome.storage.local.get('ollamaVersion');
        if (stored.ollamaVersion && stored.ollamaVersion !== pingResult.version) {
          console.info(`[synthux] Ollama updated: ${stored.ollamaVersion} → ${pingResult.version}`);
          ollamaStatus.versionChanged = true;
          ollamaStatus.oldVersion = stored.ollamaVersion;
          ollamaStatus.newVersion = pingResult.version;
        }
        ollamaStatus.version = pingResult.version;
        await chrome.storage.local.set({ ollamaVersion: pingResult.version });
      }

      // Auto-fix: if saved model isn't available, switch to first available model
      const savedModel = settings.ollamaModel;
      const modelExists = models.some(m => (m.id || m.name) === savedModel);
      if (!modelExists && models.length > 0) {
        const newModel = models[0].id || models[0].name;
        console.info(`[synthux] Saved model "${savedModel}" not found for ${settings.providerId}. Using "${newModel}".`);
        await chrome.storage.local.set({ ollamaModel: newModel });
      }
    } else if (isCorsBlocked) {
      console.warn('[synthux] Ollama is running but CORS is blocking requests. Set OLLAMA_ORIGINS="*" and restart.');
      ollamaStatus = { connected: false, corsBlocked: true, models: [] };
    } else {
      ollamaStatus = { connected: false, models: [] };
    }
  } catch (err) {
    ollamaStatus = { connected: false, models: [] };
  }

  return ollamaStatus;
}

// Check connection on startup
checkOllamaConnection();

// Periodic connection check (every 30 seconds)
setInterval(checkOllamaConnection, 30000);

// ─── Message Handler ─────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const { type, payload } = message;

  switch (type) {
    case 'GET_OLLAMA_STATUS':
      checkOllamaConnection().then(status => sendResponse(status));
      return true; // async response

    case 'CHECK_CONNECTION':
      checkOllamaConnection().then(status => sendResponse(status));
      return true;

    case 'START_ANALYSIS':
      handleStartAnalysis(payload).then(sendResponse);
      return true;

    case 'CANCEL_ANALYSIS':
      handleCancelAnalysis();
      sendResponse({ success: true });
      break;

    case 'GET_ANALYSIS_STATUS':
      sendResponse({
        isRunning: currentAnalysis !== null,
        progress: currentAnalysis?.progress || null
      });
      break;

    case 'CAPTURE_SCREENSHOT':
      handleCaptureScreenshot(sender.tab?.id || payload?.tabId)
        .then(sendResponse);
      return true;

    case 'SCAN_PAGE':
      handleScanPage(payload?.tabId).then(sendResponse);
      return true;

    case 'GET_SETTINGS':
      chrome.storage.local.get({
        ollamaEndpoint: 'http://localhost:11434',
        ollamaModel: 'gemma4',
        language: 'en',
        analysisMode: 'deep',
        rulePackId: 'nielsen-10',
        providerId: 'ollama',
        apiKey: ''
      }).then(sendResponse);
      return true;

    case 'SAVE_SETTINGS':
      chrome.storage.local.set(payload).then(() => {
        checkOllamaConnection();
        sendResponse({ success: true });
      });
      return true;

    case 'GET_REPORT_HISTORY':
      chrome.storage.local.get({ reportHistory: [] }).then(data => {
        sendResponse(data.reportHistory || []);
      });
      return true;

    case 'LOAD_REPORT':
      chrome.storage.local.get({ reportHistory: [] }).then(data => {
        const entry = (data.reportHistory || []).find(r => r.id === payload?.id);
        if (entry?.report) {
          sendResponse({ success: true, report: entry.report });
        } else {
          sendResponse({ error: 'Report not found' });
        }
      });
      return true;

    case 'DELETE_REPORT':
      chrome.storage.local.get({ reportHistory: [] }).then(async (data) => {
        const history = (data.reportHistory || []).filter(r => r.id !== payload?.id);
        await chrome.storage.local.set({ reportHistory: history });
        sendResponse({ success: true, history });
      });
      return true;

    case 'CLEAR_REPORT_HISTORY':
      chrome.storage.local.set({ reportHistory: [] }).then(() => {
        sendResponse({ success: true, history: [] });
      });
      return true;

    // ─── Overlay Relay (Side Panel → Content Script) ─────────────
    case 'INJECT_OVERLAY':
      injectOverlayManager(payload?.tabId).then(sendResponse);
      return true;

    case 'HIGHLIGHT_ELEMENT':
    case 'CLEAR_HIGHLIGHT':
    case 'SHOW_HEATMAP':
    case 'CLEAR_HEATMAP':
    case 'SHOW_AX_XRAY':
    case 'CLEAR_AX_XRAY':
    case 'CLEAR_OVERLAYS':
      relayOverlayMessage(type, payload).then(sendResponse);
      return true;

    // ─── Flow Analysis ──────────────────────────────────────────────
    case 'START_FLOW_ANALYSIS':
      handleFlowAnalysis(payload, sender).then(sendResponse);
      return true;

    case 'CANCEL_FLOW_ANALYSIS':
      if (currentFlowManager) {
        currentFlowManager.cancel();
        currentFlowManager = null;
      }
      sendResponse({ success: true });
      break;

    case 'GET_ACTIVE_TABS':
      chrome.tabs.query({}, tabs => {
        sendResponse({
          tabs: tabs.filter(t => !t.url?.startsWith('chrome-extension://')),
          lastActiveTab: lastActiveTab
        });
      });
      return true;

    case 'SAVE_FLOW':
      chrome.storage.local.set({ synthux_flow: payload }).then(() => {
        sendResponse({ success: true });
      });
      return true;

    case 'LOAD_FLOW':
      chrome.storage.local.get('synthux_flow').then(data => {
        sendResponse(data.synthux_flow || null);
      });
      return true;

    // ─── MCP Bridge Management ─────────────────────────────────────
    case 'GET_MCP_STATUS':
      sendResponse(mcpBridge.getStatus());
      break;

    case 'CONFIGURE_MCP':
      mcpBridge.configure(payload || {})
        .then(status => sendResponse({ success: true, status }))
        .catch(err => sendResponse({ error: err.message }));
      return true;

    default:
      console.warn('[synthux] Unknown message type:', type);
  }
});

// ─── Analysis Workflow ───────────────────────────────────────────────────────

async function handleStartAnalysis(options) {
  if (currentAnalysis) {
    return { error: 'Analysis already in progress' };
  }

  try {
    // Get target tab (explicit tabId or active tab)
    let tab = null;
    if (options?.tabId) {
      try { tab = await chrome.tabs.get(Number(options.tabId)); } catch {}
    }
    if (!tab) {
      const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
      tab = activeTab;
    }
    if (!tab) {
      return { error: 'No active tab found' };
    }

    // Get settings
    const settings = await chrome.storage.local.get({
      ollamaEndpoint: 'http://localhost:11434',
      ollamaModel: 'gemma4',
      analysisMode: 'deep',
      rulePackId: 'nielsen-10',
      providerId: 'ollama',
      apiKey: '',
      enableVision: true
    });

    const mode = options?.mode || settings.analysisMode;
    const rulePackId = options?.rulePackId || settings.rulePackId || 'nielsen-10';
    const profiles = options?.profiles || ['first-time', 'power-user', 'accessibility'];
    const customHeuristics = options?.heuristics || null;
    const provider = options?.provider || settings.providerId;
    const model = options?.model || settings.ollamaModel;
    const endpoint = options?.endpoint || settings.ollamaEndpoint;
    const apiKey = options?.apiKey || settings.apiKey;

    // Create analyzer
    const analyzer = new Analyzer({
      endpoint,
      model,
      mode,
      rulePackId,
      profiles,
      heuristics: customHeuristics,
      businessContext: options?.businessContext || null,
      provider,
      apiKey,
      onProgress: (progress) => {
        if (currentAnalysis) currentAnalysis.progress = progress;
        // Broadcast progress to side panel
        broadcastToSidePanel({
          type: 'ANALYSIS_PROGRESS',
          payload: progress
        });
      }
    });

    currentAnalysis = {
      analyzer,
      tabId: tab.id,
      url: tab.url,
      title: tab.title,
      startTime: Date.now(),
      progress: { phase: 'scanning', percent: 0, message: 'Starting scan...' }
    };

    // Step 1: Scan page (inject content script and extract DOM)
    broadcastToSidePanel({
      type: 'ANALYSIS_PROGRESS',
      payload: { phase: 'scanning', percent: 5, message: 'Scanning page...' }
    });

    const pageData = await scanPage(tab.id);

    // Step 2: Capture screenshot (if vision enabled)
    let screenshot = null;
    if (settings.enableVision !== false) {
      broadcastToSidePanel({
        type: 'ANALYSIS_PROGRESS',
        payload: { phase: 'scanning', percent: 15, message: 'Capturing full-page screenshot...' }
      });
      screenshot = await captureScreenshot(tab.id);
    }

    // Step 2b: Run axe-core WCAG audit (non-blocking)
    let axeResults = null;
    try {
      broadcastToSidePanel({
        type: 'ANALYSIS_PROGRESS',
        payload: { phase: 'scanning', percent: 18, message: 'Running WCAG audit (axe-core)...' }
      });
      axeResults = await new Promise((resolve, reject) => {
        chrome.tabs.sendMessage(tab.id, { type: 'RUN_AXE_AUDIT' }, (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else if (response?.error) {
            reject(new Error(response.error));
          } else {
            resolve(response);
          }
        });
      });
      console.info(`[synthux] axe-core: ${axeResults?.violations?.length || 0} violations, ${axeResults?.passes || 0} passes`);
    } catch (axeErr) {
      console.warn('[synthux] axe-core audit skipped:', axeErr.message);
    }

    // Attach axe results to pageData for the analyzer
    if (axeResults) {
      pageData.axeResults = axeResults;
    }

    // Step 3: Run AI analysis
    broadcastToSidePanel({
      type: 'ANALYSIS_PROGRESS',
      payload: { phase: 'analyzing', percent: 20, message: 'Starting AI analysis...' }
    });

    const report = await analyzer.analyze({
      url: tab.url,
      title: tab.title,
      tabId: tab.id,
      pageData,
      screenshot,
      timestamp: new Date().toISOString()
    });

    // Step 4: Store report and add to history (strip full-page screenshot to save storage)
    const reportForStorage = { ...report };
    delete reportForStorage.screenshot; // full-page base64 images are too large for chrome.storage
    await chrome.storage.local.set({
      lastReport: reportForStorage,
      lastReportTimestamp: Date.now()
    });

    // Save to history (max 20 reports) — without screenshots
    const reportForHistory = { ...reportForStorage };
    delete reportForHistory.annotatedScreenshot;
    await addToHistory(reportForHistory);

    currentAnalysis = null;

    broadcastToSidePanel({
      type: 'ANALYSIS_COMPLETE',
      payload: report
    });

    return { success: true, report };
  } catch (err) {
    currentAnalysis = null;

    if (err.message === 'Analysis cancelled') {
      console.info('[synthux] Analysis cancelled by user');
      broadcastToSidePanel({
        type: 'ANALYSIS_CANCELLED',
        payload: {}
      });
      return { cancelled: true };
    }

    console.error('[synthux] Analysis failed:', err);

    // Friendly messages for known errors
    let errorMsg = err.message;
    if (err.message?.includes('cannot be scripted') || err.message?.includes('Cannot access')) {
      errorMsg = 'This page cannot be analyzed (restricted by Chrome). Navigate to a regular website.';
    }

    broadcastToSidePanel({
      type: 'ANALYSIS_ERROR',
      payload: {
        error: errorMsg,
        ...(err.type === 'cors' ? { errorType: 'cors' } : {})
      }
    });

    return { error: errorMsg, ...(err.type === 'cors' ? { errorType: 'cors' } : {}) };
  }
}

function handleCancelAnalysis() {
  if (currentAnalysis?.analyzer) {
    currentAnalysis.analyzer.cancel();
  }
  currentAnalysis = null;

  broadcastToSidePanel({
    type: 'ANALYSIS_CANCELLED',
    payload: {}
  });
}

// ─── Page Scanning & MAIN-World AX Signal Probe ──────────────────────────────

/**
 * Self-contained static probe executed in the page's MAIN world via chrome.scripting.
 * Zero DOM mutations, zero external code: reads React/Vue event attachments,
 * W3C WebMCP (navigator.modelContext) registered tools, hydration state, and /llms.txt.
 */
async function probeMainWorldAgentSignals() {
  const buildSel = (el) => {
    if (!el || el.nodeType !== 1) return '';
    if (el.id && typeof CSS !== 'undefined' && CSS.escape) {
      const idSel = `#${CSS.escape(el.id)}`;
      try {
        if (document.querySelectorAll(idSel).length === 1) return idSel;
      } catch {}
    }
    const parts = [];
    let curr = el;
    let depth = 0;
    while (curr && curr.nodeType === 1 && curr !== document.documentElement && depth < 5) {
      let part = curr.tagName.toLowerCase();
      if (curr.id && typeof CSS !== 'undefined' && CSS.escape) {
        parts.unshift(`#${CSS.escape(curr.id)}`);
        break;
      }
      if (curr.classList && curr.classList.length > 0) {
        const cls = Array.from(curr.classList)
          .filter(c => c && c.length < 36 && !c.startsWith('__synthux'))
          .slice(0, 2)
          .map(c => (typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(c) : c.replace(/[^a-zA-Z0-9_-]/g, '')));
        if (cls.length > 0) part += `.${cls.join('.')}`;
      }
      const p = curr.parentElement;
      if (p) {
        const sibs = Array.from(p.children).filter(ch => ch.tagName === curr.tagName);
        if (sibs.length > 1) part += `:nth-of-type(${sibs.indexOf(curr) + 1})`;
      }
      parts.unshift(part);
      const cand = parts.join(' > ');
      try {
        if (document.querySelectorAll(cand).length === 1) return cand;
      } catch {}
      curr = p;
      depth++;
    }
    return parts.join(' > ');
  };

  let framework = null;
  let hydrationComplete = true;
  if (window.__NEXT_DATA__ || window.__next_f) {
    framework = 'Next.js';
  } else if (window.__NUXT__) {
    framework = 'Nuxt';
  } else if (window.__remixContext) {
    framework = 'Remix';
  }

  const frameworkHandlerSelectors = [];
  const all = document.querySelectorAll('div, span, li, svg, img');
  const limit = Math.min(all.length, 1500);
  let sawReactFiber = false;

  for (let i = 0; i < limit; i++) {
    const el = all[i];
    const keys = Object.keys(el);
    let hasBoundClick = typeof el.onclick === 'function';

    for (let k = 0; k < keys.length; k++) {
      const key = keys[k];
      if (key.startsWith('__reactProps$') || key.startsWith('__reactEventHandlers$')) {
        sawReactFiber = true;
        const props = el[key];
        if (props && (typeof props.onClick === 'function' || typeof props.onMouseDown === 'function' || typeof props.onPointerDown === 'function')) {
          hasBoundClick = true;
        }
      } else if (key.startsWith('__reactFiber$')) {
        sawReactFiber = true;
      } else if (key === '__vei' && el.__vei && (el.__vei.onClick || el.__vei.onMousedown)) {
        if (!framework) framework = 'Vue';
        hasBoundClick = true;
      }
    }

    if (hasBoundClick && frameworkHandlerSelectors.length < 150) {
      const sel = buildSel(el);
      if (sel) frameworkHandlerSelectors.push(sel);
    }
  }

  if (!framework && sawReactFiber) framework = 'React';
  if (framework === 'Next.js' && !sawReactFiber && document.getElementById('__next')) {
    hydrationComplete = false;
  }

  // Detect W3C WebMCP (navigator.modelContext) or synthux declarative tool registry
  const webMcpTools = [];
  let webMcpSupported = false;
  try {
    const mc = navigator.modelContext;
    if (mc && typeof mc === 'object') {
      webMcpSupported = true;
      const list = Array.isArray(mc.tools)
        ? mc.tools
        : (typeof mc.getTools === 'function' ? mc.getTools() : []);
      if (Array.isArray(list)) {
        list.slice(0, 25).forEach(t => {
          if (t && (t.name || typeof t === 'string')) {
            webMcpTools.push({
              name: String(t.name || t),
              description: t.description ? String(t.description).slice(0, 120) : ''
            });
          }
        });
      }
    }
    if (Array.isArray(window.__SYNTHUX_WEBMCP_TOOLS__)) {
      webMcpSupported = true;
      window.__SYNTHUX_WEBMCP_TOOLS__.slice(0, 25).forEach(t => {
        if (t?.name && !webMcpTools.some(x => x.name === t.name)) {
          webMcpTools.push({
            name: String(t.name),
            description: t.description ? String(t.description).slice(0, 120) : ''
          });
        }
      });
    }
  } catch {}

  // Same-origin /llms.txt check (verifies genuine plain-text/markdown index, rejecting HTML SPA 404 shells)
  let llmsTxtStatus = { available: false, url: null };
  if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 1400);
      const resp = await fetch('/llms.txt', { method: 'GET', signal: ctrl.signal, credentials: 'omit' });
      clearTimeout(timer);
      if (resp.ok) {
        const ctype = (resp.headers.get('content-type') || '').toLowerCase();
        const sample = (await resp.text()).slice(0, 300).trim();
        const looksLikeHtml = sample.toLowerCase().startsWith('<!doctype html') || sample.toLowerCase().startsWith('<html');
        if (!looksLikeHtml && sample.length > 10 && (ctype.includes('text/') || ctype.includes('markdown') || ctype === '')) {
          llmsTxtStatus = {
            available: true,
            url: `${window.location.origin}/llms.txt`
          };
        }
      }
    } catch {}
  }

  let clsScore = 0;
  let pendingResourceCount = 0;
  try {
    const ls = performance.getEntriesByType('layout-shift') || [];
    for (const e of ls) {
      if (!e.hadRecentInput) clsScore += Number(e.value) || 0;
    }
    const now = performance.now();
    const res = performance.getEntriesByType('resource') || [];
    pendingResourceCount = res.filter(r => !r.responseEnd || (now - r.responseEnd) < 250).length;
  } catch {}

  return {
    probed: true,
    framework,
    hydrationComplete,
    frameworkHandlerSelectors,
    webMcpSupported,
    webMcpTools,
    llmsTxtStatus,
    clsScore: Number(clsScore.toFixed(4)),
    pendingResourceCount
  };
}

async function scanPage(tabId) {
  // Step 1: Run non-mutating MAIN-world agent signal probe (best-effort)
  let mainWorldSignals = null;
  try {
    const probeResults = await chrome.scripting.executeScript({
      target: { tabId },
      world: 'MAIN',
      func: probeMainWorldAgentSignals
    });
    mainWorldSignals = probeResults?.[0]?.result || null;
  } catch {
    mainWorldSignals = null;
  }

  // Step 2: Inject content script in ISOLATED world
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['content/content-script.js']
  });

  // Step 3: Request DOM + AX telemetry data from content script
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tabId, { type: 'EXTRACT_DOM', mainWorldSignals }, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else if (response?.error) {
        reject(new Error(response.error));
      } else {
        if (mainWorldSignals?.llmsTxtStatus) {
          response.llmsTxtStatus = mainWorldSignals.llmsTxtStatus;
          if (response.axTelemetry) {
            response.axTelemetry.llmsTxtStatus = mainWorldSignals.llmsTxtStatus;
          }
        }
        resolve(response);
      }
    });
  });
}

async function handleScanPage(tabId) {
  try {
    if (!tabId) {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      tabId = tab?.id;
    }
    if (!tabId) return { error: 'No active tab' };

    const data = await scanPage(tabId);
    return { success: true, data };
  } catch (err) {
    return { error: err.message };
  }
}

async function handleCaptureScreenshot(tabId) {
  try {
    const dataUrl = await captureScreenshot(tabId);
    return { success: true, screenshot: dataUrl };
  } catch (err) {
    return { error: err.message };
  }
}

// ─── Report History ──────────────────────────────────────────────────────────

const MAX_HISTORY = 20;

async function addToHistory(report) {
  try {
    const data = await chrome.storage.local.get({ reportHistory: [] });
    const history = data.reportHistory || [];

    // Create a history entry with summary + full report
    const entry = {
      id: `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`,
      url: report.url || '',
      title: report.title || '',
      score: report.overallScore || 0,
      wcagScore: report.accessibilityResults?.score ?? null,
      axScore: report.axResults?.score ?? null,
      goalScore: report.businessAlignment?.goalAlignmentScore ?? null,
      contextName: report.businessAlignment?.contextName || null,
      rulePackShortName: report.rulePackShortName || report.rulePackId || 'Nielsen 10',
      mode: report.mode || 'deep',
      model: report.model || '',
      timestamp: report.timestamp || new Date().toISOString(),
      report // store full report for loading later
    };

    // Add to beginning and trim to max
    history.unshift(entry);
    if (history.length > MAX_HISTORY) {
      history.length = MAX_HISTORY;
    }

    await chrome.storage.local.set({ reportHistory: history });
  } catch (err) {
    console.error('[synthux] Failed to save to history:', err);
  }
}

// ─── Utilities ───────────────────────────────────────────────────────────────

function broadcastToSidePanel(message) {
  chrome.runtime.sendMessage(message).catch(() => {
    // Side panel might not be open — ignore
  });
}

// ─── Overlay Management ──────────────────────────────────────────────────────

/**
 * Inject the overlay manager into the active tab.
 * Safe to call multiple times — the script guards against re-injection.
 */
async function injectOverlayManager(tabId) {
  try {
    if (!tabId) {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      tabId = tab?.id;
    }
    if (!tabId) return { error: 'No active tab' };

    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content/overlay-manager.js']
    });

    return { success: true };
  } catch (err) {
    console.error('[synthux] Failed to inject overlay manager:', err);
    return { error: err.message };
  }
}

/**
 * Relay an overlay message from the side panel or MCP bridge to the target tab's content script.
 * Automatically injects the overlay manager if needed.
 */
async function relayOverlayMessage(type, payload, explicitTabId = null) {
  try {
    let tabId = explicitTabId || payload?.tabId || null;
    if (!tabId) {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      tabId = tab?.id;
    }
    if (!tabId) return { error: 'No active tab' };

    // Ensure overlay manager is injected
    await injectOverlayManager(tabId);

    // Forward message to content script
    return new Promise((resolve) => {
      chrome.tabs.sendMessage(tabId, { type, ...payload }, (response) => {
        if (chrome.runtime.lastError) {
          resolve({ error: chrome.runtime.lastError.message });
        } else {
          resolve(response || { success: true });
        }
      });
    });
  } catch (err) {
    return { error: err.message };
  }
}

async function saveCompletedReport(report) {
  const reportForStorage = { ...report };
  delete reportForStorage.screenshot;
  await chrome.storage.local.set({
    lastReport: reportForStorage,
    lastReportTimestamp: Date.now()
  });

  const reportForHistory = { ...reportForStorage };
  delete reportForHistory.annotatedScreenshot;
  await addToHistory(reportForHistory);

  broadcastToSidePanel({
    type: 'ANALYSIS_COMPLETE',
    payload: report
  });
}

// ─── Initialize MCP Bridge ───────────────────────────────────────────────────

const mcpBridge = new MCPBridge({
  checkOllamaConnection,
  scanPage,
  handleStartAnalysis,
  relayOverlayMessage,
  saveCompletedReport
});

mcpBridge.init();

// ─── Flow Analysis Workflow ──────────────────────────────────────────────────

async function handleFlowAnalysis(payload, sender) {
  // Cancel any previous in-progress analysis instead of blocking
  if (currentFlowManager) {
    console.warn('[synthux] Cancelling previous flow analysis to start a new one.');
    currentFlowManager.cancel();
    currentFlowManager = null;
    currentFlowSessionId = null;
  }

  // Generate unique session ID so UI can ignore stale messages
  const sessionId = `flow_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
  currentFlowSessionId = sessionId;

  const settings = await chrome.storage.local.get({
    ollamaEndpoint: 'http://localhost:11434',
    ollamaModel: 'gemma4',
    providerId: 'ollama',
    apiKey: '',
    synthux_selected_profiles: ['first-time', 'power-user', 'accessibility'],
    synthux_selected_mode: 'deep'
  });

  const flowManager = new FlowManager({
    onProgress: (progress) => {
      // Only broadcast if this session is still the active one
      if (currentFlowSessionId !== sessionId) return;
      chrome.runtime.sendMessage({
        type: 'FLOW_PAGE_PROGRESS',
        payload: { ...progress, sessionId }
      }).catch(() => {});
    },
    onPageComplete: (result) => {
      if (currentFlowSessionId !== sessionId) return;
      chrome.runtime.sendMessage({
        type: 'FLOW_PAGE_COMPLETE',
        payload: { ...result, sessionId }
      }).catch(() => {});
    }
  });

  currentFlowManager = flowManager;

  // Fire-and-forget — run analysis in background, broadcast results
  flowManager.analyzeFlow({
    pages: payload.pages || [],
    connectors: payload.connectors || [],
    notes: payload.notes || [],
    settings,
    profiles: Array.isArray(payload.profiles) && payload.profiles.length > 0
      ? payload.profiles
      : settings.synthux_selected_profiles,
    rulePackId: payload.rulePackId || settings.rulePackId || 'nielsen-10',
    businessContext: payload.businessContext,
    mode: payload.mode || settings.synthux_selected_mode,
    sourceTabId: sender.tab?.id || null
  }).then(result => {
    // Only broadcast if this session is still active
    if (currentFlowSessionId !== sessionId) return;
    currentFlowManager = null;
    currentFlowSessionId = null;
    if (result.error) {
      chrome.runtime.sendMessage({
        type: 'FLOW_ERROR',
        payload: { error: result.error, sessionId }
      }).catch(() => {});
    } else {
      chrome.storage.local.set({ lastFlowReport: result }).catch(() => {});
      chrome.runtime.sendMessage({
        type: 'FLOW_COMPLETE',
        payload: { flowReport: result, sessionId }
      }).catch(() => {});
    }
  }).catch(err => {
    if (currentFlowSessionId !== sessionId) return;
    currentFlowManager = null;
    currentFlowSessionId = null;
    console.error('[synthux] Flow analysis error:', err);
    chrome.runtime.sendMessage({
      type: 'FLOW_ERROR',
      payload: { error: err.message, sessionId }
    }).catch(() => {});
  });

  // Return immediately — UI will listen for broadcast messages
  return { success: true, started: true, sessionId };
}
