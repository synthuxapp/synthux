/**
 * synthux — AX (Agent Experience) Test Engine (v2.3.0)
 *
 * Evaluates web pages from the perspective of autonomous browser agents
 * (Claude Computer Use, OpenAI Operator, Playwright MCP, Browser-Use) across
 * the two channels agents actually perceive:
 *   1. Accessibility Tree (AXTree — roles, accessible names, states, token footprint)
 *   2. Spatial Coordinates (Vision + Bounding-Box Hit-Testing & Occlusion)
 *
 * Measures 6 concrete engineering metrics calibrated per application archetype:
 *   - AX-1: Semantic Grounding & Locator Uniqueness
 *   - AX-2: AXTree Signal-to-Noise Ratio (SNR) & Token Cost
 *   - AX-3: Spatial Hit-Test Integrity & Ghost Layer Occlusion
 *   - AX-4: Hydration Readiness & Async State Traps
 *   - AX-5: Deterministic Action Feedback & State Observability
 *   - AX-6: Agentic Protocol Readiness (WebMCP, llms.txt, JSON-LD) & Friction
 */

export const AX_CALIBRATION_PROFILES = {
  'nielsen-10': {
    id: 'general',
    label: 'General Web Application',
    weights: {
      ax1: 0.22,
      ax2: 0.18,
      ax3: 0.20,
      ax4: 0.16,
      ax5: 0.14,
      ax6: 0.10
    },
    thresholds: {
      groundingPass: 0.94,
      groundingWarn: 0.80,
      tokenPass: 6000,
      tokenWarn: 18000,
      snrPass: 0.32,
      snrWarn: 0.15,
      hitTestPass: 0.97,
      hitTestWarn: 0.88,
      clsPass: 0.10,
      clsWarn: 0.25,
      statePass: 0.88,
      stateWarn: 0.68
    }
  },
  saas: {
    id: 'saas',
    label: 'SaaS & Data Dashboard',
    weights: {
      ax1: 0.20,
      ax2: 0.24,
      ax3: 0.16,
      ax4: 0.20,
      ax5: 0.14,
      ax6: 0.06
    },
    thresholds: {
      groundingPass: 0.95,
      groundingWarn: 0.82,
      tokenPass: 10000,
      tokenWarn: 24000,
      snrPass: 0.35,
      snrWarn: 0.18,
      hitTestPass: 0.96,
      hitTestWarn: 0.88,
      clsPass: 0.08,
      clsWarn: 0.20,
      statePass: 0.90,
      stateWarn: 0.72
    }
  },
  ecommerce: {
    id: 'ecommerce',
    label: 'E-Commerce & Checkout',
    weights: {
      ax1: 0.20,
      ax2: 0.16,
      ax3: 0.24,
      ax4: 0.14,
      ax5: 0.12,
      ax6: 0.14
    },
    thresholds: {
      groundingPass: 0.94,
      groundingWarn: 0.80,
      tokenPass: 7500,
      tokenWarn: 20000,
      snrPass: 0.30,
      snrWarn: 0.15,
      hitTestPass: 0.98,
      hitTestWarn: 0.90,
      clsPass: 0.10,
      clsWarn: 0.22,
      statePass: 0.88,
      stateWarn: 0.70
    }
  },
  fintech: {
    id: 'fintech',
    label: 'Fintech, Banking & Payments',
    weights: {
      ax1: 0.22,
      ax2: 0.14,
      ax3: 0.18,
      ax4: 0.16,
      ax5: 0.22,
      ax6: 0.08
    },
    thresholds: {
      groundingPass: 0.96,
      groundingWarn: 0.85,
      tokenPass: 5000,
      tokenWarn: 14000,
      snrPass: 0.35,
      snrWarn: 0.18,
      hitTestPass: 0.98,
      hitTestWarn: 0.92,
      clsPass: 0.05,
      clsWarn: 0.15,
      statePass: 0.92,
      stateWarn: 0.75
    }
  }
};

// Reference 2026 LLM input token pricing (USD per 1M input tokens) for agent step cost estimation
const AGENT_MODEL_PRICING_PER_1M = {
  claudeSonnet: { label: 'Claude Sonnet 4.6 (Computer Use)', usdPer1M: 3.00, visionOverheadTokens: 1450 },
  gpt41: { label: 'OpenAI GPT-4.1 (Operator / CUA)', usdPer1M: 2.00, visionOverheadTokens: 1100 },
  geminiPro: { label: 'Gemini 2.5 Pro (Browser Agent)', usdPer1M: 1.25, visionOverheadTokens: 258 },
  geminiFlash: { label: 'Gemini 2.5 Flash (Fast Agent)', usdPer1M: 0.30, visionOverheadTokens: 258 }
};

export function resolveAxCalibration(rulePackId = 'nielsen-10') {
  const key = String(rulePackId || 'nielsen-10').toLowerCase();
  if (key.includes('saas')) return AX_CALIBRATION_PROFILES.saas;
  if (key.includes('ecom')) return AX_CALIBRATION_PROFILES.ecommerce;
  if (key.includes('fin') || key.includes('bank')) return AX_CALIBRATION_PROFILES.fintech;
  return AX_CALIBRATION_PROFILES['nielsen-10'];
}

function clampScore(val) {
  return Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
}

export function getAxGrade(score) {
  if (score >= 92) return 'A+';
  if (score >= 85) return 'A';
  if (score >= 75) return 'B';
  if (score >= 60) return 'C';
  if (score >= 45) return 'D';
  return 'F';
}

function formatUsd(amount) {
  if (amount < 0.0005) return '<$0.001';
  if (amount < 0.01) return `$${amount.toFixed(4)}`;
  return `$${amount.toFixed(3)}`;
}

/**
 * Synthesize baseline AX telemetry when only basic pageData (from fallback/offline tests) is provided.
 */
function normalizeAxTelemetry(pageData = {}) {
  if (pageData.axTelemetry && typeof pageData.axTelemetry === 'object') {
    return {
      ...pageData.axTelemetry,
      mainWorld: {
        ...(pageData.axTelemetry.mainWorld || {}),
        ...(pageData.mainWorldSignals || {})
      },
      llmsTxtStatus: pageData.llmsTxtStatus || pageData.axTelemetry.llmsTxtStatus || null
    };
  }

  // Fallback synthesis from standard Synthux pageData structure
  const totalInteractive = pageData.accessibility?.totalInteractiveElements || (pageData.content?.ctas?.length || 0) + (pageData.content?.totalLinks || 0);
  const unlabeled = pageData.accessibility?.unlabeledInteractives || [];
  const ctas = pageData.content?.ctas || [];
  const forms = pageData.structure?.forms || [];
  const headings = pageData.structure?.headings || [];
  const landmarks = pageData.structure?.landmarks || [];
  const domSize = pageData.performance?.domSize || Math.max(60, totalInteractive * 6);
  const htmlSize = pageData.performance?.htmlSize || domSize * 110;

  const interactiveNodes = [];
  ctas.forEach((cta, idx) => {
    const hasName = Boolean(cta.text && cta.text.trim());
    interactiveNodes.push({
      selector: `${cta.tag || 'button'}:nth-of-type(${idx + 1})`,
      tag: cta.tag || 'button',
      computedRole: cta.tag === 'a' ? 'link' : 'button',
      accessibleName: (cta.text || '').trim(),
      nameSource: hasName ? 'text' : 'missing',
      isPseudoElement: cta.tag === 'div' || cta.tag === 'span',
      hasKeyboardAccess: cta.tag !== 'div' && cta.tag !== 'span',
      hasClickHandler: true,
      rect: { x: 24, y: 80 + idx * 44, width: 140, height: 38, inViewport: idx < 12 },
      hitTest: { tested: true, passed: true, occludedBy: null },
      undersizedTarget: false,
      crowdedTarget: false,
      needsStateAttr: false,
      hasStateAttr: true
    });
  });

  unlabeled.forEach((u, idx) => {
    interactiveNodes.push({
      selector: u.element || `${u.tag || 'button'}[data-unlabeled="${idx}"]`,
      tag: u.tag || 'button',
      computedRole: u.tag === 'a' ? 'link' : 'button',
      accessibleName: '',
      nameSource: 'missing',
      isPseudoElement: u.tag === 'div' || u.tag === 'span',
      hasKeyboardAccess: u.tag !== 'div' && u.tag !== 'span',
      hasClickHandler: true,
      rect: { x: 24, y: 200 + idx * 36, width: 32, height: 32, inViewport: true },
      hitTest: { tested: true, passed: true, occludedBy: null },
      undersizedTarget: false,
      crowdedTarget: false,
      needsStateAttr: false,
      hasStateAttr: true
    });
  });

  const meaningfulAxNodes = Math.max(
    1,
    totalInteractive + headings.length + landmarks.length + (pageData.content?.imageCount || 0) - (pageData.content?.imagesWithoutAlt || 0)
  );
  const totalAxNodes = Math.max(meaningfulAxNodes, Math.round(domSize * 0.58));
  const estimatedAxChars = totalAxNodes * 42;

  const snapshotLines = [];
  landmarks.slice(0, 5).forEach(lm => {
    snapshotLines.push(`- ${lm.role}${lm.label ? ` "${lm.label}"` : ''}`);
  });
  headings.slice(0, 6).forEach(h => {
    snapshotLines.push(`  - heading "${h.text}" [level=${h.level}]`);
  });
  interactiveNodes.slice(0, 12).forEach((node, idx) => {
    snapshotLines.push(`  - ${node.computedRole || 'generic'} "${node.accessibleName || ''}" [ref=@e${idx + 1}]`);
  });

  const totalFields = forms.reduce((sum, f) => sum + (f.fields?.length || 0), 0);
  const labeledFields = forms.reduce((sum, f) => sum + (f.fields || []).filter(fl => Boolean(fl.label)).length, 0);
  const formsWithError = forms.filter(f => f.hasErrorDisplay).length;

  return {
    instrumentationMode: 'dom-synthesized',
    interactiveNodes,
    totalInteractiveCount: Math.max(totalInteractive, interactiveNodes.length),
    treeStats: {
      totalDomNodes: domSize,
      rawHtmlChars: htmlSize,
      totalAxNodes,
      meaningfulAxNodes,
      genericWrapperAxNodes: Math.max(0, totalAxNodes - meaningfulAxNodes),
      unhiddenDecorativeSvgs: 0,
      nonVirtualizedLists: 0,
      serializedAxChars: estimatedAxChars,
      axSnapshotPreview: snapshotLines.join('\n')
    },
    asyncStats: {
      clsScore: 0,
      unmarkedLoadingIndicators: pageData.performance?.loadingState?.hasSkeletons && !pageData.performance?.loadingState?.hasProgressBars ? 1 : 0,
      totalLoadingIndicators: pageData.performance?.loadingState?.hasLoadingIndicators ? 1 : 0,
      deadHydrationControls: 0,
      pendingResourceCount: 0,
      hydrationDetected: false
    },
    formStateStats: {
      totalFormFields: totalFields,
      programmaticallyLabeledFields: labeledFields,
      placeholderOnlyFields: forms.reduce((sum, f) => sum + (f.fields || []).filter(fl => !fl.label && fl.placeholder).length, 0),
      autocompleteCoveredFields: totalFields,
      syntheticInputTraps: 0,
      statefulWidgetsTotal: 0,
      statefulWidgetsWithAria: 0,
      liveRegionCount: formsWithError,
      formsCount: forms.length,
      formsWithErrorContainer: formsWithError
    },
    protocolStats: {
      jsonLdTypes: [],
      hasActionSchema: false,
      declarativeAgentTools: 0,
      hasSkipLink: Boolean(pageData.navigation?.skipLinks || pageData.accessibility?.hasSkipNav),
      hasMainLandmark: landmarks.some(l => l.role === 'main'),
      modalWallDetected: false,
      modalWallSelector: null,
      crossOriginIframeCount: pageData.performance?.iframeCount || 0,
      unlabeledIframeCount: 0,
      antiBotChallengeDetected: false,
      antiBotProvider: null
    },
    mainWorld: pageData.mainWorldSignals || {
      webMcpSupported: false,
      webMcpTools: [],
      framework: null,
      hydrationComplete: true
    },
    llmsTxtStatus: pageData.llmsTxtStatus || null
  };
}

/**
 * Run the full 6-metric AX (Agent Experience) Audit
 */
export function runAxAudit(pageData = {}, options = {}) {
  const rulePackId = options.rulePackId || 'nielsen-10';
  const calibration = resolveAxCalibration(rulePackId);
  const t = normalizeAxTelemetry(pageData);
  const th = calibration.thresholds;
  const w = calibration.weights;

  const nodes = Array.isArray(t.interactiveNodes) ? t.interactiveNodes : [];
  const totalInteractive = Math.max(nodes.length, Number(t.totalInteractiveCount) || 0);

  // ─── AX-1: Semantic Grounding & Locator Uniqueness ─────────────────────────
  const unnamedNodes = nodes.filter(n => !n.accessibleName || n.nameSource === 'missing');
  const weakNamedNodes = nodes.filter(n => n.nameSource === 'placeholder-only' || n.nameSource === 'title-only');
  const pseudoDivTraps = nodes.filter(n => n.isPseudoElement && (!n.computedRole || n.computedRole === 'generic' || n.computedRole === 'none' || n.computedRole === 'presentation' || !n.hasKeyboardAccess));
  const suppressedRoleNodes = nodes.filter(n => n.roleSuppressed || n.ariaHiddenInteractive);

  // Check duplicate (role + accessibleName) locator collisions across distinct actions
  const signatureCounts = new Map();
  nodes.forEach(n => {
    const name = (n.accessibleName || '').trim().toLowerCase();
    const role = (n.computedRole || 'generic').toLowerCase();
    if (!name || role === 'generic') return;
    const sig = `${role}::${name}`;
    const prev = signatureCounts.get(sig) || { count: 0, role, name: n.accessibleName.trim(), selectors: [], targets: new Set() };
    prev.count += 1;
    if (prev.selectors.length < 4 && n.selector) prev.selectors.push(n.selector);
    prev.targets.add(n.href || n.selector || String(prev.count));
    signatureCounts.set(sig, prev);
  });

  const ambiguousLocators = [];
  let ambiguousInstanceCount = 0;
  for (const entry of signatureCounts.values()) {
    // Collisions matter when >1 control shares identical role+name but triggers different targets/actions
    if (entry.count > 1 && entry.targets.size > 1) {
      ambiguousLocators.push({
        role: entry.role,
        name: entry.name,
        count: entry.count,
        selectors: entry.selectors
      });
      ambiguousInstanceCount += (entry.count - 1);
    }
  }

  const defectiveGroundingSet = new Set();
  unnamedNodes.forEach(n => defectiveGroundingSet.add(n.selector));
  pseudoDivTraps.forEach(n => defectiveGroundingSet.add(n.selector));
  suppressedRoleNodes.forEach(n => defectiveGroundingSet.add(n.selector));

  const groundedCount = totalInteractive > 0
    ? Math.max(0, totalInteractive - defectiveGroundingSet.size)
    : 1;
  const groundingRatio = totalInteractive > 0 ? groundedCount / totalInteractive : 1;
  const ambiguityPenalty = totalInteractive > 0 ? Math.min(0.25, (ambiguousInstanceCount / totalInteractive) * 0.6) : 0;
  const weakNamePenalty = totalInteractive > 0 ? Math.min(0.10, (weakNamedNodes.length / totalInteractive) * 0.3) : 0;

  const effectiveGroundingRatio = Math.max(0, groundingRatio - ambiguityPenalty - weakNamePenalty);
  const ax1Score = clampScore(effectiveGroundingRatio * 100);
  const ax1Status = effectiveGroundingRatio >= th.groundingPass
    ? 'pass'
    : effectiveGroundingRatio >= th.groundingWarn
      ? 'warning'
      : 'fail';

  const ax1Issues = [];
  if (pseudoDivTraps.length > 0) {
    const sample = pseudoDivTraps[0];
    ax1Issues.push({
      metricId: 'ax-1',
      severity: pseudoDivTraps.length >= 3 ? 'critical' : 'moderate',
      priority: 'high',
      fixEffort: 'easy',
      isQuickWin: true,
      description: `${pseudoDivTraps.length} clickable non-semantic container(s) (<${sample.tag}>) lack interactive ARIA role or keyboard focusability — invisible as actionable controls in Playwright MCP / AXTree.`,
      element: sample.selector,
      recommendation: `Replace clickable <${sample.tag}> wrappers with native <button type="button"> or <a href="..."> elements.`,
      codeFix: {
        language: 'html',
        before: `<${sample.tag} class="btn" onClick={handleAction}>${sample.accessibleName || 'Action'}</${sample.tag}>`,
        after: `<button type="button" class="btn" onClick={handleAction}>${sample.accessibleName || 'Action'}</button>`
      }
    });
  }
  if (unnamedNodes.length > 0) {
    const sample = unnamedNodes[0];
    ax1Issues.push({
      metricId: 'ax-1',
      severity: 'critical',
      priority: 'high',
      fixEffort: 'easy',
      isQuickWin: true,
      description: `${unnamedNodes.length} interactive control(s) expose an empty accessible name (name: "") in the Accessibility Tree, preventing semantic agent targeting.`,
      element: sample.selector,
      recommendation: 'Add a concise, action-oriented aria-label or visible text label to every icon button, link, and form input.',
      codeFix: {
        language: 'html',
        before: `<${sample.tag || 'button'} class="icon-btn"><svg>...</svg></${sample.tag || 'button'}>`,
        after: `<${sample.tag || 'button'} type="button" class="icon-btn" aria-label="Open menu"><svg aria-hidden="true">...</svg></${sample.tag || 'button'}>`
      }
    });
  }
  if (ambiguousLocators.length > 0) {
    const topAmb = ambiguousLocators[0];
    ax1Issues.push({
      metricId: 'ax-1',
      severity: 'moderate',
      priority: 'medium',
      fixEffort: 'easy',
      isQuickWin: true,
      description: `${ambiguousLocators.length} ambiguous role+name locator collision(s) detected (e.g. ${topAmb.count} distinct ${topAmb.role}s named "${topAmb.name}"), forcing agents to guess indices.`,
      element: topAmb.selectors[0] || '',
      recommendation: `Disambiguate repeated "${topAmb.name}" controls using contextual aria-label or visually-hidden subject text (e.g. "${topAmb.name} Pro Plan").`,
      codeFix: {
        language: 'html',
        before: `<button type="button">${topAmb.name}</button>`,
        after: `<button type="button" aria-label="${topAmb.name} — Item Name">${topAmb.name}</button>`
      }
    });
  }

  // ─── AX-2: AXTree Signal-to-Noise Ratio (SNR) & Token Cost ─────────────────
  const ts = t.treeStats || {};
  const totalDomNodes = Math.max(1, Number(ts.totalDomNodes) || 1);
  const totalAxNodes = Math.max(1, Number(ts.totalAxNodes) || 1);
  const meaningfulAxNodes = Math.min(totalAxNodes, Math.max(1, Number(ts.meaningfulAxNodes) || 1));
  const serializedAxChars = Math.max(120, Number(ts.serializedAxChars) || totalAxNodes * 40);
  const rawHtmlChars = Math.max(serializedAxChars, Number(ts.rawHtmlChars) || totalDomNodes * 105);

  const estimatedAxTokens = Math.max(25, Math.round(serializedAxChars / 3.8));
  const estimatedRawHtmlTokens = Math.max(estimatedAxTokens, Math.round(rawHtmlChars / 3.8));
  const snr = Number((meaningfulAxNodes / totalAxNodes).toFixed(3));
  const unhiddenSvgs = Number(ts.unhiddenDecorativeSvgs) || 0;
  const nonVirtualizedLists = Number(ts.nonVirtualizedLists) || 0;

  let tokenSubScore = 100;
  if (estimatedAxTokens > th.tokenPass) {
    const excessRatio = (estimatedAxTokens - th.tokenPass) / Math.max(1, th.tokenWarn - th.tokenPass);
    tokenSubScore = Math.max(15, Math.round(100 - excessRatio * 50));
  }
  let snrSubScore = 100;
  if (snr < th.snrPass) {
    const deficit = (th.snrPass - snr) / Math.max(0.05, th.snrPass - th.snrWarn);
    snrSubScore = Math.max(15, Math.round(100 - deficit * 45));
  }
  const svgPenalty = Math.min(20, unhiddenSvgs > 5 ? Math.round((unhiddenSvgs - 5) * 0.8) : 0);
  const listPenalty = Math.min(20, nonVirtualizedLists * 10);

  const ax2Score = clampScore(tokenSubScore * 0.55 + snrSubScore * 0.45 - svgPenalty - listPenalty);
  const ax2Status = (estimatedAxTokens <= th.tokenPass && snr >= th.snrPass && nonVirtualizedLists === 0)
    ? 'pass'
    : (estimatedAxTokens <= th.tokenWarn && snr >= th.snrWarn)
      ? 'warning'
      : 'fail';

  const stepCostEstimates = {};
  for (const [key, modelCfg] of Object.entries(AGENT_MODEL_PRICING_PER_1M)) {
    const stepInputTokens = estimatedAxTokens + modelCfg.visionOverheadTokens;
    const stepUsd = (stepInputTokens / 1_000_000) * modelCfg.usdPer1M;
    stepCostEstimates[key] = {
      label: modelCfg.label,
      tokensPerStep: stepInputTokens,
      usdPerStep: stepUsd,
      formattedStep: formatUsd(stepUsd),
      formatted10Steps: formatUsd(stepUsd * 10)
    };
  }

  const ax2Issues = [];
  if (estimatedAxTokens > th.tokenPass) {
    ax2Issues.push({
      metricId: 'ax-2',
      severity: estimatedAxTokens > th.tokenWarn ? 'critical' : 'moderate',
      priority: estimatedAxTokens > th.tokenWarn ? 'high' : 'medium',
      fixEffort: 'medium',
      isQuickWin: false,
      description: `AXTree snapshot consumes ~${estimatedAxTokens.toLocaleString()} tokens (${totalAxNodes.toLocaleString()} AX nodes, SNR ${Math.round(snr * 100)}%), inflating multi-step agent context latency and cost.`,
      element: 'body',
      recommendation: 'Prune redundant wrapper <div> nodes, mark decorative SVGs/backdrops with aria-hidden="true", and apply inert/hidden to offscreen drawers or virtualize long lists.'
    });
  }
  if (unhiddenSvgs > 5) {
    ax2Issues.push({
      metricId: 'ax-2',
      severity: unhiddenSvgs > 20 ? 'moderate' : 'minor',
      priority: 'medium',
      fixEffort: 'easy',
      isQuickWin: true,
      description: `${unhiddenSvgs} decorative inline <svg> elements lack aria-hidden="true", leaking noisy vector nodes into the Accessibility Tree.`,
      element: ts.sampleUnhiddenSvgSelector || 'svg:not([aria-hidden="true"])',
      recommendation: 'Add aria-hidden="true" focusable="false" to purely decorative inline <svg> icons.',
      codeFix: {
        language: 'html',
        before: '<svg viewBox="0 0 24 24"><path d="..."/></svg>',
        after: '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="..."/></svg>'
      }
    });
  }
  if (nonVirtualizedLists > 0) {
    ax2Issues.push({
      metricId: 'ax-2',
      severity: 'moderate',
      priority: 'medium',
      fixEffort: 'medium',
      isQuickWin: false,
      description: `${nonVirtualizedLists} large unvirtualized list/grid container(s) (>75 simultaneous repeated items) detected, causing heavy AXTree context bloat.`,
      element: ts.sampleLargeListSelector || 'ul, tbody',
      recommendation: 'Use pagination, windowed list virtualization, or content-visibility / collapsed disclosure for large item collections.'
    });
  }

  // ─── AX-3: Spatial Hit-Test Integrity & Ghost Layer Occlusion ──────────────
  const testedNodes = nodes.filter(n => n.hitTest?.tested);
  const occludedNodes = testedNodes.filter(n => !n.hitTest.passed);
  const undersizedNodes = nodes.filter(n => n.rect?.inViewport && n.undersizedTarget);
  const crowdedNodes = nodes.filter(n => n.rect?.inViewport && n.crowdedTarget);

  const hitTestPassRatio = testedNodes.length > 0
    ? (testedNodes.length - occludedNodes.length) / testedNodes.length
    : 1;

  const viewportCount = Math.max(1, testedNodes.length);
  const undersizedPenalty = Math.min(22, Math.round((undersizedNodes.length / viewportCount) * 35));
  const crowdedPenalty = Math.min(15, Math.round((crowdedNodes.length / viewportCount) * 25));

  const ax3Score = clampScore(hitTestPassRatio * 100 - undersizedPenalty - crowdedPenalty);
  const ax3Status = (hitTestPassRatio >= th.hitTestPass && undersizedPenalty <= 5)
    ? 'pass'
    : (hitTestPassRatio >= th.hitTestWarn && undersizedPenalty <= 15)
      ? 'warning'
      : 'fail';

  const ax3Issues = [];
  if (occludedNodes.length > 0) {
    const sample = occludedNodes[0];
    const blocker = sample.hitTest?.occludedBy || 'overlapping overlay';
    ax3Issues.push({
      metricId: 'ax-3',
      severity: 'critical',
      priority: 'high',
      fixEffort: 'easy',
      isQuickWin: true,
      description: `${occludedNodes.length} visible interactive element(s) fail center-coordinate hit-testing due to overlapping layer (${blocker}) — Vision & Playwright click actions will be intercepted.`,
      element: sample.selector,
      recommendation: `Set pointer-events: none on decorative/transparent overlays (${blocker}), adjust sticky header scroll-margin-top / z-index stacking, or mark background content inert while a modal is open.`,
      codeFix: {
        language: 'css',
        before: `${blocker} {\n  position: fixed;\n  opacity: 0;\n  pointer-events: auto;\n}`,
        after: `${blocker} {\n  position: fixed;\n  opacity: 0;\n  pointer-events: none;\n}`
      }
    });
  }
  if (undersizedNodes.length > 0) {
    const sample = undersizedNodes[0];
    const wPx = Math.round(sample.rect?.width || 0);
    const hPx = Math.round(sample.rect?.height || 0);
    ax3Issues.push({
      metricId: 'ax-3',
      severity: undersizedNodes.length > 4 ? 'moderate' : 'minor',
      priority: 'medium',
      fixEffort: 'easy',
      isQuickWin: true,
      description: `${undersizedNodes.length} interactive target(s) are smaller than 24×24 CSS px (e.g. ${wPx}×${hPx}px on ${sample.selector}), increasing VLM coordinate misclick rates and violating WCAG 2.5.8.`,
      element: sample.selector,
      recommendation: 'Enforce min-inline-size: 24px; min-block-size: 24px (ideally 32×32px+) via padding on interactive targets.',
      codeFix: {
        language: 'css',
        before: `${sample.selector} { width: ${wPx}px; height: ${hPx}px; }`,
        after: `${sample.selector} { min-inline-size: 28px; min-block-size: 28px; padding: 6px; }`
      }
    });
  }

  // ─── AX-4: Hydration Readiness & Async State Traps ─────────────────────────
  const as = t.asyncStats || {};
  const clsScore = Number(as.clsScore) || 0;
  const unmarkedLoaders = Number(as.unmarkedLoadingIndicators) || 0;
  const deadHydrationControls = Number(as.deadHydrationControls) || 0;
  const pendingResources = Number(as.pendingResourceCount) || 0;
  const hydrationIncomplete = t.mainWorld?.hydrationComplete === false;

  let ax4Raw = 100;
  if (clsScore > th.clsPass) {
    ax4Raw -= clsScore > th.clsWarn ? 30 : 15;
  }
  if (unmarkedLoaders > 0) {
    ax4Raw -= Math.min(25, unmarkedLoaders * 12);
  }
  if (deadHydrationControls > 0) {
    ax4Raw -= Math.min(35, deadHydrationControls * 10);
  }
  if (hydrationIncomplete) {
    ax4Raw -= 20;
  }
  if (pendingResources > 6) {
    ax4Raw -= 10;
  }

  const ax4Score = clampScore(ax4Raw);
  const ax4Status = ax4Score >= 85 ? 'pass' : ax4Score >= 65 ? 'warning' : 'fail';

  const ax4Issues = [];
  if (deadHydrationControls > 0 || hydrationIncomplete) {
    ax4Issues.push({
      metricId: 'ax-4',
      severity: 'critical',
      priority: 'high',
      fixEffort: 'medium',
      isQuickWin: false,
      description: `${deadHydrationControls} visually clickable non-native element(s) have cursor:pointer styling but no bound click/keyboard handler (SSR hydration gap or dead interactive trap).`,
      element: as.sampleDeadControlSelector || '[style*="cursor: pointer"]',
      recommendation: 'Use native <button>/<a href> controls or disable/mark controls with aria-busy="true" until client hydration attaches event listeners.'
    });
  }
  if (unmarkedLoaders > 0) {
    ax4Issues.push({
      metricId: 'ax-4',
      severity: 'moderate',
      priority: 'medium',
      fixEffort: 'easy',
      isQuickWin: true,
      description: `${unmarkedLoaders} visual loading/skeleton element(s) lack machine-readable busy semantics (aria-busy="true" or role="progressbar"), causing agents to act on incomplete async state.`,
      element: as.sampleUnmarkedLoaderSelector || '[class*="skeleton"], [class*="spinner"]',
      recommendation: 'Add aria-busy="true" to async data containers while fetching and expose <progress> or role="progressbar" on loading indicators.',
      codeFix: {
        language: 'html',
        before: '<div class="results-panel"><div class="skeleton-card"></div></div>',
        after: '<div class="results-panel" aria-busy="true"><div class="skeleton-card" role="progressbar" aria-label="Loading results"></div></div>'
      }
    });
  }
  if (clsScore > th.clsPass) {
    ax4Issues.push({
      metricId: 'ax-4',
      severity: clsScore > th.clsWarn ? 'critical' : 'moderate',
      priority: 'high',
      fixEffort: 'medium',
      isQuickWin: false,
      description: `Cumulative Layout Shift (CLS: ${clsScore.toFixed(3)}) shifts target coordinates between screenshot capture and agent click dispatch.`,
      element: 'main, body',
      recommendation: 'Reserve explicit width/height or aspect-ratio on images, embeds, and async banners to keep bounding-box coordinates stable.'
    });
  }

  // ─── AX-5: Deterministic Action Feedback & State Observability ─────────────
  const fs = t.formStateStats || {};
  const totalFields = Number(fs.totalFormFields) || 0;
  const labeledFields = Number(fs.programmaticallyLabeledFields) || 0;
  const placeholderOnlyFields = Number(fs.placeholderOnlyFields) || 0;
  const syntheticInputTraps = Number(fs.syntheticInputTraps) || 0;
  const statefulTotal = Number(fs.statefulWidgetsTotal) || 0;
  const statefulWithAria = Number(fs.statefulWidgetsWithAria) || 0;
  const liveRegionCount = Number(fs.liveRegionCount) || 0;
  const formsCount = Number(fs.formsCount) || 0;
  const formsWithError = Number(fs.formsWithErrorContainer) || 0;

  const fieldLabelRatio = totalFields > 0 ? labeledFields / totalFields : 1;
  const widgetStateRatio = statefulTotal > 0 ? statefulWithAria / statefulTotal : 1;
  const formFeedbackRatio = formsCount > 0
    ? Math.min(1, (formsWithError + (liveRegionCount > 0 ? 1 : 0)) / formsCount)
    : 1;

  let ax5Combined = (fieldLabelRatio * 0.45) + (widgetStateRatio * 0.35) + (formFeedbackRatio * 0.20);
  if (syntheticInputTraps > 0) {
    ax5Combined -= Math.min(0.30, syntheticInputTraps * 0.10);
  }
  if (placeholderOnlyFields > 0 && totalFields > 0) {
    ax5Combined -= Math.min(0.15, (placeholderOnlyFields / totalFields) * 0.25);
  }

  const ax5Ratio = Math.max(0, Math.min(1, ax5Combined));
  const ax5Score = clampScore(ax5Ratio * 100);
  const ax5Status = ax5Ratio >= th.statePass ? 'pass' : ax5Ratio >= th.stateWarn ? 'warning' : 'fail';

  const ax5Issues = [];
  if (statefulTotal > statefulWithAria) {
    const missingCount = statefulTotal - statefulWithAria;
    ax5Issues.push({
      metricId: 'ax-5',
      severity: 'moderate',
      priority: 'high',
      fixEffort: 'easy',
      isQuickWin: true,
      description: `${missingCount} stateful toggle/dropdown/tab control(s) omit ARIA state attributes (aria-expanded, aria-selected, aria-checked), leaving agents blind to whether an action succeeded.`,
      element: fs.sampleStatefulMissingSelector || 'button[class*="dropdown"], [role="tab"]',
      recommendation: 'Synchronize aria-expanded="true|false", aria-selected, or aria-checked on every disclosure, menu trigger, tab, and custom switch.',
      codeFix: {
        language: 'html',
        before: '<button type="button" class="dropdown-trigger">Options</button>',
        after: '<button type="button" class="dropdown-trigger" aria-expanded="false" aria-haspopup="menu" aria-controls="options-menu">Options</button>'
      }
    });
  }
  if (totalFields > labeledFields || placeholderOnlyFields > 0) {
    const unlabeledFieldCount = Math.max(totalFields - labeledFields, placeholderOnlyFields);
    ax5Issues.push({
      metricId: 'ax-5',
      severity: 'critical',
      priority: 'high',
      fixEffort: 'easy',
      isQuickWin: true,
      description: `${unlabeledFieldCount} form input(s) lack programmatic <label for="..."> association (or rely solely on disappearing placeholder text).`,
      element: fs.sampleUnlabeledFieldSelector || 'input, select, textarea',
      recommendation: 'Bind every input to an explicit <label for="id">, include autocomplete purpose tokens, and expose validation errors via aria-invalid + aria-describedby.',
      codeFix: {
        language: 'html',
        before: '<input type="email" placeholder="Work email">',
        after: '<label for="work-email">Work email</label>\n<input id="work-email" name="email" type="email" autocomplete="email" required>'
      }
    });
  }
  if (formsCount > 0 && formsWithError === 0 && liveRegionCount === 0) {
    ax5Issues.push({
      metricId: 'ax-5',
      severity: 'minor',
      priority: 'medium',
      fixEffort: 'easy',
      isQuickWin: true,
      description: `${formsCount} form(s) have no semantic live status/alert container (role="alert", role="status", or aria-live), risking silent validation failures or hallucinated agent completion.`,
      element: 'form',
      recommendation: 'Provide a persistent <div role="status" aria-live="polite"> or field-linked aria-errormessage region for deterministic post-submit feedback.'
    });
  }
  if (syntheticInputTraps > 0) {
    ax5Issues.push({
      metricId: 'ax-5',
      severity: 'moderate',
      priority: 'medium',
      fixEffort: 'medium',
      isQuickWin: false,
      description: `${syntheticInputTraps} custom synthetic input/select widget(s) replace native form controls without full combobox/textbox semantics, breaking programmatic fill actions.`,
      element: fs.sampleSyntheticSelector || '[contenteditable="true"]',
      recommendation: 'Prefer native <input>, <textarea>, and <select> elements, or implement full WAI-ARIA combobox/listbox keyboard & value contracts.'
    });
  }

  // ─── AX-6: Agentic Protocol Readiness (WebMCP, llms.txt, Schema) & Friction ─
  const ps = t.protocolStats || {};
  const mw = t.mainWorld || {};
  const webMcpTools = Array.isArray(mw.webMcpTools) ? mw.webMcpTools : [];
  const hasWebMcp = webMcpTools.length > 0 || (Number(ps.declarativeAgentTools) || 0) > 0;
  const hasLlmsTxt = t.llmsTxtStatus?.available === true || Boolean(ps.hasLlmsTxtLink);
  const jsonLdTypes = Array.isArray(ps.jsonLdTypes) ? ps.jsonLdTypes : [];
  const hasStructuredData = jsonLdTypes.length > 0;
  const hasSemanticLandmarks = Boolean(ps.hasMainLandmark) && Boolean(ps.hasSkipLink);

  const modalWall = Boolean(ps.modalWallDetected);
  const antiBot = Boolean(ps.antiBotChallengeDetected);
  const unlabeledIframes = Number(ps.unlabeledIframeCount) || 0;

  // Baseline friction-free page starts at 62, earns +38 across agentic protocols, loses points for hard blockers
  let ax6Raw = 62;
  if (hasSemanticLandmarks) ax6Raw += 10;
  else if (ps.hasMainLandmark) ax6Raw += 5;

  if (hasStructuredData) ax6Raw += 10;
  if (hasLlmsTxt) ax6Raw += 10;
  if (hasWebMcp) ax6Raw += 12;

  if (modalWall) ax6Raw -= 35;
  if (antiBot) ax6Raw -= 25;
  if (unlabeledIframes > 0) ax6Raw -= Math.min(18, unlabeledIframes * 9);

  const ax6Score = clampScore(ax6Raw);
  const ax6Status = (!modalWall && !antiBot && ax6Score >= 78)
    ? 'pass'
    : (!modalWall && ax6Score >= 55)
      ? 'warning'
      : 'fail';

  const ax6Issues = [];
  if (modalWall) {
    ax6Issues.push({
      metricId: 'ax-6',
      severity: 'critical',
      priority: 'high',
      fixEffort: 'medium',
      isQuickWin: false,
      description: `Full-viewport overlay wall (${ps.modalWallSelector || 'modal backdrop'}) blocks autonomous navigation without native <dialog> inert isolation.`,
      element: ps.modalWallSelector || 'body',
      recommendation: 'Use native <dialog> with clear "Close" / "Reject non-essential" buttons so agents can deterministically dismiss interstitials.'
    });
  }
  if (antiBot) {
    ax6Issues.push({
      metricId: 'ax-6',
      severity: 'moderate',
      priority: 'medium',
      fixEffort: 'hard',
      isQuickWin: false,
      description: `Anti-bot / CAPTCHA challenge widget detected (${ps.antiBotProvider || 'challenge iframe'}). Autonomous user-authorized agents will halt on this route unless WebMCP or authenticated agent tokens are supported.`,
      element: 'iframe[title*="challenge" i], .cf-turnstile, .g-recaptcha',
      recommendation: 'For legitimate user-delegated agent workflows, expose authenticated API/WebMCP actions or Signed Agent / Web Bot Auth verification.'
    });
  }
  if (!ps.hasMainLandmark || !ps.hasSkipLink) {
    ax6Issues.push({
      metricId: 'ax-6',
      severity: 'minor',
      priority: 'medium',
      fixEffort: 'easy',
      isQuickWin: true,
      description: `Missing ${!ps.hasMainLandmark ? '<main> landmark' : 'skip-to-content link'} slows down initial AXTree region scoping.`,
      element: 'body',
      recommendation: 'Wrap primary page content in a single <main id="main-content"> landmark and provide a <a href="#main-content" class="skip-link">Skip to main content</a> link.'
    });
  }
  if (!hasLlmsTxt && !hasWebMcp) {
    ax6Issues.push({
      metricId: 'ax-6',
      severity: 'minor',
      priority: 'low',
      fixEffort: 'easy',
      isQuickWin: true,
      description: 'No /llms.txt discovery index or WebMCP (navigator.modelContext) client tools registered — agents must rely strictly on UI scraping instead of structured capability calls.',
      element: 'head',
      recommendation: 'Publish a concise /llms.txt index at the domain root and register high-value interactive actions via navigator.modelContext.registerTool (WebMCP).'
    });
  }

  // ─── Aggregate Overall AX Score ────────────────────────────────────────────
  const metrics = [
    {
      id: 'ax-1-semantic-grounding',
      code: 'AX-1',
      name: 'Semantic Grounding & Locator Uniqueness',
      shortName: 'Semantic Grounding',
      weight: w.ax1,
      weightPercent: Math.round(w.ax1 * 100),
      score: ax1Score,
      status: ax1Status,
      valueFormatted: `${Math.round(effectiveGroundingRatio * 100)}% grounded`,
      thresholdFormatted: `>= ${Math.round(th.groundingPass * 100)}%`,
      summary: `${groundedCount}/${totalInteractive} interactive controls grounded · ${pseudoDivTraps.length} <div> traps · ${unnamedNodes.length} unnamed · ${ambiguousLocators.length} ambiguous collisions`,
      details: {
        totalInteractive,
        groundedCount,
        unnamedCount: unnamedNodes.length,
        pseudoDivTrapCount: pseudoDivTraps.length,
        weakNamedCount: weakNamedNodes.length,
        ambiguousLocatorGroups: ambiguousLocators.slice(0, 8)
      },
      issues: ax1Issues
    },
    {
      id: 'ax-2-token-snr',
      code: 'AX-2',
      name: 'AXTree Signal-to-Noise Ratio & Token Cost',
      shortName: 'AXTree Token & SNR',
      weight: w.ax2,
      weightPercent: Math.round(w.ax2 * 100),
      score: ax2Score,
      status: ax2Status,
      valueFormatted: `~${estimatedAxTokens.toLocaleString()} tok · ${Math.round(snr * 100)}% SNR`,
      thresholdFormatted: `<= ${th.tokenPass.toLocaleString()} tok`,
      summary: `~${estimatedAxTokens.toLocaleString()} AX tokens (vs ~${estimatedRawHtmlTokens.toLocaleString()} raw HTML tokens) · ${meaningfulAxNodes}/${totalAxNodes} meaningful AX nodes · ${unhiddenSvgs} unhidden SVGs`,
      details: {
        totalDomNodes,
        totalAxNodes,
        meaningfulAxNodes,
        snr,
        estimatedAxTokens,
        estimatedRawHtmlTokens,
        unhiddenDecorativeSvgs: unhiddenSvgs,
        nonVirtualizedLists
      },
      issues: ax2Issues
    },
    {
      id: 'ax-3-spatial-hit-test',
      code: 'AX-3',
      name: 'Spatial Hit-Test Integrity & Ghost Layers',
      shortName: 'Hit-Test & Occlusion',
      weight: w.ax3,
      weightPercent: Math.round(w.ax3 * 100),
      score: ax3Score,
      status: ax3Status,
      valueFormatted: `${Math.round(hitTestPassRatio * 100)}% unobstructed`,
      thresholdFormatted: `>= ${Math.round(th.hitTestPass * 100)}%`,
      summary: `${testedNodes.length - occludedNodes.length}/${testedNodes.length} viewport targets pass center hit-test · ${occludedNodes.length} occluded · ${undersizedNodes.length} <24px targets`,
      details: {
        testedViewportTargets: testedNodes.length,
        occludedCount: occludedNodes.length,
        undersizedCount: undersizedNodes.length,
        crowdedCount: crowdedNodes.length,
        occludedSamples: occludedNodes.slice(0, 8).map(n => ({
          target: n.selector,
          name: n.accessibleName,
          occludedBy: n.hitTest?.occludedBy
        }))
      },
      issues: ax3Issues
    },
    {
      id: 'ax-4-hydration-async',
      code: 'AX-4',
      name: 'Hydration Readiness & Async State Traps',
      shortName: 'Hydration & Async',
      weight: w.ax4,
      weightPercent: Math.round(w.ax4 * 100),
      score: ax4Score,
      status: ax4Status,
      valueFormatted: `CLS ${clsScore.toFixed(3)} · ${deadHydrationControls} dead`,
      thresholdFormatted: `CLS <= ${th.clsPass.toFixed(2)}`,
      summary: `${mw.framework ? `Framework: ${mw.framework} · ` : ''}${deadHydrationControls} unhydrated/dead click traps · ${unmarkedLoaders} unmarked async loaders · CLS ${clsScore.toFixed(3)}`,
      details: {
        framework: mw.framework || null,
        hydrationComplete: mw.hydrationComplete !== false,
        clsScore,
        deadHydrationControls,
        unmarkedLoadingIndicators: unmarkedLoaders,
        pendingResourceCount: pendingResources
      },
      issues: ax4Issues
    },
    {
      id: 'ax-5-state-feedback',
      code: 'AX-5',
      name: 'Deterministic Action Feedback & State',
      shortName: 'State & Feedback',
      weight: w.ax5,
      weightPercent: Math.round(w.ax5 * 100),
      score: ax5Score,
      status: ax5Status,
      valueFormatted: `${Math.round(ax5Ratio * 100)}% observable`,
      thresholdFormatted: `>= ${Math.round(th.statePass * 100)}%`,
      summary: `${labeledFields}/${totalFields} labeled inputs · ${statefulWithAria}/${statefulTotal} ARIA-stateful widgets · ${liveRegionCount} live feedback region(s)`,
      details: {
        totalFields,
        labeledFields,
        placeholderOnlyFields,
        syntheticInputTraps,
        statefulWidgetsTotal: statefulTotal,
        statefulWidgetsWithAria: statefulWithAria,
        liveRegionCount
      },
      issues: ax5Issues
    },
    {
      id: 'ax-6-agentic-protocol',
      code: 'AX-6',
      name: 'Agentic Protocol (WebMCP / llms.txt) & Friction',
      shortName: 'WebMCP & Protocols',
      weight: w.ax6,
      weightPercent: Math.round(w.ax6 * 100),
      score: ax6Score,
      status: ax6Status,
      valueFormatted: [
        hasWebMcp ? `WebMCP (${webMcpTools.length || ps.declarativeAgentTools})` : null,
        hasLlmsTxt ? 'llms.txt' : null,
        hasStructuredData ? 'JSON-LD' : null
      ].filter(Boolean).join(' + ') || (modalWall || antiBot ? 'Blocker detected' : 'UI-only'),
      thresholdFormatted: 'No blockers + Protocol',
      summary: `WebMCP: ${hasWebMcp ? `Yes (${webMcpTools.length || ps.declarativeAgentTools} tools)` : 'No'} · /llms.txt: ${hasLlmsTxt ? 'Yes' : 'No'} · JSON-LD: ${jsonLdTypes.length > 0 ? jsonLdTypes.join(', ') : 'None'}${modalWall ? ' · Modal wall!' : ''}`,
      details: {
        hasWebMcp,
        webMcpTools,
        hasLlmsTxt,
        llmsTxtUrl: t.llmsTxtStatus?.url || null,
        jsonLdTypes,
        hasMainLandmark: Boolean(ps.hasMainLandmark),
        hasSkipLink: Boolean(ps.hasSkipLink),
        modalWallDetected: modalWall,
        antiBotChallengeDetected: antiBot
      },
      issues: ax6Issues
    }
  ];

  const weightedSum = metrics.reduce((acc, m) => acc + (m.score * m.weight), 0);
  const overallAxScore = clampScore(weightedSum);
  const passCount = metrics.filter(m => m.status === 'pass').length;
  const warnCount = metrics.filter(m => m.status === 'warning').length;
  const failCount = metrics.filter(m => m.status === 'fail').length;

  const allAxIssues = metrics.flatMap(m =>
    m.issues.map(iss => ({
      ...iss,
      heuristic: `${m.code}: ${m.shortName}`,
      profile: 'AI Browser Agent (AX Engine)'
    }))
  );

  // Build Agent Vision (AX X-Ray) overlay payload for live page rendering
  const somMarks = [];
  const blindSpots = [];
  const occludedTargets = [];

  nodes.forEach((n) => {
    if (!n.selector) return;
    const isOccluded = n.hitTest?.tested && !n.hitTest.passed;
    const isBlind = !n.accessibleName || n.nameSource === 'missing' || (n.isPseudoElement && (!n.computedRole || n.computedRole === 'generic' || !n.hasKeyboardAccess));

    if (isOccluded && occludedTargets.length < 35) {
      occludedTargets.push({
        selector: n.selector,
        role: n.computedRole || n.tag,
        name: n.accessibleName || '(unnamed)',
        occludedBy: n.hitTest?.occludedBy || 'overlay'
      });
    } else if (isBlind && blindSpots.length < 40) {
      blindSpots.push({
        selector: n.selector,
        tag: n.tag,
        reason: !n.accessibleName ? 'Empty accessible name' : `<${n.tag}> without role/keyboard`
      });
    } else if (!isBlind && !isOccluded && somMarks.length < 55) {
      somMarks.push({
        ref: `@e${somMarks.length + 1}`,
        selector: n.selector,
        role: n.computedRole || n.tag,
        name: (n.accessibleName || '').slice(0, 34)
      });
    }
  });

  const positives = [];
  if (ax1Status === 'pass') positives.push(`High semantic grounding (${Math.round(effectiveGroundingRatio * 100)}%) — agents can reliably locate interactive elements via role and name.`);
  if (ax2Status === 'pass') positives.push(`Lean AXTree footprint (~${estimatedAxTokens.toLocaleString()} tokens, ${Math.round(snr * 100)}% SNR) — fast, low-cost LLM context consumption.`);
  if (ax3Status === 'pass') positives.push(`Clean spatial hit-testing (${Math.round(hitTestPassRatio * 100)}%) — zero ghost-layer click interceptions across viewport controls.`);
  if (hasWebMcp) positives.push(`Native W3C WebMCP tools registered (${webMcpTools.map(tl => tl.name || tl).join(', ') || ps.declarativeAgentTools}) for direct deterministic agent execution.`);
  if (hasLlmsTxt) positives.push('Machine-readable /llms.txt discovery index is published at the domain root.');
  if (hasStructuredData) positives.push(`Structured JSON-LD (${jsonLdTypes.slice(0, 4).join(', ')}) aids instant entity comprehension.`);

  return {
    score: overallAxScore,
    grade: getAxGrade(overallAxScore),
    instrumentationMode: t.instrumentationMode || 'mv3-hybrid',
    archetypeId: calibration.id,
    archetypeLabel: calibration.label,
    passCount,
    warnCount,
    failCount,
    totalMetrics: metrics.length,
    metrics,
    tokenSimulation: {
      totalDomNodes,
      totalAxNodes,
      meaningfulAxNodes,
      snr,
      estimatedAxTokens,
      estimatedRawHtmlTokens,
      htmlCompressionPercent: estimatedRawHtmlTokens > 0
        ? Math.max(0, Math.round((1 - estimatedAxTokens / estimatedRawHtmlTokens) * 100))
        : 0,
      stepCostEstimates
    },
    axSnapshotPreview: ts.axSnapshotPreview || '',
    xrayTargets: {
      score: overallAxScore,
      grade: getAxGrade(overallAxScore),
      estimatedAxTokens,
      somMarks,
      blindSpots,
      occludedTargets
    },
    issues: allAxIssues,
    positives
  };
}
