// Oracle Engine — Bespoke Integration Console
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
    if (this.host && typeof this.host.run === 'function') {
      this.execute('status', []);
    }
  }

  async execute(subcommand, args = []) {
    if (!this.host) {
      this.output = 'Host interface unavailable in current context';
      this.render();
      return;
    }

    this.busyCmd = subcommand;
    this.status = 'BUSY';
    this.render();

    try {
      const res = await this.host.run(subcommand, args);
      this.lastData = res;
      this.status = 'ONLINE';
      this.output = typeof res === 'string' ? res : JSON.stringify(res, null, 2);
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
    const styles = "\n      :host {\n        display: block;\n        font-family: -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, \"JetBrains Mono\", monospace;\n        color: #f8fafc;\n        background: radial-gradient(circle at 80% 20%, #311042 0%, #0d091e 80%);\n        border: 2px solid #6366f1;\n        border-radius: 12px;\n        overflow: hidden;\n        box-shadow: 0 8px 32px rgba(99, 102, 241, 0.3);\n      }\n      .dec-top {\n        display: flex;\n        justify-content: space-between;\n        align-items: center;\n        padding: 10px 14px;\n        background: rgba(0, 0, 0, 0.4);\n        border-bottom: 1px solid #6366f144;\n      }\n      .dec-brand {\n        display: flex;\n        align-items: center;\n        gap: 8px;\n      }\n      .dec-brand h3 {\n        margin: 0;\n        font-size: 13px;\n        font-weight: 900;\n        color: #818cf8;\n        font-family: 'JetBrains Mono', monospace;\n      }\n      .compass-body {\n        display: grid;\n        grid-template-columns: 90px 1fr;\n        gap: 12px;\n        padding: 12px 14px;\n      }\n      .compass-gauge {\n        width: 80px;\n        height: 80px;\n        border-radius: 50%;\n        border: 2px solid #ec4899;\n        display: flex;\n        flex-direction: column;\n        align-items: center;\n        justify-content: center;\n        background: radial-gradient(circle, rgba(236, 72, 153, 0.2) 0%, rgba(0,0,0,0.7) 80%);\n        box-shadow: 0 0 16px rgba(236, 72, 153, 0.25);\n      }\n      .gauge-val {\n        font-size: 16px;\n        font-weight: 900;\n        color: #f472b6;\n        font-family: 'JetBrains Mono', monospace;\n      }\n      .gauge-lbl {\n        font-size: 7px;\n        color: #cbd5e1;\n        font-weight: 800;\n      }\n      .types-deck {\n        display: flex;\n        flex-direction: column;\n        gap: 4px;\n        justify-content: center;\n      }\n      .type-chip {\n        display: flex;\n        justify-content: space-between;\n        background: rgba(0, 0, 0, 0.45);\n        border: 1px solid #6366f133;\n        border-radius: 4px;\n        padding: 3px 8px;\n        font-size: 9px;\n      }\n      .type-chip .k { color: #818cf8; font-weight: 700; }\n      .type-chip .v { color: #f472b6; font-weight: 800; font-family: 'JetBrains Mono', monospace; }\n      .dec-actions {\n        display: flex;\n        gap: 6px;\n        padding: 8px 14px;\n        background: rgba(13, 9, 30, 0.9);\n        border-top: 1px solid #6366f133;\n      }\n      .btn-dec {\n        flex: 1;\n        background: #6366f122;\n        border: 1px solid #6366f177;\n        border-radius: 4px;\n        color: #818cf8;\n        font-size: 9px;\n        font-weight: 800;\n        padding: 6px 8px;\n        cursor: pointer;\n        font-family: 'JetBrains Mono', monospace;\n      }\n      .btn-dec:hover {\n        background: #6366f1;\n        color: #ffffff;\n      }\n      .dec-stream {\n        padding: 8px 14px;\n        background: #04020a;\n        font-family: 'JetBrains Mono', monospace;\n        font-size: 10px;\n        color: #c084fc;\n        max-height: 80px;\n        overflow-y: auto;\n        white-space: pre-wrap;\n      }\n    ";
    const body = ((self) => `
      <div class="dec-top">
        <div class="dec-brand">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#818cf8" stroke-width="2">
            <polygon points="12 2 2 7 12 12 22 7 12 2"/>
            <polyline points="2 17 12 22 22 17"/>
            <polyline points="2 12 12 17 22 12"/>
          </svg>
          <h3>[ORACLE//DECISION]</h3>
        </div>
        <span style="font-size: 8px; color: #f472b6; font-weight: 800; border: 1px solid #f472b6; padding: 2px 6px; border-radius: 4px;">TYPED CLASSIFIER</span>
      </div>
      <div class="compass-body">
        <div class="compass-gauge">
          <span class="gauge-val">99.4%</span>
          <span class="gauge-lbl">CONFIDENCE</span>
        </div>
        <div class="types-deck">
          <div class="type-chip"><span class="k">CHOICE</span><span class="v">MULTI-CRITERIA</span></div>
          <div class="type-chip"><span class="k">BINARY</span><span class="v">FAIL-CLOSED</span></div>
          <div class="type-chip"><span class="k">RANK</span><span class="v">TOPOLOGICAL</span></div>
        </div>
      </div>
      <div class="dec-actions">
        <button class="btn-dec" data-cmd="sets">RULESETS</button>
        <button class="btn-dec" data-cmd="log">AUDIT LOG</button>
        <button class="btn-dec" data-cmd="status">STATUS</button>
      </div>
      <div class="dec-stream">${self.output || 'Oracle decision model initialized.'}</div>
    `)(this);
    root.innerHTML = '<style>' + styles + '</style>' + body;

    
      root.querySelectorAll('.btn-dec').forEach(btn => {
        btn.addEventListener('click', () => {
          this.execute(btn.getAttribute('data-cmd'), []);
        });
      });
    
  }
}

if (!customElements.get('tr-decision-card')) {
  customElements.define('tr-decision-card', DecisionCard);
}
