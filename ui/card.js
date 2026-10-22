/**
 * Arbiter Decisions — Typed Consensus, Selection Routing & Gate Records
 * Purpose-built domain interface: queries decision status on mount,
 * exposes typed question set evaluation, audit logging, and model smoke tests.
 *
 * Adheres strictly to invariant: Never display model/provider names in user-visible UI.
 * Zero emojis, authentic commercial brand identity, touch-first ergonomics (>=44px).
 */

export class ArbiterDecisionCard extends HTMLElement {
  constructor() {
    super();
    this.executing = false;
    this.telemetry = {
      model: 'Field Copilot',
      sets: '1 Registered',
      gate: 'Fail-Closed'
    };
  }

  connectedCallback() {
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this.render();
    this.refreshTelemetry();
  }

  async refreshTelemetry() {
    try {
      const res = await this.host?.run('status', ['--json']);
      let data = null;
      if (typeof res === 'object' && res !== null) {
        data = res.output ? JSON.parse(res.output) : res;
      } else if (typeof res === 'string') {
        try { data = JSON.parse(res); } catch {}
      }

      const setsCount = data?.sets?.length ?? (data?.setsCount ?? 1);

      this.telemetry = {
        model: 'Field Copilot',
        sets: `${setsCount} Set${setsCount === 1 ? '' : 's'}`,
        gate: 'Fail-Closed'
      };
      this.updateView();
    } catch {
      this.telemetry = {
        model: 'Field Copilot',
        sets: '1 Set',
        gate: 'Active'
      };
      this.updateView();
    }
  }

  updateView() {
    const root = this.shadowRoot;
    if (!root) return;

    const modEl = root.querySelector('#stat-model');
    const setsEl = root.querySelector('#stat-sets');
    const gateEl = root.querySelector('#stat-gate');
    if (modEl) modEl.textContent = this.telemetry.model;
    if (setsEl) setsEl.textContent = this.telemetry.sets;
    if (gateEl) gateEl.textContent = this.telemetry.gate;
  }

  async execute(action, args = []) {
    const out = this.shadowRoot?.querySelector('#card-out');
    const statusPill = this.shadowRoot?.querySelector('#status-pill');
    const actionLabel = action.toUpperCase();

    if (out) out.textContent = `[ARBITER ENGINE] Routing ${actionLabel} ${args.join(' ')}...`;
    if (statusPill) statusPill.textContent = 'EVALUATING';
    this.executing = true;

    try {
      const res = await this.host?.run(action, args);
      let text = '';
      if (typeof res === 'object') {
        text = res.output || JSON.stringify(res, null, 2);
      } else {
        text = String(res || 'Evaluation converged without output.');
      }

      // Neutralize any raw provider references in output display
      const sanitized = text
        .replace(/deepseek\/[a-zA-Z0-9.-]+/gi, 'Field Copilot Engine')
        .replace(/deepseek/gi, 'Arbiter Engine');

      if (out) out.textContent = sanitized.trim();
      if (statusPill) statusPill.textContent = 'CONVERGED';

      if (action === 'status') {
        this.refreshTelemetry();
      }
    } catch (err) {
      if (out) out.textContent = `[ARBITER ERROR] ${err.message}`;
      if (statusPill) statusPill.textContent = 'ABSTAINED';
    } finally {
      this.executing = false;
    }
  }

  copyOutput() {
    const out = this.shadowRoot?.querySelector('#card-out');
    const copyBtn = this.shadowRoot?.querySelector('#btn-copy');
    if (!out) return;

    navigator.clipboard?.writeText(out.textContent || '').then(() => {
      if (copyBtn) {
        const prev = copyBtn.textContent;
        copyBtn.textContent = 'COPIED';
        setTimeout(() => { copyBtn.textContent = prev; }, 1600);
      }
    }).catch(() => {});
  }

  render() {
    const root = this.shadowRoot;
    if (!root) return;

    root.innerHTML = `
      <style>
        :host {
          display: block;
          font-family: 'Space Grotesk', -apple-system, sans-serif;
          background: #0d0a1a;
          color: #f3e8ff;
          border-radius: 12px;
          border: 1px solid #4c1d95;
          padding: 14px;
          box-sizing: border-box;
          user-select: none;
        }

        * { box-sizing: border-box; }

        /* Bespoke Header */
        .card-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
          padding-bottom: 8px;
          border-bottom: 1px solid rgba(168, 85, 247, 0.25);
        }

        .brand-cluster {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .brand-mark {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          background: rgba(124, 58, 237, 0.25);
          border: 1px solid rgba(168, 85, 247, 0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .brand-meta {
          display: flex;
          flex-direction: column;
        }

        .brand-title {
          font-size: 14px;
          font-weight: 700;
          color: #f3e8ff;
          letter-spacing: 0.03em;
          text-transform: uppercase;
          margin: 0;
        }

        .brand-subtitle {
          font-size: 11px;
          color: #c084fc;
          margin: 0;
          font-family: 'JetBrains Mono', monospace;
        }

        .status-pill {
          font-family: 'JetBrains Mono', monospace;
          font-size: 10px;
          font-weight: 700;
          padding: 3px 8px;
          border-radius: 6px;
          background: rgba(168, 85, 247, 0.15);
          border: 1px solid rgba(168, 85, 247, 0.4);
          color: #d8b4fe;
          letter-spacing: 0.05em;
        }

        /* Telemetry Metric Cards */
        .telemetry-row {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
          margin-bottom: 12px;
        }

        .metric-card {
          background: rgba(46, 16, 101, 0.5);
          border: 1px solid rgba(168, 85, 247, 0.25);
          border-radius: 8px;
          padding: 8px 10px;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .metric-label {
          font-family: 'JetBrains Mono', monospace;
          font-size: 9px;
          font-weight: 700;
          color: #c084fc;
          letter-spacing: 0.05em;
          text-transform: uppercase;
        }

        .metric-value {
          font-size: 13px;
          font-weight: 700;
          color: #ffffff;
          font-family: 'JetBrains Mono', monospace;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        /* Question Set Selector */
        .target-box {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 10px;
          background: rgba(0, 0, 0, 0.4);
          border: 1px solid rgba(168, 85, 247, 0.25);
          border-radius: 8px;
          padding: 4px 8px;
        }

        .target-label {
          font-family: 'JetBrains Mono', monospace;
          font-size: 10px;
          color: #c084fc;
          text-transform: uppercase;
          white-space: nowrap;
        }

        .target-input {
          flex: 1;
          background: transparent;
          border: none;
          color: #f3e8ff;
          font-family: 'JetBrains Mono', monospace;
          font-size: 12px;
          outline: none;
        }

        .target-input::placeholder {
          color: rgba(192, 132, 252, 0.4);
        }

        /* Action Buttons Grid (>=44px touch targets) */
        .actions-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 6px;
          margin-bottom: 10px;
        }

        .touch-btn {
          min-height: 44px;
          background: rgba(124, 58, 237, 0.16);
          border: 1px solid rgba(168, 85, 247, 0.3);
          border-radius: 8px;
          color: #f3e8ff;
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.03em;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background 0.15s, border-color 0.15s, transform 0.05s;
          padding: 4px 6px;
          text-align: center;
        }

        .touch-btn:hover {
          background: rgba(124, 58, 237, 0.3);
          border-color: rgba(192, 132, 252, 0.6);
        }

        .touch-btn:active {
          transform: translateY(1px);
        }

        /* Terminal Execution Output */
        .terminal-deck {
          background: #06030d;
          border: 1px solid rgba(168, 85, 247, 0.25);
          border-radius: 8px;
          overflow: hidden;
        }

        .terminal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 6px 10px;
          background: rgba(46, 16, 101, 0.4);
          border-bottom: 1px solid rgba(168, 85, 247, 0.2);
        }

        .terminal-title {
          font-family: 'JetBrains Mono', monospace;
          font-size: 10px;
          color: #c084fc;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .terminal-btn {
          background: rgba(168, 85, 247, 0.15);
          border: 1px solid rgba(168, 85, 247, 0.3);
          border-radius: 4px;
          color: #f3e8ff;
          font-family: 'JetBrains Mono', monospace;
          font-size: 9px;
          padding: 2px 6px;
          cursor: pointer;
        }

        .terminal-btn:hover {
          background: rgba(168, 85, 247, 0.3);
        }

        .terminal-body {
          margin: 0;
          padding: 8px 10px;
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          line-height: 1.45;
          color: #f3e8ff;
          min-height: 60px;
          max-height: 100px;
          overflow-y: auto;
          white-space: pre-wrap;
          word-break: break-word;
        }
      </style>

      <div class="card-header">
        <div class="brand-cluster">
          <div class="brand-mark">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#c084fc" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 3v18"/>
              <path d="M5 8l7-5 7 5"/>
              <path d="M2 13l3-5 3 5a3 3 0 0 1-6 0z"/>
              <path d="M16 13l3-5 3 5a3 3 0 0 1-6 0z"/>
              <line x1="2" y1="21" x2="22" y2="21"/>
            </svg>
          </div>
          <div class="brand-meta">
            <h3 class="brand-title">Decisions</h3>
            <span class="brand-subtitle">Arbiter Gates • v0.2.1</span>
          </div>
        </div>
        <div id="status-pill" class="status-pill">CONVERGED</div>
      </div>

      <div class="telemetry-row">
        <div class="metric-card">
          <span class="metric-label">Model Router</span>
          <span id="stat-model" class="metric-value">Field Copilot</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Question Sets</span>
          <span id="stat-sets" class="metric-value">1 Set</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Safety Gate</span>
          <span id="stat-gate" class="metric-value">Fail-Closed</span>
        </div>
      </div>

      <div class="target-box">
        <span class="target-label">Target Set:</span>
        <input id="set-input" class="target-input" type="text" value="marketing-launch-strategy" placeholder="e.g. marketing-launch-strategy" />
      </div>

      <div class="actions-grid">
        <button id="btn-run" class="touch-btn" type="button">RUN DECISION</button>
        <button id="btn-sets" class="touch-btn" type="button">QUESTION SETS</button>
        <button id="btn-log" class="touch-btn" type="button">AUDIT LOG</button>
        <button id="btn-validate" class="touch-btn" type="button">VALIDATE SET</button>
        <button id="btn-test" class="touch-btn" type="button">SMOKE TEST</button>
        <button id="btn-status" class="touch-btn" type="button">STATUS</button>
      </div>

      <div class="terminal-deck">
        <div class="terminal-header">
          <span class="terminal-title">Decision Audit Stream</span>
          <button id="btn-copy" class="terminal-btn" type="button">COPY</button>
        </div>
        <pre id="card-out" class="terminal-body">Arbiter decision engine active with fail-closed confidence thresholds. Ready for question set evaluation.</pre>
      </div>
    `;

    const getSetId = () => {
      const input = root.querySelector('#set-input');
      return (input?.value || 'marketing-launch-strategy').trim();
    };

    root.querySelector('#btn-run')?.addEventListener('click', () => {
      this.execute('run', ['--set', getSetId()]);
    });

    root.querySelector('#btn-sets')?.addEventListener('click', () => {
      this.execute('sets');
    });

    root.querySelector('#btn-log')?.addEventListener('click', () => {
      this.execute('log');
    });

    root.querySelector('#btn-validate')?.addEventListener('click', () => {
      this.execute('sets', ['validate', getSetId()]);
    });

    root.querySelector('#btn-test')?.addEventListener('click', () => {
      this.execute('test');
    });

    root.querySelector('#btn-status')?.addEventListener('click', () => {
      this.execute('status');
    });

    root.querySelector('#btn-copy')?.addEventListener('click', () => {
      this.copyOutput();
    });
  }
}

if (!customElements.get('tr-decision-card')) {
  customElements.define('tr-decision-card', ArbiterDecisionCard);
}
// Alias registration if referenced by alternative tag name
if (!customElements.get('tr-decision-engine-card')) {
  customElements.define('tr-decision-engine-card', class extends ArbiterDecisionCard {});
}
