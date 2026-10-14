/**
 * Arbiter Decision Gate — Typed Logic & Confidence Verification
 * Bespoke Animated Web Component Card Face with Live Decision Radar Sweep.
 *
 * Zero emojis, authentic commercial brand identity, touch-first ergonomics (>=44px).
 */

export class ArbiterDecisionCard extends HTMLElement {
  constructor() {
    super();
    this.status = 'Ready';
    this.executing = false;
  }

  connectedCallback() {
    this.attachShadow({ mode: 'open' });
    this.render();
    this.initRadarAnimation();
  }

  async execute(action, args = []) {
    const out = this.shadowRoot.querySelector('#card-out');
    const badge = this.shadowRoot.querySelector('#status-badge');
    if (out) out.textContent = `[ARBITER ENGINE] Routing ${action.toUpperCase()}...`;
    if (badge) badge.textContent = 'EVALUATING';
    this.executing = true;

    try {
      const res = await this.host?.run(action, args);
      let text = '';
      if (typeof res === 'object') {
        text = res.output || JSON.stringify(res, null, 2);
      } else {
        text = String(res || 'Execution completed without output.');
      }
      if (out) out.textContent = text.trim();
      if (badge) badge.textContent = 'CONVERGED';
    } catch (err) {
      if (out) out.textContent = `[ARBITER ERROR] ${err.message}`;
      if (badge) badge.textContent = 'ABSTAINED';
    } finally {
      this.executing = false;
    }
  }

  initRadarAnimation() {
    const canvas = this.shadowRoot.querySelector('#radar-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let angle = 0;
    const draw = () => {
      if (!this.isConnected) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const maxR = 26;

      // Concentric threshold circles
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
      ctx.stroke();

      // Axis crosshairs
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.15)';
      ctx.beginPath();
      ctx.moveTo(cx - maxR - 4, cy);
      ctx.lineTo(cx + maxR + 4, cy);
      ctx.moveTo(cx, cy - maxR - 4);
      ctx.lineTo(cx, cy + maxR + 4);
      ctx.stroke();

      // Sweep vector
      const sx = cx + Math.cos(angle) * maxR;
      const sy = cy + Math.sin(angle) * maxR;
      ctx.strokeStyle = this.executing ? '#f43f5e' : '#a855f7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(sx, sy);
      ctx.stroke();

      // Convergence blip
      const blipAngle = angle - 0.4;
      const blipR = 16;
      const bx = cx + Math.cos(blipAngle) * blipR;
      const by = cy + Math.sin(blipAngle) * blipR;
      ctx.fillStyle = '#e9d5ff';
      ctx.shadowColor = '#c084fc';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(bx, by, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      angle += this.executing ? 0.08 : 0.03;
      requestAnimationFrame(draw);
    };

    requestAnimationFrame(draw);
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          background: #0d0a1a;
          color: #f3e8ff;
          border-radius: 8px;
          border: 1px solid rgba(168, 85, 247, 0.35);
          box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
          padding: 18px;
          box-sizing: border-box;
          overflow: hidden;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 14px;
        }
        .brand-meta {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .title {
          font-size: 16px;
          font-weight: 700;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: #e9d5ff;
          margin: 0;
        }
        .subtitle {
          font-size: 11px;
          color: #a855f7;
          letter-spacing: 0.02em;
          margin: 0;
        }
        .badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #c084fc;
          background: rgba(168, 85, 247, 0.12);
          border: 1px solid rgba(168, 85, 247, 0.3);
          border-radius: 4px;
          padding: 4px 8px;
        }
        .visual-display {
          position: relative;
          background: #06040d;
          border: 1px solid rgba(168, 85, 247, 0.2);
          border-radius: 6px;
          margin-bottom: 14px;
          overflow: hidden;
        }
        canvas {
          display: block;
          width: 100%;
          height: 64px;
        }
        .telemetry-row {
          display: flex;
          justify-content: space-between;
          padding: 6px 10px;
          background: rgba(255, 255, 255, 0.03);
          border-top: 1px solid rgba(168, 85, 247, 0.15);
          font-family: monospace;
          font-size: 11px;
          color: #d8b4fe;
        }
        .actions-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
          margin-bottom: 12px;
        }
        .touch-btn {
          min-height: 44px;
          min-width: 44px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: rgba(168, 85, 247, 0.08);
          border: 1px solid rgba(168, 85, 247, 0.25);
          color: #e9d5ff;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          border-radius: 6px;
          cursor: pointer;
          transition: background 0.15s ease, border-color 0.15s ease;
          padding: 6px 8px;
          text-align: center;
        }
        .touch-btn:hover {
          background: rgba(168, 85, 247, 0.18);
          border-color: rgba(168, 85, 247, 0.5);
        }
        .touch-btn:active {
          transform: translateY(1px);
        }
        .output-box {
          background: #04020a;
          border: 1px solid rgba(168, 85, 247, 0.2);
          border-radius: 6px;
          padding: 8px 10px;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 11px;
          line-height: 1.45;
          color: #c084fc;
          min-height: 48px;
          max-height: 85px;
          overflow-y: auto;
          white-space: pre-wrap;
          word-break: break-word;
        }
      </style>

      <div class="header">
        <div class="brand-meta">
          <h2 class="title">Arbiter Decision</h2>
          <p class="subtitle">Deterministic Typed Logic & Routing Gate</p>
        </div>
        <div id="status-badge" class="badge">READY</div>
      </div>

      <div class="visual-display">
        <canvas id="radar-canvas" width="340" height="64"></canvas>
        <div class="telemetry-row">
          <span>Routing: Strict Gate</span>
          <span>Confidence: Calibrated</span>
        </div>
      </div>

      <div class="actions-grid">
        <button id="btn-status" class="touch-btn" type="button">Status</button>
        <button id="btn-sets" class="touch-btn" type="button">Question Sets</button>
        <button id="btn-log" class="touch-btn" type="button">Audit Log</button>
      </div>

      <div id="card-out" class="output-box">Decision engine standing by. Enter criterion to evaluate choice branches.</div>
    `;

    this.shadowRoot.querySelector('#btn-status')?.addEventListener('click', () => {
      this.execute('status');
    });
    this.shadowRoot.querySelector('#btn-sets')?.addEventListener('click', () => {
      this.execute('sets', ['list']);
    });
    this.shadowRoot.querySelector('#btn-log')?.addEventListener('click', () => {
      this.execute('log');
    });
  }
}

if (!customElements.get('tr-decision-card')) {
  customElements.define('tr-decision-card', ArbiterDecisionCard);
}
