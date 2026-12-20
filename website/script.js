/* synthux Landing Page — Interactions */

document.addEventListener('DOMContentLoaded', () => {
  // Apply saved language
  applyLanguage(getLanguage());

  // Apply saved theme
  applyTheme(getSavedTheme());

  // AX Hygiene: Ensure all purely decorative inline SVGs are pruned from the Accessibility Tree
  document.querySelectorAll('svg').forEach(svg => {
    const isSemanticImg = svg.getAttribute('role') === 'img' || svg.hasAttribute('aria-label') || Boolean(svg.querySelector('title'));
    const isProviderLogo = Boolean(svg.closest('a.provider-logo'));
    if (!isSemanticImg && !isProviderLogo && !svg.hasAttribute('aria-hidden')) {
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
    }
  });

  // Register W3C WebMCP (navigator.modelContext) client-side tools so autonomous browser agents
  // can discover capabilities and execute deterministic actions without fragile UI scraping
  registerSynthuxWebMcpTools();

  // Scroll fade-in observer
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));

  // Smooth scroll for anchor links
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href || href === '#') {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        closeMobileMenu();
        return;
      }
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        closeMobileMenu();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // Close mobile drawer when clicking any link inside it
  document.querySelectorAll('.nav-mobile-drawer a').forEach(link => {
    link.addEventListener('click', () => {
      closeMobileMenu();
    });
  });

  // Desktop hover intent with 180ms grace timer for Solutions dropdown
  const solItem = document.getElementById('nav-solutions-item');
  let solCloseTimer = null;

  const openSolDropdown = () => {
    if (!solItem) return;
    if (solCloseTimer) {
      clearTimeout(solCloseTimer);
      solCloseTimer = null;
    }
    solItem.classList.add('dropdown-open');
    const trigger = solItem.querySelector('.nav-link');
    if (trigger) trigger.setAttribute('aria-expanded', 'true');
    document.querySelectorAll('.lang-picker.open').forEach(el => el.classList.remove('open'));
  };

  const scheduleCloseSolDropdown = (delay = 180) => {
    if (!solItem) return;
    if (solCloseTimer) clearTimeout(solCloseTimer);
    solCloseTimer = setTimeout(() => {
      solItem.classList.remove('dropdown-open');
      const trigger = solItem.querySelector('.nav-link');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
    }, delay);
  };

  if (solItem) {
    solItem.addEventListener('mouseenter', () => {
      if (window.innerWidth > 900) openSolDropdown();
    });
    solItem.addEventListener('mouseleave', () => {
      if (window.innerWidth > 900) scheduleCloseSolDropdown(180);
    });
  }

  // Close desktop Solutions dropdown on outside click
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#nav-solutions-item')) {
      if (solCloseTimer) clearTimeout(solCloseTimer);
      document.querySelectorAll('.nav-item.dropdown-open').forEach(el => {
        el.classList.remove('dropdown-open');
        const trigger = el.querySelector('.nav-link');
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
      });
    }
  });

  // Close dropdowns and mobile drawer on Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.nav-item.dropdown-open').forEach(el => {
        el.classList.remove('dropdown-open');
        const trigger = el.querySelector('.nav-link');
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
      });
      document.querySelectorAll('.lang-picker.open').forEach(el => el.classList.remove('open'));
      closeMobileMenu();
    }
  });

  // Close mobile drawer automatically if viewport resizes above mobile breakpoint
  window.addEventListener('resize', () => {
    if (window.innerWidth > 900) {
      closeMobileMenu();
    }
  }, { passive: true });

  // Nav background on scroll
  const nav = document.querySelector('.nav');
  if (nav) {
    window.addEventListener('scroll', () => {
      nav.style.background = window.scrollY > 40
        ? 'var(--sx-nav-bg-scroll)'
        : 'var(--sx-nav-bg)';
    }, { passive: true });
  }

  // Privacy-first Lite YouTube Facade: loads youtube-nocookie iframe only on user click
  document.querySelectorAll('.video-facade[data-video-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const videoId = btn.dataset.videoId;
      if (!videoId) return;
      const isHttpOrigin = window.location.protocol === 'http:' || window.location.protocol === 'https:';
      if (!isHttpOrigin) {
        window.open(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`, '_blank', 'noopener,noreferrer');
        return;
      }
      const wrapper = btn.closest('.video-wrapper');
      if (!wrapper) return;
      const iframe = document.createElement('iframe');
      const params = new URLSearchParams({
        autoplay: '1',
        rel: '0',
        origin: window.location.origin
      });
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
      iframe.title = btn.dataset.videoTitle || 'synthux product demo video';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      iframe.allowFullscreen = true;
      wrapper.innerHTML = '';
      wrapper.appendChild(iframe);
      iframe.focus();
    });
  });

  // Fetch latest version from GitHub manifest.json and sync both hero badge and nav pill
  const versionBadge = document.getElementById('version-badge');
  const navVerPills = document.querySelectorAll('.nav-ver-pill');
  if (versionBadge || navVerPills.length > 0) {
    fetch('https://raw.githubusercontent.com/synthuxapp/synthux/main/extension/manifest.json')
      .then(r => r.json())
      .then(manifest => {
        if (versionBadge) {
          versionBadge.innerHTML = `v${manifest.version} · <a href="https://github.com/synthuxapp/synthux" target="_blank">Open Source</a>`;
        }
        const shortVer = manifest.version.split('.').slice(0, 2).join('.');
        navVerPills.forEach(pill => {
          pill.textContent = `v${shortVer}`;
        });
      })
      .catch(() => {});
  }

  // Accessible MCP Quick-Start Tabs (selection follows focus + hidden="until-found" beforematch sync)
  document.querySelectorAll('[data-mcp-tabs]').forEach(widget => {
    const tabs = Array.from(widget.querySelectorAll('[role="tab"]'));
    const panels = Array.from(widget.querySelectorAll('[role="tabpanel"]'));
    if (!tabs.length || tabs.length !== panels.length) return;

    const selectTab = (nextTab, moveFocus = false) => {
      tabs.forEach((tab, idx) => {
        const isSelected = tab === nextTab;
        tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
        tab.tabIndex = isSelected ? 0 : -1;
        tab.toggleAttribute('focusgroupstart', isSelected);
        const panel = panels[idx];
        if (isSelected) {
          panel.removeAttribute('hidden');
        } else {
          panel.setAttribute('hidden', 'until-found');
        }
      });
      if (moveFocus) {
        nextTab.focus();
      }
      nextTab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => selectTab(tab, false));
      tab.addEventListener('keydown', (e) => {
        let targetIdx = null;
        if (e.key === 'ArrowRight') targetIdx = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') targetIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') targetIdx = 0;
        else if (e.key === 'End') targetIdx = tabs.length - 1;
        if (targetIdx !== null) {
          e.preventDefault();
          selectTab(tabs[targetIdx], true);
        }
      });
      panels[idx].addEventListener('beforematch', () => selectTab(tab, false));
    });
  });

  // Declarative Copy-to-Clipboard (Invoker Commands `command="--copy"` + click fallback + live region status)
  const copyTimers = new WeakMap();
  let lastCopyAnnouncement = '';

  function legacyClipboardCopy(text) {
    const prevFocus = document.activeElement;
    const field = Object.assign(document.createElement('textarea'), { value: text });
    field.setAttribute('readonly', '');
    field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0;pointer-events:none';
    document.body.append(field);
    field.select();
    try {
      return document.execCommand('copy');
    } finally {
      field.remove();
      if (prevFocus && typeof prevFocus.focus === 'function') {
        prevFocus.focus({ preventScroll: true });
      }
    }
  }

  function getLocalizedCopyText(key, fallback) {
    const lang = typeof getLanguage === 'function' ? getLanguage() : 'en';
    const dict = (typeof translations !== 'undefined' && (translations[lang] || translations.en)) || {};
    return dict[key] || fallback;
  }

  function reportCopyResult(button, ok) {
    const tip = button.nextElementSibling;
    clearTimeout(copyTimers.get(button));
    button.removeAttribute('data-copied');
    button.removeAttribute('data-failed');

    const labelEl = button.querySelector('.mcp-copy-label');
    let msg = ok
      ? getLocalizedCopyText('mcpCopiedStatus', 'Copied')
      : getLocalizedCopyText('mcpCopyFailedStatus', 'Copy failed');

    if (msg === lastCopyAnnouncement) msg += '\u00A0';
    lastCopyAnnouncement = msg;

    if (tip && tip.getAttribute('role') === 'status') {
      tip.textContent = '';
    }
    void button.offsetWidth;
    button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
    if (labelEl) {
      labelEl.textContent = ok
        ? getLocalizedCopyText('mcpCopiedStatus', 'Copied')
        : getLocalizedCopyText('mcpCopyFailedStatus', 'Copy failed');
    }
    if (tip && tip.getAttribute('role') === 'status') {
      requestAnimationFrame(() => {
        tip.textContent = msg;
      });
    }

    copyTimers.set(
      button,
      setTimeout(() => {
        button.removeAttribute('data-copied');
        button.removeAttribute('data-failed');
        if (labelEl) {
          labelEl.textContent = getLocalizedCopyText('mcpCopyBtn', 'Copy');
        }
        if (tip && tip.getAttribute('role') === 'status') {
          tip.textContent = '';
        }
      }, 2000)
    );
  }

  async function executeCopy(button, target) {
    if (!button || !target) return;
    let text = '';
    if (target.dataset.copyJson === 'synthux-mcp') {
      text = JSON.stringify(
        {
          mcpServers: {
            synthux: {
              command: 'npx',
              args: ['-y', 'synthux-mcp']
            }
          }
        },
        null,
        2
      );
    } else if (target.matches('input, textarea')) {
      text = target.value.trim();
    } else {
      text = (target.innerText || target.textContent || '').trim();
    }
    if (!text) return;

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
      } else if (!legacyClipboardCopy(text)) {
        throw new Error('Copy failed');
      }
      reportCopyResult(button, true);
    } catch {
      const ok = legacyClipboardCopy(text);
      reportCopyResult(button, ok);
    }
  }

  if ('CommandEvent' in window) {
    document.addEventListener(
      'command',
      (event) => {
        if (event.command === '--copy') {
          executeCopy(event.source, event.target);
        }
      },
      true
    );
  } else {
    document.addEventListener('click', (event) => {
      if (event.defaultPrevented) return;
      const button = event.target.closest('button[command="--copy"]');
      if (!button) return;
      const target = document.getElementById(button.getAttribute('commandfor'));
      if (target) executeCopy(button, target);
    });
  }
});

/* ─── Navigation Dropdown & Mobile Drawer ─── */
function toggleSolutionsDropdown(e) {
  if (e) e.stopPropagation();
  const item = document.getElementById('nav-solutions-item');
  if (!item) return;
  const isOpen = item.classList.toggle('dropdown-open');
  const trigger = item.querySelector('.nav-link');
  if (trigger) trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  document.querySelectorAll('.lang-picker.open').forEach(el => el.classList.remove('open'));
}

function toggleMobileMenu() {
  const nav = document.querySelector('.nav');
  if (!nav) return;
  const isOpen = nav.classList.toggle('mobile-open');
  const btn = document.getElementById('nav-mobile-toggle');
  if (btn) btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  document.body.style.overflow = isOpen ? 'hidden' : '';
}

function closeMobileMenu() {
  const nav = document.querySelector('.nav');
  if (!nav || !nav.classList.contains('mobile-open')) return;
  nav.classList.remove('mobile-open');
  const btn = document.getElementById('nav-mobile-toggle');
  if (btn) btn.setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
}

/* ─── Theme System ─── */
const THEME_KEY = 'synthux_theme';
const THEMES = ['system', 'light', 'dark'];
const THEME_ICONS = {
  system: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg><span>Auto</span>',
  light: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg><span>Light</span>',
  dark: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg><span>Dark</span>'
};

function getSavedTheme() {
  return localStorage.getItem(THEME_KEY) || 'system';
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem(THEME_KEY, theme);

  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.innerHTML = THEME_ICONS[theme] || THEME_ICONS.system;
    btn.title = `Theme: ${theme}`;
  }

  // Swap logo src based on resolved theme
  const isLight = theme === 'light' || 
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: light)').matches);
  document.querySelectorAll('.logo-img').forEach(img => {
    const currentSrc = img.getAttribute('src') || '';
    const prefix = currentSrc.includes('../assets/') ? '../assets/' : (currentSrc.startsWith('/assets/') ? '/assets/' : 'assets/');
    img.src = prefix + (isLight ? 'logo-dark.svg' : 'logo.svg');
  });
}

function cycleTheme() {
  const current = getSavedTheme();
  const idx = THEMES.indexOf(current);
  const next = THEMES[(idx + 1) % THEMES.length];
  applyTheme(next);
}

/* ─── W3C WebMCP (navigator.modelContext) Native Agent Tooling (v2.3) ─── */
function registerSynthuxWebMcpTools() {
  const tools = [
    {
      name: 'get_synthux_install_config',
      description: 'Return ready-to-use installation commands and MCP JSON configuration for synthux Chrome Extension and synthux-mcp (v2.3.0, 17 tools).',
      inputSchema: {
        type: 'object',
        properties: {
          client: {
            type: 'string',
            enum: ['npx', 'claude-code', 'mcp-json', 'http', 'chrome-web-store'],
            description: 'Target client format'
          }
        }
      },
      execute: async ({ client = 'mcp-json' } = {}) => {
        const configs = {
          npx: 'npx -y synthux-mcp',
          'claude-code': 'claude mcp add synthux -- npx -y synthux-mcp',
          'mcp-json': {
            mcpServers: {
              synthux: { command: 'npx', args: ['-y', 'synthux-mcp'] }
            }
          },
          http: {
            mcpServers: {
              synthux: { url: 'http://127.0.0.1:17483/mcp' }
            }
          },
          'chrome-web-store': 'https://chromewebstore.google.com/detail/synthux/cgldigellmojaejmnhjhpbfccncbmnhm'
        };
        return { version: '2.3.0', toolCount: 17, client, config: configs[client] || configs['mcp-json'] };
      }
    },
    {
      name: 'list_ax_engineering_metrics',
      description: 'List the 6 concrete Agent Experience (AX) engineering metrics measured by the synthux AX Test Engine for autonomous browser agents.',
      inputSchema: { type: 'object', properties: {} },
      execute: async () => ({
        engine: 'synthux AX Test Engine v2.3.0',
        metrics: [
          { code: 'AX-1', name: 'Semantic Grounding & Locator Uniqueness', defaultWeight: 0.22 },
          { code: 'AX-2', name: 'AXTree Signal-to-Noise Ratio (SNR) & Token Cost', defaultWeight: 0.18 },
          { code: 'AX-3', name: 'Spatial Hit-Test Integrity & Ghost Layer Occlusion', defaultWeight: 0.20 },
          { code: 'AX-4', name: 'Hydration Readiness & Async State Traps', defaultWeight: 0.16 },
          { code: 'AX-5', name: 'Deterministic Action Feedback & State Observability', defaultWeight: 0.14 },
          { code: 'AX-6', name: 'Agentic Protocol Readiness (WebMCP, llms.txt, JSON-LD) & Friction', defaultWeight: 0.10 }
        ]
      })
    },
    {
      name: 'recommend_rule_pack',
      description: 'Recommend the best synthux Sectoral UX Rule Pack and AX calibration profile for a given application domain.',
      inputSchema: {
        type: 'object',
        properties: {
          domain: { type: 'string', description: 'Application domain (e.g. saas, ecommerce, fintech, defense, general)' }
        }
      },
      execute: async ({ domain = 'general' } = {}) => {
        const d = String(domain).toLowerCase();
        if (d.includes('ax') || d.includes('agent') || d.includes('webmcp') || d.includes('operator') || d.includes('browser-use')) {
          return { rulePackId: 'nielsen-10', axArchetype: 'general', solutionUrl: 'https://synthux.app/solutions/agent-experience-ax-audit' };
        }
        if (d.includes('saas') || d.includes('dashboard')) {
          return { rulePackId: 'saas', axArchetype: 'saas', solutionUrl: 'https://synthux.app/solutions/saas-dashboard-ux' };
        }
        if (d.includes('ecom') || d.includes('shop') || d.includes('cart')) {
          return { rulePackId: 'ecommerce', axArchetype: 'ecommerce', solutionUrl: 'https://synthux.app/solutions/ecommerce-ux-audit' };
        }
        if (d.includes('fin') || d.includes('bank') || d.includes('pay')) {
          return { rulePackId: 'fintech', axArchetype: 'fintech', solutionUrl: 'https://synthux.app/solutions/fintech-banking-ux' };
        }
        return { rulePackId: 'nielsen-10', axArchetype: 'general', solutionUrl: 'https://synthux.app/solutions/mcp-agentic-ux-audit' };
      }
    },
    {
      name: 'set_page_preferences',
      description: 'Deterministically switch the synthux.app documentation language (en, tr, de, zh, fr, it) or color theme (system, light, dark).',
      inputSchema: {
        type: 'object',
        properties: {
          language: { type: 'string', enum: ['en', 'tr', 'de', 'zh', 'fr', 'it'] },
          theme: { type: 'string', enum: ['system', 'light', 'dark'] }
        }
      },
      execute: async ({ language, theme } = {}) => {
        if (language && typeof applyLanguage === 'function') applyLanguage(language);
        if (theme && THEMES.includes(theme)) applyTheme(theme);
        return {
          language: document.documentElement.lang,
          theme: getSavedTheme()
        };
      }
    }
  ];

  window.__SYNTHUX_WEBMCP_TOOLS__ = tools.map(t => ({
    name: t.name,
    description: t.description,
    inputSchema: t.inputSchema
  }));

  try {
    if (navigator.modelContext && typeof navigator.modelContext.registerTool === 'function') {
      tools.forEach(tool => {
        try { navigator.modelContext.registerTool(tool); } catch {}
      });
    } else if (typeof navigator !== 'undefined' && !navigator.modelContext) {
      const registry = new Map(tools.map(t => [t.name, t]));
      Object.defineProperty(navigator, 'modelContext', {
        configurable: true,
        enumerable: true,
        value: {
          tools: window.__SYNTHUX_WEBMCP_TOOLS__,
          getTools: () => window.__SYNTHUX_WEBMCP_TOOLS__,
          registerTool: (tool) => {
            if (tool && tool.name) {
              registry.set(tool.name, tool);
              if (!window.__SYNTHUX_WEBMCP_TOOLS__.some(x => x.name === tool.name)) {
                window.__SYNTHUX_WEBMCP_TOOLS__.push({
                  name: tool.name,
                  description: tool.description || '',
                  inputSchema: tool.inputSchema || {}
                });
              }
            }
          },
          callTool: async (name, args = {}) => {
            const found = registry.get(name);
            if (!found || typeof found.execute !== 'function') {
              throw new Error(`WebMCP tool not found: ${name}`);
            }
            return await found.execute(args);
          }
        }
      });
    }
  } catch {}
}
