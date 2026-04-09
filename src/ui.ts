export function renderHTML(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0,viewport-fit=cover"/>
  <title>C-Suite AI</title>
  <style>
    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
    :root{
      --bg:#0f0f11;--surface:#16161a;--border:#1e1e24;--input-border:#2a2a30;
      --text:#e0e0e6;--dim:#888;--muted:#555;
      --ceo:#a78bfa;--ceo-bg:rgba(167,139,250,.12);
      --cto:#60a5fa;--cto-bg:rgba(96,165,250,.12);
      --cmo:#34d399;--cmo-bg:rgba(52,211,153,.12);
      --running-fg:#7a9cf8;--running-bg:rgba(79,110,247,.12);
      --validating-fg:#fac305;--validating-bg:rgba(250,176,5,.1);
      --done-fg:#4ade80;--done-bg:rgba(34,197,94,.1);
      --blocked-fg:#f87171;--blocked-bg:rgba(239,68,68,.1);
      --safe-top:env(safe-area-inset-top,0px);
      --safe-bottom:env(safe-area-inset-bottom,0px);
    }
    html,body{height:100%;background:var(--bg);color:var(--text);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;-webkit-text-size-adjust:100%}
    .app{display:flex;flex-direction:column;height:100dvh;padding-top:var(--safe-top)}

    /* Header */
    .header{flex-shrink:0;display:flex;align-items:center;gap:.5rem;padding:.875rem 1rem;border-bottom:1px solid var(--border)}
    .header-title{font-size:1.0625rem;font-weight:700;letter-spacing:-.02em}
    .header-agent-pill{margin-left:.5rem;padding:.2rem .6rem;border-radius:20px;font-size:.6875rem;font-weight:600;letter-spacing:.04em;text-transform:uppercase;transition:background .2s,color .2s}
    .header-agent-pill.ceo{background:var(--ceo-bg);color:var(--ceo)}
    .header-agent-pill.cto{background:var(--cto-bg);color:var(--cto)}
    .header-agent-pill.cmo{background:var(--cmo-bg);color:var(--cmo)}
    .header-strip{margin-left:auto;display:flex;gap:4px;align-items:center}
    .strip-dot{width:7px;height:7px;border-radius:50%;background:var(--input-border);transition:background .2s;flex-shrink:0}
    .strip-dot.running{background:var(--running-fg);animation:pulse 1.2s ease-in-out infinite}
    .strip-dot.validating{background:var(--validating-fg);animation:pulse 1.2s ease-in-out infinite}
    .strip-dot.done{background:var(--done-fg)}
    .strip-dot.blocked{background:var(--blocked-fg)}

    /* Mobile view toggle — Setup / Results */
    .view-toggle{flex-shrink:0;display:flex;border-bottom:1px solid var(--border)}
    .vtbtn{flex:1;padding:.75rem;font-size:.875rem;font-weight:500;color:var(--muted);background:none;border:none;border-bottom:2px solid transparent;cursor:pointer;transition:color .15s,border-color .15s;-webkit-tap-highlight-color:transparent}
    .vtbtn.active{color:var(--text);border-bottom-color:var(--accent, #4f6ef7)}

    /* Main */
    .main{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}

    /* Panels */
    .panel,.results-panel{flex:1;min-height:0;display:flex;flex-direction:column;overflow-y:auto;-webkit-overflow-scrolling:touch}
    .panel[hidden],.results-panel[hidden]{display:none}

    /* Setup panel */
    .input-section{padding:1.125rem 1rem;border-bottom:1px solid var(--border)}
    .field-label{display:block;font-size:.6875rem;font-weight:600;text-transform:uppercase;letter-spacing:.08em;color:var(--dim);margin-bottom:.4rem}
    textarea{width:100%;min-height:120px;background:var(--surface);border:1px solid var(--input-border);border-radius:8px;color:var(--text);padding:.75rem;font-size:1rem;line-height:1.5;resize:vertical;outline:none;font-family:inherit;transition:border-color .15s}
    textarea:focus{border-color:var(--accent,#4f6ef7)}
    .api-key-wrap{margin-top:.75rem}
    input[type="password"]{width:100%;background:var(--surface);border:1px solid var(--input-border);border-radius:6px;color:var(--text);padding:.75rem;font-size:1rem;outline:none;-webkit-appearance:none;transition:border-color .15s}
    input[type="password"]:focus{border-color:var(--accent,#4f6ef7)}
    .cto-extra{margin-top:.75rem;display:none}
    .cto-extra.visible{display:block}
    .cto-extra textarea{min-height:60px;font-size:.875rem;margin-top:.4rem}

    /* Run button */
    .run-btn{margin-top:.875rem;width:100%;min-height:48px;padding:0 1rem;border:none;border-radius:8px;font-size:1rem;font-weight:600;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:.5rem;transition:opacity .15s,filter .15s;-webkit-tap-highlight-color:transparent}
    .run-btn.ceo{background:#7c3aed}.run-btn.ceo:active{filter:brightness(.85)}
    .run-btn.cto{background:#2563eb}.run-btn.cto:active{filter:brightness(.85)}
    .run-btn.cmo{background:#059669}.run-btn.cmo:active{filter:brightness(.85)}
    .run-btn:disabled{opacity:.4;cursor:not-allowed}
    .spinner{width:16px;height:16px;border:2px solid rgba(255,255,255,.3);border-top-color:#fff;border-radius:50%;animation:spin .7s linear infinite;display:none}
    .run-btn.running .spinner{display:block}
    .error-banner{margin-top:.75rem;background:var(--blocked-bg);border:1px solid rgba(239,68,68,.3);border-radius:6px;padding:.625rem .875rem;font-size:.875rem;color:var(--blocked-fg);display:none}
    .error-banner.visible{display:block}
    .session-badge{margin-top:.375rem;font-size:.6875rem;font-family:monospace;color:#3a3a44;word-break:break-all;display:none}
    .session-badge.visible{display:block}

    /* Stage tracker */
    .stage-tracker{padding:1rem}
    .stage-tracker-title{font-size:.6875rem;font-weight:600;text-transform:uppercase;letter-spacing:.08em;color:var(--dim);margin-bottom:.5rem}
    .stage-list{display:flex;flex-direction:column;gap:3px}
    .stage-item{display:flex;align-items:center;gap:.625rem;padding:.45rem .625rem;border-radius:6px;font-size:.8125rem;color:var(--muted);transition:background .15s,color .15s}
    .stage-item.running{background:var(--running-bg);color:var(--running-fg)}
    .stage-item.validating{background:var(--validating-bg);color:var(--validating-fg)}
    .stage-item.done{background:var(--done-bg);color:var(--done-fg)}
    .stage-item.blocked{background:var(--blocked-bg);color:var(--blocked-fg)}
    .stage-dot{width:7px;height:7px;border-radius:50%;flex-shrink:0;background:currentColor}
    .stage-item.running .stage-dot,.stage-item.validating .stage-dot{animation:pulse 1.2s ease-in-out infinite}

    /* Results panel */
    .results-panel{overflow:hidden}
    .output-tabs{flex-shrink:0;display:flex;border-bottom:1px solid var(--border);overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none}
    .output-tabs::-webkit-scrollbar{display:none}
    .tab-btn{flex-shrink:0;padding:0 .875rem;min-height:44px;font-size:.8125rem;color:var(--muted);background:none;border:none;border-bottom:2px solid transparent;cursor:pointer;white-space:nowrap;transition:color .15s,border-color .15s;-webkit-tap-highlight-color:transparent}
    .tab-btn.active{color:var(--text);border-bottom-color:var(--accent,#4f6ef7)}
    .output-panes{flex:1;min-height:0;position:relative}
    .output-pane{position:absolute;inset:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:1rem;display:none}
    .output-pane.active{display:block}
    .output-pane pre{font-family:"JetBrains Mono","Fira Code",ui-monospace,monospace;font-size:.75rem;line-height:1.65;white-space:pre-wrap;word-break:break-word;color:#c9d1d9}
    .stream-view pre{color:#a0c4ff}
    .empty-msg{font-size:.875rem;color:#3a3a44;margin-top:3rem;text-align:center}

    /* Bottom agent nav */
    .agent-nav{
      flex-shrink:0;
      display:flex;
      border-top:1px solid var(--border);
      padding-bottom:var(--safe-bottom);
      background:var(--bg);
    }
    .agent-nav-btn{
      flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;
      padding:.625rem .25rem;gap:.25rem;
      font-size:.6875rem;font-weight:600;letter-spacing:.03em;
      background:none;border:none;cursor:pointer;
      color:var(--muted);transition:color .15s;-webkit-tap-highlight-color:transparent;
    }
    .agent-nav-btn .nav-icon{font-size:1.125rem;line-height:1}
    .agent-nav-btn.active.ceo{color:var(--ceo)}
    .agent-nav-btn.active.cto{color:var(--cto)}
    .agent-nav-btn.active.cmo{color:var(--cmo)}

    /* Animations */
    @keyframes pulse{0%,100%{opacity:1}50%{opacity:.25}}
    @keyframes spin{to{transform:rotate(360deg)}}

    /* Desktop (≥768px) */
    @media(min-width:768px){
      .header-strip{display:none}
      .view-toggle{display:none}
      .agent-nav{display:none}

      .main{flex-direction:row}
      .panel{width:320px;flex-shrink:0;border-right:1px solid var(--border);overflow-y:auto}
      .panel[hidden]{display:flex}
      .results-panel{flex:1;width:auto}
      .results-panel[hidden]{display:flex}

      /* Sidebar agent selector on desktop */
      .desktop-agent-nav{display:flex!important;flex-direction:column;gap:4px;padding:.75rem;border-bottom:1px solid var(--border)}
      .desktop-agent-btn{display:flex;align-items:center;gap:.625rem;padding:.5rem .75rem;border-radius:6px;font-size:.8125rem;font-weight:500;background:none;border:none;cursor:pointer;color:var(--muted);transition:background .15s,color .15s;-webkit-tap-highlight-color:transparent;width:100%}
      .desktop-agent-btn:hover{background:var(--surface)}
      .desktop-agent-btn.active.ceo{background:var(--ceo-bg);color:var(--ceo)}
      .desktop-agent-btn.active.cto{background:var(--cto-bg);color:var(--cto)}
      .desktop-agent-btn.active.cmo{background:var(--cmo-bg);color:var(--cmo)}
      .desktop-agent-btn .btn-dot{width:8px;height:8px;border-radius:50%;background:currentColor}
      textarea{font-size:.9375rem}
      input[type="password"]{font-size:.9375rem;padding:.5rem .75rem}
      .output-pane{padding:1.25rem 1.5rem}
      .output-pane pre{font-size:.8125rem}
    }
    .desktop-agent-nav{display:none} /* hidden on mobile */
  </style>
</head>
<body>
<div class="app">

  <!-- Header -->
  <header class="header">
    <div class="header-title">C-Suite AI</div>
    <div class="header-agent-pill ceo" id="agent-pill">CEO</div>
    <div class="header-strip" id="header-strip">
      <!-- dots injected by JS per agent -->
    </div>
  </header>

  <!-- Mobile view toggle -->
  <nav class="view-toggle">
    <button class="vtbtn active" id="toggle-setup" onclick="switchView('setup')">Setup</button>
    <button class="vtbtn" id="toggle-results" onclick="switchView('results')">Results</button>
  </nav>

  <!-- Main -->
  <div class="main">

    <!-- Setup panel -->
    <div class="panel" id="setup-panel">

      <!-- Desktop agent selector (inside setup panel on desktop) -->
      <div class="desktop-agent-nav" id="desktop-agent-nav">
        <button class="desktop-agent-btn active ceo" onclick="selectAgent('ceo')">
          <span class="btn-dot"></span>Chief Executive Officer
        </button>
        <button class="desktop-agent-btn cto" onclick="selectAgent('cto')">
          <span class="btn-dot"></span>Chief Technology Officer
        </button>
        <button class="desktop-agent-btn cmo" onclick="selectAgent('cmo')">
          <span class="btn-dot"></span>Chief Marketing Officer
        </button>
      </div>

      <div class="input-section">
        <label class="field-label" id="brief-label" for="brief">Company / Vision Brief</label>
        <textarea id="brief" placeholder="Describe your company, product, or vision. The more context you give, the more tailored the output." autocorrect="on" spellcheck="true"></textarea>

        <!-- CTO-only: optional context from CEO/CMO -->
        <div class="cto-extra" id="cto-extra">
          <label class="field-label">CTO Context from CEO / CMO (optional)</label>
          <textarea id="cto-context-input" placeholder="Paste a summary or session ID from a CEO or CMO session to give the CTO more context…"></textarea>
        </div>

        <!-- CEO-only: cross-agent context -->
        <div class="cto-extra" id="ceo-extra">
          <label class="field-label">CTO Session ID (optional)</label>
          <textarea id="ceo-cto-session" placeholder="Paste the CTO session ID to import architecture context into the CEO's strategic plan…" style="min-height:48px"></textarea>
          <label class="field-label" style="margin-top:.5rem">CMO Session ID (optional)</label>
          <textarea id="ceo-cmo-session" placeholder="Paste the CMO session ID to import marketing context…" style="min-height:48px"></textarea>
        </div>

        <div class="api-key-wrap">
          <label class="field-label" for="api-key">Anthropic API Key</label>
          <input type="password" id="api-key" placeholder="sk-ant-…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"/>
        </div>

        <button class="run-btn ceo" id="run-btn" onclick="startPipeline()">
          <div class="spinner"></div>
          <span class="btn-label">Run CEO Pipeline</span>
        </button>
        <div class="error-banner" id="error-banner" role="alert"></div>
        <div class="session-badge" id="session-badge"></div>
      </div>

      <div class="stage-tracker">
        <div class="stage-tracker-title">Pipeline Stages</div>
        <div class="stage-list" id="stage-list"><!-- populated by JS --></div>
      </div>
    </div>

    <!-- Results panel -->
    <div class="results-panel" id="results-panel" hidden>
      <div class="output-tabs" id="output-tabs" role="tablist"><!-- populated by JS --></div>
      <div class="output-panes" id="output-panes"><!-- populated by JS --></div>
    </div>

  </div>

  <!-- Mobile agent nav (bottom) -->
  <nav class="agent-nav">
    <button class="agent-nav-btn active ceo" id="nav-ceo" onclick="selectAgent('ceo')">
      <span class="nav-icon">🏢</span>CEO
    </button>
    <button class="agent-nav-btn cto" id="nav-cto" onclick="selectAgent('cto')">
      <span class="nav-icon">💻</span>CTO
    </button>
    <button class="agent-nav-btn cmo" id="nav-cmo" onclick="selectAgent('cmo')">
      <span class="nav-icon">📈</span>CMO
    </button>
  </nav>
</div>

<script>
// ── Agent config ──────────────────────────────────────────────────────────

const AGENTS = {
  ceo: {
    label: 'CEO', color: 'ceo', btnLabel: 'Run CEO Pipeline',
    briefPlaceholder: 'Describe your company, vision, current challenges, and goals. Include any context from your CTO and CMO if available.',
    briefLabel: 'Company / Vision Brief',
    stages: [
      ['ctx','context_running','Company Context'],
      ['ctxv','context_validating','Validator → Context'],
      ['anl','analysis_running','Strategic Analysis'],
      ['anlv','analysis_validating','Validator → Analysis'],
      ['okr','okrs_running','OKR Framework'],
      ['okrv','okrs_validating','Validator → OKRs'],
      ['kpi','kpis_running','KPI Dashboard'],
      ['kpiv','kpis_validating','Validator → KPIs'],
      ['pln','plan_running','Execution Plan'],
      ['plnv','plan_validating','Validator → Plan'],
    ],
    tabs: [
      ['stream','Live Stream'],['ctx','Company Context'],['anl','Analysis'],
      ['okr','OKRs'],['kpi','KPIs'],['pln','90-Day Plan'],['val','Validations'],
    ],
    stageMap: {
      context_running:'ctx', context_validating:'ctxv',
      analysis_running:'anl', analysis_validating:'anlv',
      okrs_running:'okr', okrs_validating:'okrv',
      kpis_running:'kpi', kpis_validating:'kpiv',
      plan_running:'pln', plan_validating:'plnv',
    },
    artifactMap: { company_context:'ctx', strategic_analysis:'anl', okr_framework:'okr', kpi_dashboard:'kpi', execution_plan:'pln' },
  },
  cto: {
    label: 'CTO', color: 'cto', btnLabel: 'Run CTO Pipeline',
    briefPlaceholder: 'Describe the product or system you want to architect. Include scale requirements, constraints, and team context.',
    briefLabel: 'Project / Product Brief',
    stages: [
      ['l1','l1_running','L1 — System Context'],
      ['l1v','l1_validating','Validator → L1'],
      ['l2','l2_running','L2 — Containers'],
      ['l2v','l2_validating','Validator → L2'],
      ['l3','l3_running','L3 — Components'],
      ['l3v','l3_validating','Validator → L3'],
      ['l4','l4_running','L4 — Implementation'],
      ['l4v','l4_validating','Validator → L4'],
    ],
    tabs: [
      ['stream','Live Stream'],['l1','L1 Context'],['l2','L2 Containers'],
      ['l3','L3 Components'],['l4','L4 Impl'],['val','Validations'],
    ],
    stageMap: {
      l1_running:'l1', l1_validating:'l1v', l2_running:'l2', l2_validating:'l2v',
      l3_running:'l3', l3_validating:'l3v', l4_running:'l4', l4_validating:'l4v',
    },
    artifactMap: { l1:'l1', l2:'l2', l3:'l3', l4:'l4' },
  },
  cmo: {
    label: 'CMO', color: 'cmo', btnLabel: 'Run CMO Pipeline',
    briefPlaceholder: 'Describe your product, target market, business stage, and marketing goals. Include budget constraints if known.',
    briefLabel: 'Marketing Brief',
    stages: [
      ['pos','positioning_running','Brand Positioning'],
      ['posv','positioning_validating','Validator → Positioning'],
      ['ch','channels_running','Channel Strategy'],
      ['chv','channels_validating','Validator → Channels'],
      ['camp','campaigns_running','Campaign Briefs'],
      ['campv','campaigns_validating','Validator → Campaigns'],
      ['fun','funnel_running','Sales Funnel'],
      ['funv','funnel_validating','Validator → Funnel'],
      ['cs','cs_running','Customer Success'],
      ['csv','cs_validating','Validator → CS'],
    ],
    tabs: [
      ['stream','Live Stream'],['pos','Positioning'],['ch','Channels'],
      ['camp','Campaigns'],['fun','Funnel'],['cs','Cust. Success'],['val','Validations'],
    ],
    stageMap: {
      positioning_running:'pos', positioning_validating:'posv',
      channels_running:'ch', channels_validating:'chv',
      campaigns_running:'camp', campaigns_validating:'campv',
      funnel_running:'fun', funnel_validating:'funv',
      cs_running:'cs', cs_validating:'csv',
    },
    artifactMap: { positioning:'pos', channel_strategy:'ch', campaign_plan:'camp', sales_funnel:'fun', cs_playbook:'cs' },
  },
};

// ── State ─────────────────────────────────────────────────────────────────

let activeAgent = 'ceo';
let activeTab = 'stream';
let sessionId = null;
const isMobile = () => window.innerWidth < 768;

// ── Agent switching ───────────────────────────────────────────────────────

function selectAgent(role) {
  activeAgent = role;
  const cfg = AGENTS[role];

  // Header pill
  const pill = document.getElementById('agent-pill');
  pill.textContent = cfg.label;
  pill.className = 'header-agent-pill ' + role;

  // Mobile nav
  document.querySelectorAll('.agent-nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('nav-' + role).classList.add('active');

  // Desktop nav
  document.querySelectorAll('.desktop-agent-btn').forEach(b => b.classList.remove('active'));
  const dBtn = document.querySelector('.desktop-agent-btn.' + role);
  if (dBtn) dBtn.classList.add('active');

  // Run button
  const btn = document.getElementById('run-btn');
  btn.className = 'run-btn ' + role;
  btn.querySelector('.btn-label').textContent = cfg.btnLabel;
  btn.disabled = false;
  btn.classList.remove('running');

  // Textarea
  document.getElementById('brief').placeholder = cfg.briefPlaceholder;
  document.getElementById('brief-label').textContent = cfg.briefLabel;

  // Extra fields
  document.getElementById('cto-extra').classList.toggle('visible', role === 'cto');
  document.getElementById('ceo-extra').classList.toggle('visible', role === 'ceo');

  // Stage list
  renderStageList(cfg);

  // Output tabs + panes
  renderOutputArea(cfg);

  // Header strip dots
  renderStrip(cfg);

  // Reset
  sessionId = null;
  document.getElementById('session-badge').classList.remove('visible');
  document.getElementById('error-banner').classList.remove('visible');
}

function renderStageList(cfg) {
  const list = document.getElementById('stage-list');
  list.innerHTML = cfg.stages.map(([id, , label]) =>
    \`<div class="stage-item" id="stage-\${id}"><div class="stage-dot"></div>\${label}</div>\`
  ).join('');
}

function renderOutputArea(cfg) {
  const tabsEl = document.getElementById('output-tabs');
  const panesEl = document.getElementById('output-panes');
  tabsEl.innerHTML = cfg.tabs.map(([id, label], i) =>
    \`<button class="tab-btn\${i===0?' active':''}" onclick="showTab('\${id}')">\${label}</button>\`
  ).join('');
  panesEl.innerHTML = cfg.tabs.map(([id, label], i) => {
    const cls = id === 'stream' ? 'stream-view ' : '';
    return \`<div class="output-pane \${cls}\${i===0?'active':''}" id="pane-\${id}">
      <p class="empty-msg">\${id==='stream'?'Waiting for pipeline to start…':label+' will appear here.'}</p>
      <pre id="pre-\${id}"></pre>
    </div>\`;
  }).join('');
  activeTab = 'stream';
}

function renderStrip(cfg) {
  const strip = document.getElementById('header-strip');
  strip.innerHTML = cfg.stages.map(([id]) =>
    \`<div class="strip-dot" id="dot-\${id}"></div>\`
  ).join('');
}

// ── View toggle ───────────────────────────────────────────────────────────

function switchView(view) {
  const isSetup = view === 'setup';
  document.getElementById('setup-panel').hidden = !isSetup;
  document.getElementById('results-panel').hidden = isSetup;
  document.getElementById('toggle-setup').classList.toggle('active', isSetup);
  document.getElementById('toggle-results').classList.toggle('active', !isSetup);
}

// ── Output tabs ───────────────────────────────────────────────────────────

function showTab(name) {
  document.querySelectorAll('#output-tabs .tab-btn').forEach((b, i) => {
    b.classList.toggle('active', AGENTS[activeAgent].tabs[i][0] === name);
  });
  document.querySelectorAll('.output-pane').forEach(p => p.classList.remove('active'));
  document.getElementById('pane-' + name)?.classList.add('active');
  activeTab = name;
}

// ── Stage helpers ─────────────────────────────────────────────────────────

function setStageStatus(stageKey, cls) {
  const id = AGENTS[activeAgent].stageMap[stageKey];
  if (!id) return;
  const el = document.getElementById('stage-' + id);
  const dot = document.getElementById('dot-' + id);
  if (el) el.className = 'stage-item ' + cls;
  if (dot) dot.className = 'strip-dot ' + cls;
}

function markDone(stageId) {
  const el = document.getElementById('stage-' + stageId);
  const dot = document.getElementById('dot-' + stageId);
  if (el) el.className = 'stage-item done';
  if (dot) dot.className = 'strip-dot done';
}

// ── Stream / artifact helpers ─────────────────────────────────────────────

function appendStream(text) {
  const pane = document.getElementById('pane-stream');
  if (!pane) return;
  pane.querySelector('.empty-msg').style.display = 'none';
  const pre = document.getElementById('pre-stream');
  pre.textContent += text;
  if (activeTab === 'stream') pane.scrollTop = pane.scrollHeight;
}

function appendValidation(text) {
  const pane = document.getElementById('pane-val');
  if (!pane) return;
  pane.querySelector('.empty-msg').style.display = 'none';
  document.getElementById('pre-val').textContent += text;
}

function setArtifact(tabId, json) {
  const pane = document.getElementById('pane-' + tabId);
  if (!pane) return;
  pane.querySelector('.empty-msg').style.display = 'none';
  try { document.getElementById('pre-' + tabId).textContent = JSON.stringify(JSON.parse(json), null, 2); }
  catch { document.getElementById('pre-' + tabId).textContent = json; }
}

function showError(msg) {
  const el = document.getElementById('error-banner');
  el.textContent = msg; el.classList.add('visible');
}
function hideError() { document.getElementById('error-banner').classList.remove('visible'); }

// ── Pipeline ──────────────────────────────────────────────────────────────

async function startPipeline() {
  const brief = document.getElementById('brief').value.trim();
  const apiKey = document.getElementById('api-key').value.trim();
  if (!brief)  { showError('Please enter a brief.'); return; }
  if (!apiKey) { showError('Please enter your Anthropic API key.'); return; }
  hideError();

  // Gather extra context
  const body = { brief, api_key: apiKey };
  if (activeAgent === 'cto') {
    const ctx = document.getElementById('cto-context-input').value.trim();
    if (ctx) body.extra_context = ctx;
  }
  if (activeAgent === 'ceo') {
    body.cto_session_id = document.getElementById('ceo-cto-session').value.trim() || undefined;
    body.cmo_session_id = document.getElementById('ceo-cmo-session').value.trim() || undefined;
  }

  // Reset UI
  document.querySelectorAll('.output-pane').forEach(p => {
    p.querySelector('.empty-msg').style.display = '';
    p.querySelector('pre').textContent = '';
  });
  document.querySelectorAll('.stage-item').forEach(el => el.className = 'stage-item');
  document.querySelectorAll('.strip-dot').forEach(el => el.className = 'strip-dot');
  showTab('stream');
  if (isMobile()) switchView('results');

  const btn = document.getElementById('run-btn');
  btn.disabled = true; btn.classList.add('running');

  try {
    const res = await fetch('/api/' + activeAgent + '/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    sessionId = data.session_id;
    const badge = document.getElementById('session-badge');
    badge.textContent = sessionId; badge.classList.add('visible');

    const url = '/api/' + activeAgent + '/sessions/' + sessionId + '/run?api_key=' + encodeURIComponent(apiKey);
    const es = new EventSource(url);

    es.addEventListener('token', e => {
      appendStream(e.data.replace(/\\\\n/g, '\\n'));
    });

    es.addEventListener('stage', e => {
      const { stage } = JSON.parse(e.data);
      const cls = stage.endsWith('_running') ? 'running' : stage.endsWith('_validating') ? 'validating' : 'running';
      setStageStatus(stage, cls);
      appendStream('\\n\\n[→ ' + stage + ']\\n\\n');
    });

    es.addEventListener('artifact', e => {
      const { key, json } = JSON.parse(e.data);
      const tabId = AGENTS[activeAgent].artifactMap[key];
      if (tabId) setArtifact(tabId, json);
    });

    es.addEventListener('validation', e => {
      const { gate, json } = JSON.parse(e.data);
      appendValidation('\\n=== ' + gate + ' ===\\n');
      try { appendValidation(JSON.stringify(JSON.parse(json), null, 2) + '\\n'); }
      catch { appendValidation(json + '\\n'); }
    });

    es.addEventListener('stage_done', e => {
      const { stage_id } = JSON.parse(e.data);
      markDone(stage_id);
    });

    es.addEventListener('complete', () => {
      appendStream('\\n\\n✓ Pipeline complete!\\n');
      document.querySelectorAll('.stage-item:not(.done)').forEach(el => el.className = 'stage-item done');
      document.querySelectorAll('.strip-dot:not(.done)').forEach(el => el.className = 'strip-dot done');
      es.close(); btn.disabled = false; btn.classList.remove('running');
    });

    es.addEventListener('error_event', e => {
      showError(e.data);
      if (isMobile()) switchView('setup');
      es.close(); btn.disabled = false; btn.classList.remove('running');
    });

    es.onerror = () => { es.close(); btn.disabled = false; btn.classList.remove('running'); };

  } catch(err) {
    showError(err.message);
    if (isMobile()) switchView('setup');
    btn.disabled = false; btn.classList.remove('running');
  }
}

// ── Init ──────────────────────────────────────────────────────────────────
selectAgent('ceo');
</script>
</body>
</html>`;
}
