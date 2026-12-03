// calculator-element.ts
// The main component, <nanoflexion-calculator>. It:
//   1. shows the input sliders (left panel),
//   2. runs the formulas whenever an input changes,
//   3. passes the results into the two charts (bar chart and line chart),
//   4. on phones, turns the two charts into a swipeable carousel.

import { LitElement, html, css, nothing } from 'lit';
import { customElement, state, query } from 'lit/decorators.js';
import { COPY, INPUTS, SETTINGS, fill, type InputDef } from './config';
import { calculate, defaultValues, money, type Values, type Segment } from './formulas';
import './bar-chart';
import './line-chart';

@customElement('nanoflexion-calculator')
export class NanoflexionCalculator extends LitElement {
  // @state() fields are values the component re-renders on when they change.
  @state() private draft: Values = defaultValues();    // what the sliders show
  @state() private applied: Values = defaultValues();  // what the charts and results use
  @state() private openHelp: string | null = null;     // id of the open "?" tooltip, if any
  @state() private slide = 0;                          // mobile carousel: 0 = bar chart, 1 = line chart

  // Reference to the element holding both chart cards (used to scroll it on mobile).
  @query('.charts') private chartsEl!: HTMLElement;

  // Results at the default inputs. Used to set a FIXED bar-chart axis, so the
  // bars visibly grow and shrink as sliders move instead of always filling the chart.
  private reference = calculate(defaultValues());

  // ── Mobile carousel ────────────────────────────────────────────────────────

  // Runs while the user swipes. Works out which card is mostly in view
  // (scroll distance divided by card width) and stores it in `slide`.
  private onChartsScroll = (e: Event) => {
    const el = e.currentTarget as HTMLElement;
    const i = Math.round(el.scrollLeft / (el.clientWidth || 1));
    if (i !== this.slide) this.slide = i;
  };

  // Runs when an arrow is tapped. Scrolls to the chosen card (0 or 1).
  private goTo(i: number) {
    const next = Math.max(0, Math.min(1, i));   // keep within 0..1
    this.chartsEl.scrollTo({ left: next * this.chartsEl.clientWidth, behavior: 'smooth' });
  }

  // ── Inputs ─────────────────────────────────────────────────────────────────

  // Called whenever a slider or number box changes. It:
  //   - replaces invalid values with the default,
  //   - clamps the value to the input's min/max,
  //   - saves it, which triggers a re-render with fresh results.
  // Returns the final value so the number box can show it.
  private setValue(def: InputDef, raw: number) {
    const n = Number.isFinite(raw) ? raw : def.default;
    const value = Math.min(def.max, Math.max(def.min, n));
    this.draft = { ...this.draft, [def.id]: value };   // new object so Lit notices the change
    this.applied = this.draft;
    return value;
  }

  // Draws one input: label, "?" help button, number box and slider.
  // INPUTS (config.ts) lists the inputs, so adding one there adds it here.
  private renderInput(def: InputDef) {
    const id = `in-${def.id}`;
    const value = String(this.draft[def.id]);
    return html`
      <div class="field">
        <div class="row">
          <span class="label-group">
            <label for=${id}>${def.label}</label>
            ${this.renderHelp(def)}
          </span>
          <span class="box">
            ${def.prefix ?? ''}<input type="number" aria-label="${def.label} value"
              min=${def.min} max=${def.max} step=${def.step} .value=${value}
              @change=${(e: Event) => {
                const el = e.target as HTMLInputElement;
                el.value = String(this.setValue(def, Number(el.value)));
              }} />${def.suffix ?? ''}
          </span>
        </div>
        <input id=${id} type="range"
          min=${def.min} max=${def.max} step=${def.step} .value=${value}
          @input=${(e: Event) => this.setValue(def, Number((e.target as HTMLInputElement).value))} />
      </div>`;
  }

  // Draws the "?" button and its explanation tooltip. It shows on hover, on
  // keyboard focus, or when tapped (the `open` class). Inputs with no help text get nothing.
  private renderHelp(def: InputDef) {
    if (!def.help) return nothing;
    const tipId = `tip-${def.id}`;
    const open = this.openHelp === def.id;
    return html`
      <span class="help ${open ? 'open' : ''}">
        <button type="button" class="help-btn"
          aria-label="What does ${def.label} mean?"
          aria-describedby=${tipId}
          aria-expanded=${String(open)}
          @click=${() => (this.openHelp = open ? null : def.id)}>?</button>
        <span id=${tipId} role="tooltip" class="tip">${def.help}</span>
      </span>`;
  }

  // ── Closing the help tooltip ───────────────────────────────────────────────
  // Close it when the user clicks anywhere outside a "?" widget, or presses Escape.
  private onDocClick = (e: Event) => {
    const insideHelp = e.composedPath().some(
      el => (el as HTMLElement).classList?.contains('help'));
    if (!insideHelp) this.openHelp = null;
  };
  private onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') this.openHelp = null;
  };

  // Add the page-level listeners when the element appears, and remove them when
  // it goes away, so nothing keeps running after the calculator is removed.
  override connectedCallback() {
    super.connectedCallback();
    document.addEventListener('click', this.onDocClick);
    document.addEventListener('keydown', this.onKey);
  }
  override disconnectedCallback() {
    document.removeEventListener('click', this.onDocClick);
    document.removeEventListener('keydown', this.onKey);
    super.disconnectedCallback();
  }

  // ── Rendering ──────────────────────────────────────────────────────────────

  // render() runs every time state changes. It recalculates the results and
  // returns the HTML for the whole calculator.
  override render() {
    // All the numbers shown on screen come from formulas.ts.
    const r = calculate(this.applied);

    // Adds up the values of a list of bar segments.
    const sum = (segs: Segment[]) => segs.reduce((s, d) => s + d.value, 0);

    // Bar segments: r.standard is the "no patch" bar (expected leak cost) and
    // r.patch is the "with patch" bar (patch cost plus any remaining leak cost).
    const std = r.standard;
    const pat = r.patch;

    // Fixed bar-chart axis maximum: the default-input bar height times a headroom
    // factor (config.ts). If a bar would be taller than that, the axis grows
    // slightly (10% above the tallest bar) so nothing gets clipped.
    const refMax = Math.max(sum(this.reference.standard), sum(this.reference.patch));
    const barAxisMax = Math.max(
      refMax * SETTINGS.barAxisHeadroom.difference,
      Math.max(sum(std), sum(pat)) * 1.1);

    return html`
      <section class="calc">
        <h1>${fill(COPY.title)}</h1>
        <p class="sub">${fill(COPY.subtitle)}</p>

        <div class="grid">
          <!-- LEFT: the input sliders -->
          <div class="panel" role="group" aria-label="Calculator inputs">
            ${INPUTS.map(def => this.renderInput(def))}
          </div>

          <!-- RIGHT: headline result and charts -->
          <div class="right">
            <div class="card result" aria-live="polite">
              <div class="result-label">${fill(COPY.resultLabel)}</div>
              <div class="result-value">${money(r.netSavings)}</div>
            </div>

            <!-- .charts-wrap holds the two arrow buttons (mobile only) and the
                 chart cards. The arrows must be OUTSIDE .charts, because
                 .charts is the part that scrolls on mobile. -->
            <div class="charts-wrap">
              <button type="button" class="nav-btn prev" aria-label="Previous chart"
                ?disabled=${this.slide === 0}
                @click=${() => this.goTo(this.slide - 1)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"
                     stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M15 5l-7 7 7 7" /></svg>
              </button>

              <!-- .charts: two cards side by side on desktop, a swipeable strip on mobile -->
              <div class="charts" @scroll=${this.onChartsScroll}>

                <!-- Card 1: bar chart (expected monthly cost with and without the patch) -->
                <div class="card">
                  <h3 class="chart-title">${COPY.barTitle} ${money(r.monthlySavings)}</h3>
                  <p class="chart-desc">${COPY.barDescription}</p>
                  <stacked-bar-chart
                    label="Stacked bar chart comparing expected monthly leak cost without the patch to the cost with the patch"
                    .yLabel=${COPY.yAxisBarExtra}
                    .yMax=${barAxisMax}
                    .showTicks=${SETTINGS.showYTicks}
                    .groups=${[
                      { label: COPY.barStandard, segments: std },
                      { label: COPY.barPatch, segments: pat },
                    ]}></stacked-bar-chart>
                </div>

                <!-- Card 2: line chart (cost per patient vs. days in hospital) -->
                <div class="card">
                  <h3 class="chart-title">${COPY.lineTitle}</h3>
                  <p class="chart-desc">${COPY.lineDescription}</p>
                  <cost-line-chart
                    label="Line chart: standard patient cost rises with days in hospital, patch cost stays flat"
                    .curve=${r.curve}
                    .flatLine=${r.patchLine}
                    .standardLabel=${COPY.lineStandard}
                    .flatLabel=${COPY.linePatch}
                    .xLabel=${COPY.xAxisDays}
                    .yLabel=${COPY.yAxisLine}
                    .showTicks=${SETTINGS.showYTicks}
                    .noLeak=${r.noLeak}
                    .leak=${r.leak}
                    .dischargeLabels=${{
                      noLeak: COPY.dischargeNoLeak,
                      leak: COPY.dischargeLeak,
                    }}></cost-line-chart>
                </div>
              </div>

              <button type="button" class="nav-btn next" aria-label="Next chart"
                ?disabled=${this.slide === 1}
                @click=${() => this.goTo(this.slide + 1)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"
                     stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M9 5l7 7-7 7" /></svg>
              </button>
            </div>

            <!-- Dots showing which chart is visible (mobile only) -->
            <div class="carousel-nav">
              <span class="dots" aria-hidden="true">
                <span class="dot ${this.slide === 0 ? 'on' : ''}"></span>
                <span class="dot ${this.slide === 1 ? 'on' : ''}"></span>
              </span>
              <!-- Read aloud by screen readers, never shown -->
              <span class="sr-only" aria-live="polite">Chart ${this.slide + 1} of 2</span>
            </div>

            <p class="disclaimer">${COPY.disclaimer}</p>
          </div>
        </div>
      </section>`;
  }

  // ── Styles ─────────────────────────────────────────────────────────────────
  // CSS is scoped to this component (Shadow DOM), so it can't clash with Wix.
  // Order matters: base rules first, @container (responsive) rules LAST so they
  // override the base rules at narrow widths.
  static styles = css`
    /* The component itself. These --variables are the colour palette. */
    :host {
      display: block;
      --bg: #e9eff0;        /* page background */
      --panel: #0f4a59;     /* dark teal: panel, result card, arrows */
      --text: #000000;
      --accent: #64ea81;    /* green: slider thumbs */
      font-family: "Poppins", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      color: var(--text);
      container-type: inline-size;   /* lets @container rules react to THIS element's width */
      max-width: 100%;
    }
    .calc { background: var(--bg); padding: 24px; box-sizing: border-box; }
    h1 { margin: 0 0 8px; font-size: 1.5rem; font-weight: 500; }
    .sub { margin: 0 0 20px; font-size: 1rem; }

    /* Two columns: skinny input panel on the left, everything else on the right */
    .grid {
      display: grid;
      grid-template-columns: minmax(240px, 300px) minmax(0, 1fr);
      gap: clamp(12px, 2cqi, 20px);
      align-items: start;
    }

    /* The two chart cards sit side by side on desktop */
    .charts {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: clamp(12px, 2cqi, 20px);
      row-gap: 0;
    }
    /* Each card has 3 rows (title, description, chart). "subgrid" shares the
       row sizes between the cards so both charts start at the same height. */
    .charts > .card {
      display: grid;
      grid-row: span 3;
      grid-template-rows: subgrid;
    }

    /* Input panel and cards */
    .panel { background: var(--panel); padding: 35px; display: flex; flex-direction: column; gap: 20px; color: #ffffff; font-style: bold; }
    .right { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
    .card { background-color: #e5f3f7; padding: 16px; }

    /* Headline result card */
    .result { text-align: center; background-color: #0f4a59; }
    .result-label { font-size: 1rem; color: #64ea81; }
    .result-value { font-size: 2rem; font-weight: 700; margin-top: 6px; color: #ffffff; }

    /* One input row: label + "?" on the left, number box on the right */
    .row { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 0.8rem; margin-bottom: 6px; }
    .box { display: inline-flex; align-items: center; gap: 2px; background: #3A585F; border: 1px solid #cbc9c9;
           border-radius: 3px; padding: 1px 6px; font-size: 0.9rem; white-space: nowrap; flex: none; }
    .box input { width: 6ch; border: 0; background: transparent; text-align: right; font: inherit; color: inherit;
                 -moz-appearance: textfield; }
    /* Hide the browser's tiny up/down arrows inside number boxes */
    .box input::-webkit-outer-spin-button,
    .box input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }

    .chart-title {
      margin: 0 0 15px;
      font-size: 1rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #0f4a59;
      text-align: center;
    }

    /* Slider styling (the track and the round thumb) */
    input[type='range'] { -webkit-appearance: none; appearance: none; width: 100%; height: 20px; background: transparent; margin: 0; }
    input[type='range']::-webkit-slider-runnable-track { height: 5px; background: #cbc9c9; }
    input[type='range']::-moz-range-track { height: 2px; background: #111; }
    input[type='range']::-webkit-slider-thumb { -webkit-appearance: none; width: 18px; height: 18px; margin-top: -8px;
      border-radius: 50%; background: var(--accent); border: 1px solid #ffffff; }
    input[type='range']::-moz-range-thumb { width: 16px; height: 16px; border-radius: 50%; background: var(--accent); border: 1px solid #222; }
    /* Visible outline for keyboard users */
    input:focus-visible, button:focus-visible { outline: 2px solid #1f2f8f; outline-offset: 2px; }

    /* Default button style (the "?" and arrow buttons override it below) */
    button { align-self: flex-start; padding: 10px 36px; background: var(--accent); border: 1px solid #333;
             border-radius: 6px; font: inherit; cursor: pointer; }

    /* "?" help button and its tooltip */
    .label-group { display: flex; align-items: center; gap: 6px; min-width: 0; flex: 1; }
    .help { position: relative; display: inline-flex; }
    .help-btn {
      padding: 0; width: 18px; height: 18px; border-radius: 50%;
      border: 1px solid #555; background: #e9f0f0; color: #1f2328;
      font-size: 0.7rem; font-weight: 700; line-height: 1; cursor: help;
    }
    .tip {
      visibility: hidden; opacity: 0; transition: opacity 0.15s;
      position: absolute; left: 0; top: calc(100% + 6px); z-index: 10;
      width: max-content; max-width: 220px;
      background: #1f2328; color: #fff;
      padding: 8px 10px; border-radius: 4px;
      font-size: 0.8rem; line-height: 1.4; pointer-events: none;
    }
    /* The tooltip appears on hover, keyboard focus, or when tapped (.open) */
    .help:hover .tip,
    .help-btn:focus-visible + .tip,
    .help.open .tip { visibility: visible; opacity: 1; }

    .chart-desc { margin: 0 0 10px; font-size: 0.8rem; line-height: 1.4; }

    /* Wrapper so the arrows can be positioned over the charts */
    .charts-wrap { position: relative; }

    /* Arrow buttons: hidden by default, shown only on mobile (see @container below) */
    .nav-btn {
      display: none;
      position: absolute; top: 50%; transform: translateY(-50%); z-index: 5;
      padding: 0; width: 30px; height: 30px; border-radius: 50%;
      align-items: center; justify-content: center;
      background: var(--panel); color: #ffffff;
      border: 0; box-shadow: none;
      cursor: pointer;
    }
    .nav-btn.prev { left: 4px; opacity: 0.85; }
    .nav-btn.next { right: 4px; opacity: 0.85; }
    .nav-btn svg { width: 20px; height: 20px; }
    .nav-btn:disabled { opacity: 0; cursor: default; }   /* hide the arrow at either end */

    /* Dots under the charts (mobile only) */
    .carousel-nav { display: none; flex-direction: column; align-items: center; gap: 6px; }
    .dots { display: inline-flex; gap: 8px; }
    .dot { width: 10px; height: 10px; border-radius: 50%; background: #b8c9cd; }
    .dot.on { background: #0f4a59; }

    /* Text for screen readers only: invisible but still announced */
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

    .disclaimer { margin: 12px 0 0; font-size: 0.75rem; line-height: 1.4; color: #333; }

    /* ── Responsive rules (keep these LAST) ── */

    /* Medium widths: stack the two charts vertically */
    @container (max-width: 1000px) {
      .charts { grid-template-columns: minmax(0, 1fr); row-gap: clamp(12px, 2cqi, 20px); }
      .charts > .card { display: block; grid-row: auto; }
    }

    /* Phone widths: one column, and the charts become a swipeable strip */
    @container (max-width: 720px) {
      .grid { grid-template-columns: minmax(0, 1fr); }
      .panel { position: static; padding: 16px; gap: 18px; }
      .card { padding: 12px; }

      .charts {
        display: flex;
        gap: 0;                         /* no gap, so scroll positions are exact */
        overflow-x: auto;               /* allow sideways scrolling */
        scroll-snap-type: x mandatory;  /* snap to one card at a time */
        overscroll-behavior-x: contain;
        scrollbar-width: none;          /* hide the scrollbar (Firefox) */
      }
      .charts::-webkit-scrollbar { display: none; }   /* hide the scrollbar (Chrome/Safari) */
      .charts > .card { flex: 0 0 100%; min-width: 0; box-sizing: border-box; scroll-snap-align: start; }

      /* Show the arrows and dots */
      .nav-btn { display: inline-flex; }
      .carousel-nav { display: flex; }
    }
  `;
}