// chart-base.ts
// Base class for the charts, providing a responsive SVG container and a tooltip, and helper functions used in other files

import { LitElement, html, css, type CSSResultGroup } from 'lit';
import { property, query } from 'lit/decorators.js';

export abstract class ChartBase extends LitElement {
  @property() label = '';                            // the label for the chart, used for accessibility
  @query('svg') protected svgEl!: SVGSVGElement;     // the SVG element for the chart
  @query('.wrap') protected wrapEl!: HTMLDivElement; // the container for the chart and tooltip
  @query('.tip') protected tipEl!: HTMLDivElement;   // the tooltip element
  protected width = 0;                               // the width of the chart, updated on resize
  private ro?: ResizeObserver;                       // the resize observer for the chart, to update the width on resize

  // CSS styles for the chart, including the tooltip
  static styles: CSSResultGroup = css`
    :host {
      display: block;
      font-family: "Poppins";
    }
    .wrap { position: relative; }

    /* Styles for the SVG chart text and axes */
    svg { display: block; width: 100%; height: auto; }
    svg text { font-family: inherit; font-size: 0.8rem; fill: #000000; }
    svg .domain, svg .tick line { stroke: #000000; stroke-width: 1.5; }
    svg text.total { font-size: 0.8rem; font-weight: 700; }
    svg text.x-title,
    svg text.y-title {
      font-size: 0.8rem;
      font-weight: 400;
    }
    svg .x-axis text { font-size: 0.8rem; }

    /* Styles for the tooltip */
    .tip {
      display: none; position: absolute; pointer-events: none; z-index: 2;
      background: #fff; border: 1px solid #0f4a59; padding: 6px 8px;
      font-size: 0.8rem; line-height: 1.4; white-space: pre-line; border-radius: 6px;
    }

    /* Styles for the labels on the bars in the stacked bar chart */
    svg text.lbl-standard,
    svg text.lbl-flat {
      paint-order: stroke;
      stroke: #e9f4f8;        /* match the card background */
      stroke-width: 3px;
      stroke-linejoin: round;
    }

    /* Styles for the legend text in the stacked bar chart */
    svg g.legend text { paint-order: stroke; stroke: #e5f3f7; stroke-width: 3px; stroke-linejoin: round; }
  `;

  protected abstract draw(): void;

  // Render the chart container and tooltip
  override render() {
    return html`<div class="wrap"><svg role="img" aria-label=${this.label}></svg><div class="tip"></div></div>`;
  }

  // Set up the resize observer to update the chart width and redraw on resize
  override firstUpdated() {
    this.ro = new ResizeObserver(entries => {
      this.width = Math.floor(entries[0].contentRect.width);
      this.draw();
    });
    this.ro.observe(this);
  }

  // Update the chart width and redraw when the component is updated
  override updated() {
    if (!this.width) this.width = this.clientWidth;
    this.draw();
  }

  // Disconnect the resize observer when the component is disconnected
  override disconnectedCallback() {
    this.ro?.disconnect();
    super.disconnectedCallback();
  }

  // Show the tooltip with the given text at the given pointer event position
  protected showTip(e: PointerEvent, text: string) {
    const box = this.wrapEl.getBoundingClientRect();
    const tip = this.tipEl;
    tip.textContent = text;
    tip.style.display = 'block';
    const left = Math.min(e.clientX - box.left + 12, box.width - tip.offsetWidth);
    tip.style.left = `${Math.max(0, left)}px`;
    tip.style.top = `${e.clientY - box.top + 12}px`;
  }

  // Hide the tooltip
  protected hideTip() {
    this.tipEl.style.display = 'none';
  }
}
