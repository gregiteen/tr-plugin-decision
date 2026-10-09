// Magic 8 — Bespoke Integration Console
// Real functional Web Component connected via host.run to underlying CLI

export class DecisionCard extends HTMLElement {
  constructor() {
    super();
    this.status = 'READY';
    this.output = '';
    this.busyCmd = null;
    this.lastData = null;
  }

  connectedCallback() {
    this.render();
    // Execute primary subcommand on load to populate real status
    if (this.host && typeof this.host.run === 'function') {
      this.execute('status', ["--json"]);
    }
  }

  async execute(subcommand, args = []) {
    if (!this.host) {
      this.output = 'Host interface unavailable in current context';
      this.render();
      return;
    }

    this.busyCmd = subcommand;
    this.status = 'EXECUTING';
    this.render();

    try {
      const res = await this.host.run(subcommand, args);
      this.lastData = res;
      this.status = 'SUCCESS';

      const formatter = (res) => {
      if (res.sets) {
        return 'DECISION REGISTRY: ' + res.sets.length + ' validated rulesets active';
      }
      return typeof res === 'string' ? res : JSON.stringify(res, null, 2);
    };
      let formatted = '';
      try {
        formatted = formatter(res);
      } catch {
        formatted = typeof res === 'string' ? res : JSON.stringify(res, null, 2);
      }
      this.output = formatted;
    } catch (err) {
      this.status = 'ERROR';
      this.output = err.message || 'Operation failed';
    } finally {
      this.busyCmd = null;
      this.render();
    }
  }

  render() {
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });

    root.innerHTML = `
      <style>
        :host {
          display: block;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "JetBrains Mono", monospace;
          color: #f1f5f9;
          background: radial-gradient(circle at 15% 85%, #1e1b4b 0%, #070614 85%);
          border: 1px solid #6366f1;
          border-radius: 10px;
          overflow: hidden;
          box-shadow: 0 4px 24px rgba(99, 102, 241, 0.25);
          position: relative;
        }

        .header-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 14px;
          background: rgba(0, 0, 0, 0.45);
          border-bottom: 1px solid #6366f133;
        }

        .brand-group {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .brand-badge {
          font-family: 'JetBrains Mono', monospace;
          font-weight: 800;
          font-size: 13px;
          letter-spacing: 0.1em;
          color: #6366f1;
          text-shadow: 0 0 10px rgba(99, 102, 241, 0.25);
        }

        .badge-pill {
          font-size: 9px;
          font-weight: 700;
          padding: 2px 8px;
          border-radius: 4px;
          background: #6366f118;
          color: #6366f1;
          border: 1px solid #6366f144;
          letter-spacing: 0.05em;
        }

        .status-pill {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 10px;
          font-weight: 700;
          font-family: 'JetBrains Mono', monospace;
          padding: 3px 10px;
          border-radius: 12px;
          background: rgba(0, 0, 0, 0.6);
          border: 1px solid #6366f144;
          color: #e2e8f0;
        }

        .pulse-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #6366f1;
          box-shadow: 0 0 8px #6366f1;
        }

        .main-deck {
          padding: 12px 14px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .cockpit-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 8px 12px;
          border-radius: 6px;
          background: rgba(0, 0, 0, 0.35);
          border: 1px solid rgba(255, 255, 255, 0.07);
          font-size: 11px;
        }

        .ctrl-label {
          color: #94a3b8;
          font-weight: 600;
          font-size: 10px;
          letter-spacing: 0.05em;
        }

        .ctrl-val {
          color: #f8fafc;
          font-weight: 700;
          font-family: 'JetBrains Mono', monospace;
        }

        .ctrl-meta {
          font-size: 9px;
          color: #ec4899;
          font-weight: 700;
          padding: 2px 6px;
          border-radius: 3px;
          background: #ec489920;
          border: 1px solid #ec489940;
        }

        .cockpit-input-wrap {
          display: flex;
          gap: 8px;
        }

        .card-input {
          flex: 1;
          background: rgba(0, 0, 0, 0.4);
          border: 1px solid #6366f140;
          border-radius: 6px;
          padding: 6px 10px;
          color: #f8fafc;
          font-size: 11px;
          font-family: 'JetBrains Mono', monospace;
          outline: none;
        }

        .card-input:focus {
          border-color: #6366f1;
          box-shadow: 0 0 8px rgba(99, 102, 241, 0.25);
        }

        .motion-wrap {
          display: flex;
          justify-content: center;
          padding: 4px 0;
        }

        .motion-graphic {
          width: 100%;
          max-height: 40px;
        }

        .actions-tray {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }

        .card-btn {
          background: rgba(0, 0, 0, 0.5);
          border: 1px solid #6366f155;
          border-radius: 5px;
          color: #6366f1;
          font-family: 'JetBrains Mono', monospace;
          font-size: 10px;
          font-weight: 700;
          padding: 5px 10px;
          cursor: pointer;
          transition: all 0.15s ease;
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }

        .card-btn:hover {
          background: #6366f1;
          color: #020617;
          box-shadow: 0 0 10px rgba(99, 102, 241, 0.25);
        }

        .card-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .terminal-tray {
          background: rgba(2, 6, 23, 0.85);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 6px;
          padding: 8px 10px;
          max-height: 120px;
          overflow-y: auto;
          font-family: 'JetBrains Mono', monospace;
          font-size: 10px;
          line-height: 1.4;
          color: #cbd5e1;
          white-space: pre-wrap;
          word-break: break-all;
        }

        .terminal-header {
          display: flex;
          justify-content: space-between;
          font-size: 9px;
          font-weight: 700;
          color: #64748b;
          margin-bottom: 4px;
          letter-spacing: 0.05em;
        }

        @keyframes pulse {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 1; }
        }

        .pulse-node {
          animation: pulse 1.8s infinite ease-in-out;
        }
      </style>

      <div class="header-bar">
        <div class="brand-group">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6366f1" stroke-width="2">
      <circle cx="12" cy="12" r="10"/>
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
      <line x1="12" y1="17" x2="12.01" y2="17"/>
    </svg>
          <div>
            <div class="brand-badge">[MAGIC:8]</div>
          </div>
          <span class="badge-pill">Typed Decisions</span>
        </div>
        <div class="status-pill">
          <span class="pulse-dot"></span>
          <span>${this.busyCmd ? 'BUSY: ' + this.busyCmd.toUpperCase() : this.status}</span>
        </div>
      </div>

      <div class="main-deck">
        <div class="cockpit-row">
      <span class="ctrl-label">INFERENCE MODE:</span>
      <span class="ctrl-val">Deterministic Typed Rules</span>
      <span class="ctrl-meta">ZERO DRIFT</span>
    </div>

        <div class="motion-wrap">
          <svg class="motion-graphic" viewBox="0 0 120 40">
      <polygon points="20,8 32,32 8,32" fill="none" stroke="#ec4899" stroke-width="1.5"/>
      <circle cx="20" cy="24" r="3" fill="#6366f1"/>
      <line x1="45" y1="20" x2="110" y2="20" stroke="#6366f1" stroke-width="2" stroke-dasharray="4 2"/>
      <polygon points="105,16 115,20 105,24" fill="#6366f1"/>
    </svg>
        </div>

        <div class="actions-tray">
          
            <button class="card-btn" data-subcommand="status" ${this.busyCmd ? 'disabled' : ''}>
              STATUS
            </button>
          
            <button class="card-btn" data-subcommand="sets" ${this.busyCmd ? 'disabled' : ''}>
              SETS
            </button>
          
            <button class="card-btn" data-subcommand="log" ${this.busyCmd ? 'disabled' : ''}>
              LOG
            </button>
          
            <button class="card-btn" data-subcommand="test" ${this.busyCmd ? 'disabled' : ''}>
              TEST
            </button>
          
            <button class="card-btn" data-subcommand="run" ${this.busyCmd ? 'disabled' : ''}>
              DECIDE
            </button>
          
        </div>

        <div class="terminal-tray">
          <div class="terminal-header">
            <span>LIVE TELEMETRY OUTPUT</span>
            <span>${this.busyCmd ? 'STREAMING...' : 'SYNCED'}</span>
          </div>
          <div>${this.output || 'Awaiting command trigger...'}</div>
        </div>
      </div>
    `;

    // Wire action buttons
    const btns = root.querySelectorAll('.card-btn');
    btns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const sub = btn.getAttribute('data-subcommand');
        if (sub) {
          // If there is an input field for this subcommand, pass its value
          const input = root.querySelector(`input[data-target-subcommand="${sub}"]`);
          const args = input && input.value.trim() ? [input.value.trim(), '--json'] : ['--json'];
          this.execute(sub, args);
        }
      });
    });

    const actionBtn = root.querySelector('.card-action-btn');
    if (actionBtn) {
      actionBtn.addEventListener('click', () => {
        const action = actionBtn.getAttribute('data-action');
        const input = root.querySelector(`input[data-target-subcommand="${action}"]`);
        const args = input && input.value.trim() ? [input.value.trim(), '--json'] : ['--json'];
        this.execute(action, args);
      });
    }
  }
}

if (!customElements.get('tr-decision-card')) {
  customElements.define('tr-decision-card', DecisionCard);
}
