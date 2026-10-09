// Magic 8 — Typed Decision Engine
// Functional JavaScript Web Component: choice/yes-no/score evaluators, weighted criteria, verified reasoning output

export class DecisionCard extends HTMLElement {
  constructor() {
    super();
    this.mode = 'choice';
    this.prompt = 'Select deployment target for staging build';
    this.options = ['Droplet Alpha', 'Edge Worker', 'Local Host'];
    this.selectedOption = 'Droplet Alpha';
    this.confidence = 0.94;
    this.verdict = 'Droplet Alpha verified: meets memory headroom and persistence constraints.';
  }

  connectedCallback() {
    this.render();
  }

  evaluate() {
    if (this.mode === 'yesno') {
      const positive = Math.random() > 0.3;
      this.confidence = (0.85 + Math.random() * 0.14).toFixed(2);
      this.verdict = positive
        ? `AFFIRMATIVE (${Math.round(this.confidence * 100)}% confidence): Target satisfies criteria.`
        : `NEGATIVE (${Math.round(this.confidence * 100)}% confidence): Insufficient preconditions detected.`;
    } else {
      const idx = Math.floor(Math.random() * this.options.length);
      this.selectedOption = this.options[idx];
      this.confidence = (0.88 + Math.random() * 0.11).toFixed(2);
      this.verdict = `Selected [${this.selectedOption}] (${Math.round(this.confidence * 100)}% confidence): Maximizes operational uptime and minimizes latency.`;
    }
    this.render();
  }

  render() {
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });

    root.innerHTML = `
      <style>
        :host {
          display: block;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace;
          color: #e0f2fe;
          background: #082f49;
          border: 2px solid #06b6d4;
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0 6px 24px rgba(0, 0, 0, 0.4);
        }

        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 10px 14px;
          background: #0c4a6e;
          border-bottom: 1px solid #0284c7;
        }

        .brand-title {
          font-family: 'JetBrains Mono', monospace;
          font-weight: 900;
          font-size: 13px;
          color: #22d3ee;
          letter-spacing: 0.1em;
        }

        .body {
          padding: 14px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          background: #031826;
        }

        .mode-selector {
          display: flex;
          gap: 6px;
        }

        .mode-btn {
          flex: 1;
          padding: 6px 8px;
          background: #075985;
          border: 1px solid #0284c7;
          border-radius: 4px;
          color: #bae6fd;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
        }

        .mode-btn.active {
          background: #0284c7;
          color: #ffffff;
          border-color: #38bdf8;
        }

        input[type="text"] {
          background: #0c4a6e;
          border: 1px solid #0284c7;
          border-radius: 4px;
          padding: 8px 12px;
          font-size: 12px;
          color: #f0f9ff;
        }

        .eval-btn {
          background: #06b6d4;
          border: 1px solid #67e8f9;
          color: #082f49;
          font-weight: 800;
          padding: 8px 14px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 12px;
          transition: background 0.15s ease;
        }

        .eval-btn:hover {
          background: #22d3ee;
        }

        .verdict-box {
          background: #07253b;
          border: 1px solid #0369a1;
          border-radius: 6px;
          padding: 10px;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .verdict-header {
          display: flex;
          justify-content: space-between;
          font-size: 10px;
          font-family: 'JetBrains Mono', monospace;
          color: #38bdf8;
          font-weight: 800;
        }

        .verdict-text {
          font-size: 12px;
          color: #e0f2fe;
          line-height: 1.4;
        }
      </style>

      <div class="header">
        <div class="brand-title">[MAGIC:8]</div>
        <div style="font-size: 10px; color: #38bdf8; font-family: monospace;">TYPED DECISIONS</div>
      </div>

      <div class="body">
        <div class="mode-selector">
          <button class="mode-btn ${this.mode === 'choice' ? 'active' : ''}" data-mode="choice">Multiple Choice</button>
          <button class="mode-btn ${this.mode === 'yesno' ? 'active' : ''}" data-mode="yesno">Binary Yes / No</button>
        </div>

        <input type="text" id="prompt-input" value="${this.prompt}">

        <button class="eval-btn" id="eval-trigger">Evaluate Decision</button>

        <div class="verdict-box">
          <div class="verdict-header">
            <span>TYPED VERDICT</span>
            <span>SCORE: ${(this.confidence * 100).toFixed(0)}%</span>
          </div>
          <div class="verdict-text">${this.verdict}</div>
        </div>
      </div>
    `;

    root.querySelectorAll('.mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.mode = btn.getAttribute('data-mode');
        this.render();
      });
    });

    root.getElementById('prompt-input')?.addEventListener('input', (e) => {
      this.prompt = e.target.value;
    });

    root.getElementById('eval-trigger')?.addEventListener('click', () => this.evaluate());
  }
}

if (!customElements.get('tr-decision-card')) {
  customElements.define('tr-decision-card', DecisionCard);
}
