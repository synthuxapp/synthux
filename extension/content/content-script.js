/**
 * synthux — Content Script
 * 
 * Injected into the active page to extract DOM data for UX analysis.
 * Runs in the page context and communicates with the Service Worker via messages.
 * 
 * Collected data:
 * - Meta tags (title, description, lang, viewport, OG)
 * - DOM structure (headings, landmarks, forms)
 * - Navigation (menus, breadcrumbs, footer links, skip links)
 * - Content (text, images, CTAs, links)
 * - Accessibility (ARIA, tab order, color contrast, focus indicators)
 * - Performance metrics (DOM size, resource counts)
 */

// Prevent multiple injections
if (window.__synthux_injected__) {
  // Already injected — just listen for new messages
} else {
  window.__synthux_injected__ = true;

  // ─── Message Listener ──────────────────────────────────────────────────────

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'EXTRACT_DOM') {
      try {
        const data = extractPageData(message.mainWorldSignals || null);
        sendResponse(data);
      } catch (err) {
        sendResponse({ error: err.message });
      }
      return false; // synchronous response
    }

    if (message.type === 'EXTRACT_AX_TELEMETRY') {
      try {
        const axTelemetry = extractAxTelemetry(message.mainWorldSignals || null);
        sendResponse({ axTelemetry });
      } catch (err) {
        sendResponse({ error: err.message });
      }
      return false;
    }

    if (message.type === 'RUN_AXE_AUDIT') {
      runAxeAudit(message.options || {}).then(result => {
        sendResponse(result);
      }).catch(err => {
        sendResponse({ error: err.message });
      });
      return true; // async response
    }

    return false;
  });
}

// ─── Main Extraction ─────────────────────────────────────────────────────────

function extractPageData(mainWorldSignals = null) {
  return {
    meta: extractMeta(),
    structure: extractStructure(),
    navigation: extractNavigation(),
    content: extractContent(),
    accessibility: extractAccessibility(),
    performance: extractPerformance(),
    axTelemetry: extractAxTelemetry(mainWorldSignals)
  };
}

// ─── Meta Information ────────────────────────────────────────────────────────

function extractMeta() {
  const getMeta = (name) => {
    const el = document.querySelector(`meta[name="${name}"], meta[property="${name}"]`);
    return el?.getAttribute('content') || null;
  };

  return {
    title: document.title || null,
    description: getMeta('description'),
    lang: document.documentElement.lang || null,
    viewport: getMeta('viewport'),
    charset: document.characterSet || null,
    ogTags: {
      title: getMeta('og:title'),
      description: getMeta('og:description'),
      image: getMeta('og:image'),
      type: getMeta('og:type'),
      url: getMeta('og:url')
    },
    canonical: document.querySelector('link[rel="canonical"]')?.href || null,
    favicon: document.querySelector('link[rel="icon"], link[rel="shortcut icon"]')?.href || null
  };
}

// ─── DOM Structure ───────────────────────────────────────────────────────────

function extractStructure() {
  // Headings
  const headings = [];
  document.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((h, index) => {
    headings.push({
      level: parseInt(h.tagName[1]),
      text: h.textContent.trim().substring(0, 200),
      order: index
    });
  });

  // ARIA landmarks
  const landmarks = [];
  const landmarkRoles = ['banner', 'navigation', 'main', 'complementary', 'contentinfo', 'search', 'form', 'region'];
  
  // Check role attributes
  landmarkRoles.forEach(role => {
    document.querySelectorAll(`[role="${role}"]`).forEach(el => {
      landmarks.push({
        role,
        label: el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || null,
        tag: el.tagName.toLowerCase()
      });
    });
  });

  // Check semantic HTML elements that are implicit landmarks
  const semanticLandmarks = {
    'header': 'banner',
    'nav': 'navigation',
    'main': 'main',
    'aside': 'complementary',
    'footer': 'contentinfo'
  };

  Object.entries(semanticLandmarks).forEach(([tag, role]) => {
    document.querySelectorAll(tag).forEach(el => {
      if (!el.getAttribute('role')) {
        landmarks.push({
          role,
          label: el.getAttribute('aria-label') || null,
          tag
        });
      }
    });
  });

  // Forms
  const forms = [];
  document.querySelectorAll('form').forEach(form => {
    const fields = [];
    form.querySelectorAll('input, select, textarea').forEach(field => {
      const label = findLabelForField(field);
      fields.push({
        type: field.type || field.tagName.toLowerCase(),
        name: field.name || null,
        label: label,
        required: field.required || field.getAttribute('aria-required') === 'true',
        hasValidation: field.pattern || field.minLength > 0 || field.maxLength < Infinity || field.min || field.max,
        placeholder: field.placeholder || null,
        ariaDescribedBy: field.getAttribute('aria-describedby') || null
      });
    });

    forms.push({
      action: form.action || null,
      method: form.method || 'get',
      fields,
      hasSubmitButton: !!form.querySelector('[type="submit"], button:not([type="button"])'),
      hasErrorDisplay: !!form.querySelector('[role="alert"], .error, .invalid, .form-error')
    });
  });

  return { headings, landmarks, forms };
}

// ─── Navigation ──────────────────────────────────────────────────────────────

function extractNavigation() {
  // Main navigation
  const navs = document.querySelectorAll('nav, [role="navigation"]');
  const mainMenu = { items: [], depth: 0 };

  if (navs.length > 0) {
    const primaryNav = navs[0]; // assume first nav is primary
    const { items, maxDepth } = extractMenuItems(primaryNav);
    mainMenu.items = items;
    mainMenu.depth = maxDepth;
  }

  // Breadcrumbs
  const breadcrumb = !!(
    document.querySelector('[aria-label*="breadcrumb" i]') ||
    document.querySelector('[role="navigation"][aria-label*="breadcrumb" i]') ||
    document.querySelector('.breadcrumb, .breadcrumbs, [class*="breadcrumb"]') ||
    document.querySelector('ol[itemtype*="BreadcrumbList"]')
  );

  // Footer links
  const footer = document.querySelector('footer, [role="contentinfo"]');
  const footerLinks = [];
  if (footer) {
    footer.querySelectorAll('a[href]').forEach(a => {
      footerLinks.push({
        text: a.textContent.trim().substring(0, 100),
        href: a.href
      });
    });
  }

  // Skip navigation
  const skipLinks = !!(
    document.querySelector('a[href="#main"], a[href="#content"], a.skip-link, a.skip-nav, [class*="skip"]')
  );

  // Search functionality
  const hasSearch = !!(
    document.querySelector('[role="search"]') ||
    document.querySelector('input[type="search"]') ||
    document.querySelector('input[name*="search" i], input[name*="query" i], input[name="q"]')
  );

  return {
    navCount: navs.length,
    mainMenu,
    breadcrumb,
    footerLinks: footerLinks.slice(0, 30), // limit
    skipLinks,
    hasSearch
  };
}

// ─── Content ─────────────────────────────────────────────────────────────────

function extractContent() {
  // Text content length
  const bodyText = document.body?.innerText || '';
  const textLength = bodyText.length;
  const wordCount = bodyText.split(/\s+/).filter(Boolean).length;

  // Images
  const images = [];
  document.querySelectorAll('img').forEach(img => {
    images.push({
      src: img.src?.substring(0, 200) || null,
      alt: img.alt || null,
      hasAlt: img.hasAttribute('alt'),
      isDecorative: img.getAttribute('role') === 'presentation' || img.alt === '',
      width: img.naturalWidth || img.width || null,
      height: img.naturalHeight || img.height || null
    });
  });

  // CTAs (buttons and prominent links)
  const ctas = [];
  document.querySelectorAll('button, [role="button"], a.btn, a.button, a[class*="cta"], input[type="submit"]').forEach(el => {
    ctas.push({
      text: el.textContent.trim().substring(0, 100),
      type: el.tagName.toLowerCase(),
      tag: el.tagName.toLowerCase(),
      isDisabled: el.disabled || el.getAttribute('aria-disabled') === 'true',
      hasIcon: !!el.querySelector('svg, img, i, [class*="icon"]')
    });
  });

  // Links
  const allLinks = document.querySelectorAll('a[href]');
  let internalLinks = 0;
  let externalLinks = 0;
  const currentHost = window.location.hostname;

  allLinks.forEach(link => {
    try {
      const url = new URL(link.href);
      if (url.hostname === currentHost) {
        internalLinks++;
      } else {
        externalLinks++;
      }
    } catch {
      internalLinks++;
    }
  });

  return {
    textLength,
    wordCount,
    images: images.slice(0, 50), // limit
    imageCount: images.length,
    imagesWithoutAlt: images.filter(i => !i.hasAlt).length,
    ctas: ctas.slice(0, 20),
    internalLinks,
    externalLinks,
    totalLinks: allLinks.length
  };
}

// ─── Accessibility ───────────────────────────────────────────────────────────

function extractAccessibility() {
  // ARIA roles
  const ariaRoles = [];
  document.querySelectorAll('[role]').forEach(el => {
    const role = el.getAttribute('role');
    if (!ariaRoles.includes(role)) {
      ariaRoles.push(role);
    }
  });

  // Tab order issues
  const tabOrderIssues = [];
  document.querySelectorAll('[tabindex]').forEach(el => {
    const tabindex = parseInt(el.getAttribute('tabindex'));
    if (tabindex > 0) {
      tabOrderIssues.push({
        element: describeElement(el),
        tabindex,
        issue: 'Positive tabindex disrupts natural tab order'
      });
    }
  });

  // Color contrast sampling (check key text elements)
  const contrastResults = sampleColorContrast();

  // Focus indicators
  const focusIndicators = checkFocusIndicators();

  // Interactive elements without accessible names
  const unlabeledInteractives = [];
  document.querySelectorAll('button, a, input, select, textarea, [role="button"], [role="link"]').forEach(el => {
    const name = getAccessibleName(el);
    if (!name) {
      unlabeledInteractives.push({
        element: describeElement(el),
        tag: el.tagName.toLowerCase(),
        type: el.type || null
      });
    }
  });

  // Language attribute
  const hasLangAttr = !!document.documentElement.lang;

  return {
    ariaRoles,
    tabOrderIssues: tabOrderIssues.slice(0, 10),
    contrastResults: contrastResults.slice(0, 20),
    focusIndicators,
    unlabeledInteractives: unlabeledInteractives.slice(0, 20),
    hasLangAttr,
    hasSkipNav: !!document.querySelector('a[href="#main"], a[href="#content"], .skip-link'),
    totalInteractiveElements: document.querySelectorAll('a, button, input, select, textarea, [role="button"], [role="link"]').length
  };
}

// ─── Performance ─────────────────────────────────────────────────────────────

function extractPerformance() {
  return {
    domSize: document.querySelectorAll('*').length,
    htmlSize: document.documentElement.outerHTML.length,
    imageCount: document.querySelectorAll('img').length,
    scriptCount: document.querySelectorAll('script').length,
    styleSheetCount: document.styleSheets.length,
    iframeCount: document.querySelectorAll('iframe').length,
    hasViewportMeta: !!document.querySelector('meta[name="viewport"]'),
    loadingState: {
      hasLoadingIndicators: !!(
        document.querySelector('[class*="loading"]') ||
        document.querySelector('[class*="spinner"]') ||
        document.querySelector('[aria-busy="true"]') ||
        document.querySelector('[role="progressbar"]')
      ),
      hasProgressBars: !!document.querySelector('progress, [role="progressbar"]'),
      hasSkeletons: !!document.querySelector('[class*="skeleton"]')
    }
  };
}

// ─── Helper Functions ────────────────────────────────────────────────────────

function findLabelForField(field) {
  // Check for explicit label via for/id
  if (field.id) {
    const label = document.querySelector(`label[for="${field.id}"]`);
    if (label) return label.textContent.trim().substring(0, 100);
  }

  // Check for wrapping label
  const parentLabel = field.closest('label');
  if (parentLabel) return parentLabel.textContent.trim().substring(0, 100);

  // Check aria-label
  if (field.getAttribute('aria-label')) return field.getAttribute('aria-label');

  // Check aria-labelledby
  const labelledBy = field.getAttribute('aria-labelledby');
  if (labelledBy) {
    const labelEl = document.getElementById(labelledBy);
    if (labelEl) return labelEl.textContent.trim().substring(0, 100);
  }

  return null;
}

function extractMenuItems(navElement, depth = 0) {
  let maxDepth = depth;
  const items = [];

  const links = navElement.querySelectorAll(':scope > ul > li, :scope > ol > li, :scope > a, :scope > div > a');
  
  links.forEach(item => {
    const link = item.tagName === 'A' ? item : item.querySelector('a');
    if (link) {
      const entry = {
        text: link.textContent.trim().substring(0, 100),
        href: link.href,
        depth
      };

      // Check for submenus
      const submenu = item.querySelector('ul, ol, [role="menu"]');
      if (submenu) {
        const sub = extractMenuItems(submenu, depth + 1);
        entry.children = sub.items;
        maxDepth = Math.max(maxDepth, sub.maxDepth);
      }

      items.push(entry);
    }
  });

  return { items: items.slice(0, 30), maxDepth };
}

function describeElement(el) {
  let desc = el.tagName.toLowerCase();
  if (el.id) desc += `#${el.id}`;
  if (el.className && typeof el.className === 'string') {
    desc += '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.');
  }
  const text = el.textContent?.trim().substring(0, 50);
  if (text) desc += ` "${text}"`;
  return desc;
}

function getAccessibleName(el) {
  // aria-label
  const ariaLabel = el.getAttribute('aria-label');
  if (ariaLabel) return ariaLabel.trim();

  // aria-labelledby
  const labelledBy = el.getAttribute('aria-labelledby');
  if (labelledBy) {
    const labelEl = document.getElementById(labelledBy);
    if (labelEl) return labelEl.textContent.trim();
  }

  // Text content (for buttons, links)
  const text = el.textContent?.trim();
  if (text) return text;

  // title attribute
  const title = el.getAttribute('title');
  if (title) return title.trim();

  // alt for images inside
  const img = el.querySelector('img[alt]');
  if (img?.alt) return img.alt.trim();

  // value for inputs
  if (el.value) return el.value.trim();

  // placeholder
  if (el.placeholder) return el.placeholder.trim();

  return null;
}

function sampleColorContrast() {
  const results = [];
  const textElements = document.querySelectorAll('p, h1, h2, h3, h4, h5, h6, span, a, button, label, li');
  
  // Sample up to 20 elements
  const sample = Array.from(textElements).slice(0, 20);

  sample.forEach(el => {
    try {
      const style = window.getComputedStyle(el);
      const color = style.color;
      const bgColor = getEffectiveBackgroundColor(el);
      const fontSize = parseFloat(style.fontSize);
      const fontWeight = parseInt(style.fontWeight) || 400;

      if (color && bgColor) {
        const ratio = calculateContrastRatio(parseColor(color), parseColor(bgColor));
        const isLargeText = fontSize >= 18 || (fontSize >= 14 && fontWeight >= 700);
        const requiredRatio = isLargeText ? 3.0 : 4.5;

        results.push({
          element: describeElement(el),
          foreground: color,
          background: bgColor,
          ratio: Math.round(ratio * 100) / 100,
          passes: ratio >= requiredRatio,
          required: requiredRatio,
          isLargeText
        });
      }
    } catch {
      // Skip elements that can't be analyzed
    }
  });

  return results;
}

function getEffectiveBackgroundColor(el) {
  let current = el;
  while (current && current !== document.documentElement) {
    const bg = window.getComputedStyle(current).backgroundColor;
    if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') {
      return bg;
    }
    current = current.parentElement;
  }
  return 'rgb(255, 255, 255)'; // default white
}

function parseColor(colorStr) {
  const match = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (match) {
    return { r: parseInt(match[1]), g: parseInt(match[2]), b: parseInt(match[3]) };
  }
  return { r: 0, g: 0, b: 0 };
}

function calculateContrastRatio(fg, bg) {
  const lum1 = relativeLuminance(fg);
  const lum2 = relativeLuminance(bg);
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  return (lighter + 0.05) / (darker + 0.05);
}

function relativeLuminance({ r, g, b }) {
  const [rs, gs, bs] = [r, g, b].map(c => {
    c = c / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function checkFocusIndicators() {
  // Can't fully test this without user interaction, but check for
  // CSS rules that remove outlines
  let removesOutlines = false;

  try {
    for (const sheet of document.styleSheets) {
      try {
        for (const rule of sheet.cssRules || []) {
          if (rule.cssText && rule.cssText.includes('outline') && 
              (rule.cssText.includes('outline: none') || rule.cssText.includes('outline: 0'))) {
            if (rule.selectorText && 
                (rule.selectorText.includes(':focus') || rule.selectorText === '*')) {
              removesOutlines = true;
              break;
            }
          }
        }
      } catch {
        // Cross-origin stylesheets can't be read
      }
      if (removesOutlines) break;
    }
  } catch {
    // Stylesheet access might fail
  }

  return {
    removesOutlines,
    hasFocusVisibleStyles: !!document.querySelector('style, link[rel="stylesheet"]'), // Can't check this reliably
    note: removesOutlines 
      ? 'Warning: CSS rules detected that remove focus outlines'
      : 'No obvious focus indicator removal detected'
  };
}

// ─── axe-core WCAG Audit ─────────────────────────────────────────────────────

async function runAxeAudit(options = {}) {
  // Inject axe-core if not already loaded
  if (typeof window.axe === 'undefined') {
    try {
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = chrome.runtime.getURL('content/axe.min.js');
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Failed to load axe-core script'));
        (document.head || document.documentElement).appendChild(script);
      });
    } catch (injectErr) {
      // CSP may block script injection — try alternative approach
      console.warn('[synthux] Direct axe injection failed, trying fetch fallback:', injectErr.message);
      try {
        const response = await fetch(chrome.runtime.getURL('content/axe.min.js'));
        const code = await response.text();
        const fn = new Function(code);
        fn();
      } catch (fetchErr) {
        throw new Error('axe-core injection blocked by page CSP: ' + fetchErr.message);
      }
    }

    // Poll for axe availability (script may initialize async)
    let retries = 0;
    while (typeof window.axe === 'undefined' && retries < 20) {
      await new Promise(r => setTimeout(r, 50));
      retries++;
    }
  }

  if (typeof window.axe === 'undefined') {
    throw new Error('axe-core not available after injection (CSP may be blocking)');
  }

  // Run axe audit
  const axeOptions = {
    runOnly: {
      type: 'tag',
      values: options.tags || ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']
    },
    resultTypes: ['violations', 'passes', 'incomplete']
  };

  const results = await window.axe.run(document, axeOptions);

  // Return structured results
  return {
    violations: (results.violations || []).map(v => ({
      id: v.id,
      impact: v.impact, // critical, serious, moderate, minor
      description: v.description,
      help: v.help,
      helpUrl: v.helpUrl,
      tags: v.tags.filter(t => t.startsWith('wcag')),
      nodes: v.nodes.slice(0, 10).map(n => ({
        html: n.html?.substring(0, 200),
        target: n.target?.[0] || '',
        failureSummary: n.failureSummary?.substring(0, 300)
      }))
    })),
    passes: results.passes?.length || 0,
    incomplete: (results.incomplete || []).map(v => ({
      id: v.id,
      impact: v.impact,
      description: v.description,
      help: v.help,
      nodes: v.nodes?.length || 0
    })),
    timestamp: Date.now(),
    url: window.location.href
  };
}

// ─── AX (Agent Experience) Telemetry Extraction ──────────────────────────────

function buildUniqueSelector(el) {
  if (!el || el.nodeType !== 1) return '';
  if (el.id && typeof CSS !== 'undefined' && CSS.escape) {
    const escapedId = `#${CSS.escape(el.id)}`;
    try {
      if (document.querySelectorAll(escapedId).length === 1) return escapedId;
    } catch {}
  }

  const parts = [];
  let curr = el;
  let depth = 0;
  while (curr && curr.nodeType === 1 && curr !== document.documentElement && depth < 5) {
    let part = curr.tagName.toLowerCase();
    if (curr.id && typeof CSS !== 'undefined' && CSS.escape) {
      part = `#${CSS.escape(curr.id)}`;
      parts.unshift(part);
      break;
    }

    if (curr.classList && curr.classList.length > 0) {
      const safeClasses = Array.from(curr.classList)
        .filter(c => c && c.length < 36 && !c.startsWith('__synthux'))
        .slice(0, 2)
        .map(c => (typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(c) : c.replace(/[^a-zA-Z0-9_-]/g, '')));
      if (safeClasses.length > 0) {
        part += `.${safeClasses.join('.')}`;
      }
    }

    const parent = curr.parentElement;
    if (parent) {
      const sameTagSiblings = Array.from(parent.children).filter(ch => ch.tagName === curr.tagName);
      if (sameTagSiblings.length > 1) {
        const idx = sameTagSiblings.indexOf(curr) + 1;
        part += `:nth-of-type(${idx})`;
      }
    }

    parts.unshift(part);
    const candidate = parts.join(' > ');
    try {
      if (document.querySelectorAll(candidate).length === 1) return candidate;
    } catch {}

    curr = parent;
    depth++;
  }

  return parts.join(' > ');
}

function isElementVisiblyRendered(el, styleCache) {
  if (!el || el.nodeType !== 1) return false;
  if (el.id === '__synthux-overlay-root__' || el.closest?.('#__synthux-overlay-root__')) return false;
  if (el.hasAttribute('hidden') || el.hasAttribute('inert')) return false;
  const style = styleCache?.get(el) || window.getComputedStyle(el);
  if (styleCache && !styleCache.has(el)) styleCache.set(el, style);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  return true;
}

function computeSemanticRole(el) {
  const explicit = (el.getAttribute('role') || '').trim().toLowerCase().split(/\s+/)[0];
  if (explicit) return explicit;

  const tag = el.tagName.toLowerCase();
  if (tag === 'button' || tag === 'summary') return 'button';
  if (tag === 'a' && el.hasAttribute('href')) return 'link';
  if (tag === 'textarea') return 'textbox';
  if (tag === 'select') return el.multiple || Number(el.size) > 1 ? 'listbox' : 'combobox';
  if (tag === 'input') {
    const t = (el.getAttribute('type') || 'text').toLowerCase();
    if (t === 'button' || t === 'submit' || t === 'reset' || t === 'image') return 'button';
    if (t === 'checkbox') return el.hasAttribute('switch') ? 'switch' : 'checkbox';
    if (t === 'radio') return 'radio';
    if (t === 'range') return 'slider';
    if (t === 'number') return 'spinbutton';
    if (t === 'search') return 'searchbox';
    return 'textbox';
  }
  if (tag === 'dialog') return 'dialog';
  if (tag === 'nav') return 'navigation';
  if (tag === 'main') return 'main';
  if (tag === 'header') return 'banner';
  if (tag === 'footer') return 'contentinfo';
  if (tag === 'aside') return 'complementary';
  if (/^h[1-6]$/.test(tag)) return 'heading';
  if (tag === 'img') return el.getAttribute('alt') === '' ? 'presentation' : 'img';
  return 'generic';
}

function collectVisibleSubtreeText(root, depth = 0) {
  if (!root || depth > 5) return '';
  if (root.nodeType === 3) return root.nodeValue || '';
  if (root.nodeType !== 1) return '';
  const tag = root.tagName.toLowerCase();
  if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'template') return '';
  if (root.getAttribute('aria-hidden') === 'true' || root.hasAttribute('hidden')) return '';
  try {
    const st = window.getComputedStyle(root);
    if (st.display === 'none' || st.visibility === 'hidden') return '';
  } catch {}
  if (tag === 'img' && root.alt) return ` ${root.alt} `;
  if (tag === 'svg') {
    const svgLabel = root.getAttribute('aria-label') || root.querySelector('title')?.textContent || '';
    return svgLabel ? ` ${svgLabel} ` : '';
  }

  let acc = '';
  for (const child of root.childNodes) {
    acc += collectVisibleSubtreeText(child, depth + 1);
    if (acc.length > 160) break;
  }
  return acc;
}

function computeAccNameWithSource(el) {
  const labelledBy = el.getAttribute('aria-labelledby');
  if (labelledBy) {
    const text = labelledBy
      .trim()
      .split(/\s+/)
      .map(id => document.getElementById(id)?.textContent?.trim() || '')
      .filter(Boolean)
      .join(' ')
      .trim();
    if (text) return { name: text.slice(0, 120), source: 'aria-labelledby' };
  }

  const ariaLabel = el.getAttribute('aria-label')?.trim();
  if (ariaLabel) return { name: ariaLabel.slice(0, 120), source: 'aria-label' };

  const tag = el.tagName.toLowerCase();
  if (tag === 'input' || tag === 'select' || tag === 'textarea') {
    const inputType = (el.getAttribute('type') || '').toLowerCase();
    if ((inputType === 'submit' || inputType === 'button' || inputType === 'reset') && el.value?.trim()) {
      return { name: el.value.trim().slice(0, 120), source: 'value' };
    }
    if (el.id && typeof CSS !== 'undefined' && CSS.escape) {
      const explicitLabel = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      const lblText = explicitLabel ? collectVisibleSubtreeText(explicitLabel).replace(/\s+/g, ' ').trim() : '';
      if (lblText) return { name: lblText.slice(0, 120), source: 'label' };
    }
    const parentLabel = el.closest('label');
    if (parentLabel) {
      const cloneText = collectVisibleSubtreeText(parentLabel).replace(/\s+/g, ' ').trim();
      if (cloneText) return { name: cloneText.slice(0, 120), source: 'label' };
    }
  }

  if (tag === 'img' && el.alt?.trim()) {
    return { name: el.alt.trim().slice(0, 120), source: 'alt' };
  }

  const subtreeText = collectVisibleSubtreeText(el).replace(/\s+/g, ' ').trim();
  if (subtreeText) {
    return { name: subtreeText.slice(0, 120), source: 'text' };
  }

  const placeholder = el.getAttribute('placeholder')?.trim();
  if (placeholder) {
    return { name: placeholder.slice(0, 120), source: 'placeholder-only' };
  }

  const titleAttr = el.getAttribute('title')?.trim();
  if (titleAttr) {
    return { name: titleAttr.slice(0, 120), source: 'title-only' };
  }

  return { name: '', source: 'missing' };
}

function runSpatialHitTest(el, rect, vw, vh) {
  const inViewport = (
    rect.width >= 2 &&
    rect.height >= 2 &&
    rect.bottom > 4 &&
    rect.right > 4 &&
    rect.top < vh - 4 &&
    rect.left < vw - 4
  );

  if (!inViewport) {
    return { tested: false, passed: true, occludedBy: null };
  }

  const cx = Math.min(vw - 2, Math.max(2, rect.left + rect.width / 2));
  const cy = Math.min(vh - 2, Math.max(2, rect.top + rect.height / 2));

  try {
    const stack = document.elementsFromPoint(cx, cy).filter(
      node => node.id !== '__synthux-overlay-root__' && !node.closest?.('#__synthux-overlay-root__')
    );
    if (stack.length === 0) {
      return { tested: true, passed: true, occludedBy: null };
    }

    const topEl = stack[0];
    if (
      topEl === el ||
      el.contains(topEl) ||
      (topEl.tagName === 'LABEL' && topEl.contains(el)) ||
      (el.closest('button, a[href], label') && el.closest('button, a[href], label') === topEl.closest('button, a[href], label'))
    ) {
      return { tested: true, passed: true, occludedBy: null };
    }

    return {
      tested: true,
      passed: false,
      occludedBy: buildUniqueSelector(topEl) || topEl.tagName.toLowerCase()
    };
  } catch {
    return { tested: false, passed: true, occludedBy: null };
  }
}

function extractAxTelemetry(mainWorldSignals = null) {
  const styleCache = new Map();
  const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
  const vh = window.innerHeight || document.documentElement.clientHeight || 800;
  const mw = mainWorldSignals || {};
  const frameworkSelectorSet = new Set(Array.isArray(mw.frameworkHandlerSelectors) ? mw.frameworkHandlerSelectors : []);

  // 1. Collect native, ARIA, and pseudo-interactive candidates
  const candidateSet = new Set();
  const nativeAndAriaSelector = [
    'button',
    'a[href]',
    'input:not([type="hidden"])',
    'select',
    'textarea',
    'summary',
    '[contenteditable="true"]',
    '[role="button"]',
    '[role="link"]',
    '[role="menuitem"]',
    '[role="tab"]',
    '[role="checkbox"]',
    '[role="switch"]',
    '[role="radio"]',
    '[role="combobox"]',
    '[role="textbox"]',
    '[role="slider"]',
    '[onclick]',
    '[tabindex]:not([tabindex="-1"])'
  ].join(',');

  document.querySelectorAll(nativeAndAriaSelector).forEach(el => candidateSet.add(el));

  // Add elements detected by MAIN world React/Vue click handler probe
  frameworkSelectorSet.forEach(sel => {
    try {
      const el = document.querySelector(sel);
      if (el) candidateSet.add(el);
    } catch {}
  });

  // Scan bounded DOM for cursor:pointer pseudo-buttons, AXTree SNR, SVGs, and large lists
  const allElements = document.querySelectorAll('body *');
  const maxDomScan = Math.min(allElements.length, 6000);
  let totalAxNodes = 0;
  let meaningfulAxNodes = 0;
  let genericWrapperAxNodes = 0;
  let unhiddenDecorativeSvgs = 0;
  let sampleUnhiddenSvgSelector = null;
  let nonVirtualizedLists = 0;
  let sampleLargeListSelector = null;
  let deadHydrationControls = 0;
  let sampleDeadControlSelector = null;
  let modalWallDetected = false;
  let modalWallSelector = null;

  const snapshotLines = [];
  let serializedAxChars = 0;

  const NATIVE_INTERACTIVE_TAGS = new Set(['button', 'a', 'input', 'select', 'textarea', 'summary', 'label', 'option']);
  const MEANINGFUL_ROLES = new Set([
    'button', 'link', 'textbox', 'searchbox', 'combobox', 'listbox', 'checkbox', 'switch',
    'radio', 'tab', 'menuitem', 'slider', 'spinbutton', 'heading', 'navigation', 'main',
    'banner', 'contentinfo', 'complementary', 'dialog', 'alert', 'status', 'img'
  ]);

  for (let i = 0; i < maxDomScan; i++) {
    const el = allElements[i];
    const tag = el.tagName.toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'template') continue;
    if (el.closest?.('#__synthux-overlay-root__')) continue;

    // Skip subtrees inside svg paths/defs for AX count accuracy
    if (el.namespaceURI === 'http://www.w3.org/2000/svg' && tag !== 'svg') continue;

    const ariaHidden = el.getAttribute('aria-hidden') === 'true' || Boolean(el.closest('[aria-hidden="true"]'));
    if (!isElementVisiblyRendered(el, styleCache)) continue;

    const st = styleCache.get(el) || window.getComputedStyle(el);

    // Detect decorative SVGs leaking into AXTree
    if (tag === 'svg' && !ariaHidden) {
      const hasSvgName = Boolean(el.getAttribute('aria-label') || el.querySelector('title')?.textContent?.trim());
      if (!hasSvgName) {
        unhiddenDecorativeSvgs++;
        if (!sampleUnhiddenSvgSelector) sampleUnhiddenSvgSelector = buildUniqueSelector(el);
      }
    }

    // Detect large unvirtualized lists/tables
    if ((tag === 'ul' || tag === 'ol' || tag === 'tbody') && el.children.length > 75) {
      nonVirtualizedLists++;
      if (!sampleLargeListSelector) sampleLargeListSelector = buildUniqueSelector(el);
    }

    // Detect full-screen non-dialog modal/backdrop walls
    if (!modalWallDetected && (st.position === 'fixed' || st.position === 'sticky') && st.pointerEvents !== 'none' && tag !== 'dialog' && tag !== 'nav' && tag !== 'header') {
      const zIdx = parseInt(st.zIndex, 10) || 0;
      if (zIdx >= 40) {
        const r = el.getBoundingClientRect();
        if (r.width >= vw * 0.7 && r.height >= vh * 0.6 && el.getAttribute('role') !== 'dialog') {
          modalWallDetected = true;
          modalWallSelector = buildUniqueSelector(el);
        }
      }
    }

    // Detect cursor:pointer on non-semantic containers (<div> / <span> traps & hydration gaps)
    if ((tag === 'div' || tag === 'span' || tag === 'li') && st.cursor === 'pointer') {
      const insideNative = Boolean(el.closest('button, a[href], label, summary, [role="button"], [role="link"], [role="tab"], [role="menuitem"]'));
      if (!insideNative) {
        candidateSet.add(el);
        const sel = buildUniqueSelector(el);
        const hasInlineClick = el.hasAttribute('onclick') || typeof el.onclick === 'function';
        const hasFrameworkClick = frameworkSelectorSet.has(sel);
        if (!hasInlineClick && !hasFrameworkClick && !el.hasAttribute('role') && !el.hasAttribute('tabindex')) {
          deadHydrationControls++;
          if (!sampleDeadControlSelector) sampleDeadControlSelector = sel;
        }
      }
    }

    if (ariaHidden) continue;

    // Count AXTree node exposure
    const role = computeSemanticRole(el);
    totalAxNodes++;
    if (MEANINGFUL_ROLES.has(role)) {
      meaningfulAxNodes++;
      const { name } = computeAccNameWithSource(el);
      const line = `- ${role}${name ? ` "${name.slice(0, 60)}"` : ''}`;
      serializedAxChars += line.length + 4;
      if (snapshotLines.length < 42) {
        snapshotLines.push(line);
      }
    } else {
      // Check if leaf text node exists directly on this element
      let directTextLen = 0;
      for (const ch of el.childNodes) {
        if (ch.nodeType === 3) directTextLen += ch.nodeValue.trim().length;
      }
      if (directTextLen > 0) {
        meaningfulAxNodes++;
        serializedAxChars += Math.min(140, directTextLen + 14);
      } else {
        genericWrapperAxNodes++;
        serializedAxChars += 16;
      }
    }
  }

  // Scale AX estimates proportionally if DOM exceeded 6000-node scan cap
  if (allElements.length > maxDomScan && maxDomScan > 0) {
    const scale = allElements.length / maxDomScan;
    totalAxNodes = Math.round(totalAxNodes * scale);
    meaningfulAxNodes = Math.round(meaningfulAxNodes * scale);
    genericWrapperAxNodes = Math.round(genericWrapperAxNodes * scale);
    serializedAxChars = Math.round(serializedAxChars * scale);
  }

  // 2. Evaluate Interactive Nodes (up to 220 visible controls)
  const interactiveNodes = [];
  let totalVisibleInteractive = 0;

  for (const el of candidateSet) {
    if (!isElementVisiblyRendered(el, styleCache)) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) continue;

    totalVisibleInteractive++;
    if (interactiveNodes.length >= 220) continue;

    const tag = el.tagName.toLowerCase();
    const explicitRole = (el.getAttribute('role') || '').trim().toLowerCase();
    const computedRole = computeSemanticRole(el);
    const { name: accessibleName, source: nameSource } = computeAccNameWithSource(el);
    const selector = buildUniqueSelector(el);
    const isNativeInteractive = NATIVE_INTERACTIVE_TAGS.has(tag) && (tag !== 'a' || el.hasAttribute('href'));
    const tabIdxAttr = el.getAttribute('tabindex');
    const hasKeyboardAccess = isNativeInteractive || (tabIdxAttr !== null && parseInt(tabIdxAttr, 10) >= 0);
    const isPseudoElement = !isNativeInteractive;
    const ariaHiddenInteractive = el.getAttribute('aria-hidden') === 'true' || Boolean(el.closest('[aria-hidden="true"]'));
    const roleSuppressed = explicitRole === 'none' || explicitRole === 'presentation';

    const inViewport = rect.bottom > 0 && rect.right > 0 && rect.top < vh && rect.left < vw;
    const hitTest = runSpatialHitTest(el, rect, vw, vh);
    const undersizedTarget = rect.width < 24 || rect.height < 24;

    interactiveNodes.push({
      selector,
      tag,
      href: tag === 'a' ? el.getAttribute('href') : null,
      explicitRole: explicitRole || null,
      computedRole,
      accessibleName,
      nameSource,
      isPseudoElement,
      hasKeyboardAccess,
      ariaHiddenInteractive,
      roleSuppressed,
      rect: {
        x: Math.round(rect.left),
        y: Math.round(rect.top),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        inViewport
      },
      hitTest,
      undersizedTarget,
      crowdedTarget: false
    });
  }

  // Check neighbor crowding (<4px gap) among viewport interactive elements
  const vpNodes = interactiveNodes.filter(n => n.rect.inViewport);
  for (let i = 0; i < vpNodes.length; i++) {
    const a = vpNodes[i].rect;
    for (let j = i + 1; j < vpNodes.length; j++) {
      const b = vpNodes[j].rect;
      const dx = Math.max(0, Math.max(a.x - (b.x + b.width), b.x - (a.x + a.width)));
      const dy = Math.max(0, Math.max(a.y - (b.y + b.height), b.y - (a.y + a.height)));
      if (dx > 0 && dx < 4 && dy === 0) {
        vpNodes[i].crowdedTarget = true;
        vpNodes[j].crowdedTarget = true;
      } else if (dy > 0 && dy < 4 && dx === 0) {
        vpNodes[i].crowdedTarget = true;
        vpNodes[j].crowdedTarget = true;
      }
    }
  }

  // 3. Async / Hydration & CLS stats
  let clsScore = Number(mw.clsScore) || 0;
  try {
    const lsEntries = performance.getEntriesByType('layout-shift') || [];
    let localCls = 0;
    for (const entry of lsEntries) {
      if (!entry.hadRecentInput) localCls += Number(entry.value) || 0;
    }
    if (localCls > clsScore) clsScore = Number(localCls.toFixed(4));
  } catch {}

  const loaderCandidates = Array.from(
    document.querySelectorAll('[class*="skeleton" i], [class*="spinner" i], [class*="loader" i]')
  ).filter(el => isElementVisiblyRendered(el, styleCache));
  let unmarkedLoadingIndicators = 0;
  let sampleUnmarkedLoaderSelector = null;
  loaderCandidates.forEach(el => {
    const marked = (
      el.getAttribute('aria-busy') === 'true' ||
      Boolean(el.closest('[aria-busy="true"]')) ||
      el.getAttribute('role') === 'progressbar' ||
      el.getAttribute('role') === 'status' ||
      el.tagName.toLowerCase() === 'progress'
    );
    if (!marked) {
      unmarkedLoadingIndicators++;
      if (!sampleUnmarkedLoaderSelector) sampleUnmarkedLoaderSelector = buildUniqueSelector(el);
    }
  });

  // 4. Forms & Deterministic State Observability
  const formInputs = Array.from(
    document.querySelectorAll('input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]), select, textarea')
  ).filter(el => isElementVisiblyRendered(el, styleCache));

  let programmaticallyLabeledFields = 0;
  let placeholderOnlyFields = 0;
  let autocompleteCoveredFields = 0;
  let sampleUnlabeledFieldSelector = null;

  formInputs.forEach(field => {
    const { name, source } = computeAccNameWithSource(field);
    if (name && (source === 'label' || source === 'aria-label' || source === 'aria-labelledby')) {
      programmaticallyLabeledFields++;
    } else {
      if (source === 'placeholder-only') placeholderOnlyFields++;
      if (!sampleUnlabeledFieldSelector) sampleUnlabeledFieldSelector = buildUniqueSelector(field);
    }
    if (field.getAttribute('autocomplete') || field.getAttribute('name')) {
      autocompleteCoveredFields++;
    }
  });

  const syntheticInputs = Array.from(
    document.querySelectorAll('[contenteditable="true"]:not([role="textbox"]), div[class*="select" i]:not([role="combobox"]):not([role="listbox"])')
  ).filter(el => isElementVisiblyRendered(el, styleCache) && !el.querySelector('select, input'));

  const statefulCandidates = Array.from(
    document.querySelectorAll(
      '[role="tab"], [role="switch"], [role="combobox"], [aria-haspopup], button[class*="dropdown" i], button[class*="accordion" i], button[class*="toggle" i], [data-state]'
    )
  ).filter(el => isElementVisiblyRendered(el, styleCache));

  let statefulWidgetsWithAria = 0;
  let sampleStatefulMissingSelector = null;
  statefulCandidates.forEach(el => {
    const hasState = (
      el.hasAttribute('aria-expanded') ||
      el.hasAttribute('aria-selected') ||
      el.hasAttribute('aria-checked') ||
      el.hasAttribute('aria-pressed') ||
      el.tagName.toLowerCase() === 'details' ||
      el.tagName.toLowerCase() === 'dialog'
    );
    if (hasState) {
      statefulWidgetsWithAria++;
    } else if (!sampleStatefulMissingSelector) {
      sampleStatefulMissingSelector = buildUniqueSelector(el);
    }
  });

  const liveRegionCount = document.querySelectorAll('[role="alert"], [role="status"], [aria-live]:not([aria-live="off"]), output').length;
  const forms = Array.from(document.querySelectorAll('form'));
  const formsWithErrorContainer = forms.filter(f =>
    Boolean(f.querySelector('[role="alert"], [role="status"], [aria-live], [id*="error" i], .error, .form-error'))
  ).length;

  // 5. Agentic Protocols, JSON-LD & Friction Checks
  const jsonLdTypes = [];
  let hasActionSchema = false;
  document.querySelectorAll('script[type="application/ld+json"]').forEach(scr => {
    try {
      const parsed = JSON.parse(scr.textContent || '{}');
      const items = Array.isArray(parsed) ? parsed : (Array.isArray(parsed['@graph']) ? parsed['@graph'] : [parsed]);
      items.forEach(item => {
        if (!item || typeof item !== 'object') return;
        const tVal = item['@type'];
        const types = Array.isArray(tVal) ? tVal : (tVal ? [tVal] : []);
        types.forEach(tp => {
          if (typeof tp === 'string' && !jsonLdTypes.includes(tp)) jsonLdTypes.push(tp);
          if (typeof tp === 'string' && tp.endsWith('Action')) hasActionSchema = true;
        });
        if (item.potentialAction) hasActionSchema = true;
      });
    } catch {}
  });

  const iframes = Array.from(document.querySelectorAll('iframe')).filter(el => isElementVisiblyRendered(el, styleCache));
  let crossOriginIframeCount = 0;
  let unlabeledIframeCount = 0;
  iframes.forEach(ifr => {
    if (!ifr.getAttribute('title')?.trim() && !ifr.getAttribute('aria-label')?.trim()) {
      unlabeledIframeCount++;
    }
    try {
      if (ifr.src) {
        const u = new URL(ifr.src, window.location.href);
        if (u.origin !== window.location.origin) crossOriginIframeCount++;
      }
    } catch {}
  });

  // Read-only detection of anti-bot challenges (for developer diagnostics only)
  let antiBotProvider = null;
  if (document.querySelector('.cf-turnstile, iframe[src*="challenges.cloudflare.com"]')) {
    antiBotProvider = 'Cloudflare Turnstile';
  } else if (document.querySelector('.g-recaptcha, iframe[src*="google.com/recaptcha"]')) {
    antiBotProvider = 'Google reCAPTCHA';
  } else if (document.querySelector('.h-captcha, iframe[src*="hcaptcha.com"]')) {
    antiBotProvider = 'hCaptcha';
  }

  return {
    instrumentationMode: mw.probed ? 'mv3-main+isolated' : 'mv3-isolated',
    interactiveNodes,
    totalInteractiveCount: totalVisibleInteractive,
    treeStats: {
      totalDomNodes: allElements.length,
      rawHtmlChars: document.documentElement?.outerHTML?.length || 0,
      totalAxNodes: Math.max(1, totalAxNodes),
      meaningfulAxNodes: Math.max(1, meaningfulAxNodes),
      genericWrapperAxNodes,
      unhiddenDecorativeSvgs,
      sampleUnhiddenSvgSelector,
      nonVirtualizedLists,
      sampleLargeListSelector,
      serializedAxChars: Math.max(80, serializedAxChars),
      axSnapshotPreview: snapshotLines.join('\n')
    },
    asyncStats: {
      clsScore,
      unmarkedLoadingIndicators,
      sampleUnmarkedLoaderSelector,
      totalLoadingIndicators: loaderCandidates.length,
      deadHydrationControls,
      sampleDeadControlSelector,
      pendingResourceCount: Number(mw.pendingResourceCount) || 0,
      hydrationDetected: Boolean(mw.framework)
    },
    formStateStats: {
      totalFormFields: formInputs.length,
      programmaticallyLabeledFields,
      placeholderOnlyFields,
      autocompleteCoveredFields,
      sampleUnlabeledFieldSelector,
      syntheticInputTraps: syntheticInputs.length,
      sampleSyntheticSelector: syntheticInputs[0] ? buildUniqueSelector(syntheticInputs[0]) : null,
      statefulWidgetsTotal: statefulCandidates.length,
      statefulWidgetsWithAria,
      sampleStatefulMissingSelector,
      liveRegionCount,
      formsCount: forms.length,
      formsWithErrorContainer
    },
    protocolStats: {
      jsonLdTypes,
      hasActionSchema,
      declarativeAgentTools: document.querySelectorAll('[data-mcp-tool], [data-webmcp-tool], [toolname]').length,
      hasLlmsTxtLink: Boolean(document.querySelector('link[rel="llms-txt"], meta[name="llms-txt"]')),
      hasSkipLink: Boolean(document.querySelector('a[href^="#main"], a[href^="#content"], a.skip-link, a.skip-nav')),
      hasMainLandmark: Boolean(document.querySelector('main, [role="main"]')),
      modalWallDetected,
      modalWallSelector,
      crossOriginIframeCount,
      unlabeledIframeCount,
      antiBotChallengeDetected: Boolean(antiBotProvider),
      antiBotProvider
    },
    mainWorld: mw
  };
}
