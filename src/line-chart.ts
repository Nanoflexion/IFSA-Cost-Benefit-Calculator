// cost-line-chart.ts
// A custom element, <cost-line-chart>, that draws the chart with D3.

import { html, css, type CSSResultGroup } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { select, pointer } from 'd3-selection';   // select elements, read pointer position
import { scaleLinear } from 'd3-scale';           // maps data values to pixel positions
import { line, curveLinear } from 'd3-shape';     // turns a list of points into an SVG path
import { axisBottom, axisLeft } from 'd3-axis';   // draws the x and y axes
import 'd3-transition';                           // enables .transition() animations
import { ChartBase } from './chart-base';         // shared setup: resizing, tooltip, base CSS
import { COLORS, SETTINGS } from './config';      // colours and sizes live in config.ts
import { money, moneyCompact } from './formulas'; // $ formatting helpers

// One point on the standard-cost curve: cost on a given day in hospital.
export interface Point { day: number; value: number }

// A highlighted point: the discharge day and the cost at that day.
export interface Mark { day: number; cost: number }

// Colour used for the vertical discharge lines and the callout box outlines.
const LINE = '#0f4a59';

// Splits a sentence into lines of at most `maxChars` characters.
function wrapText(text: string, maxChars: number): string[] {
  const lines: string[] = [];
  let cur = '';                                   // the line being built
  for (const word of text.split(/\s+/)) {
    if (cur && (cur + ' ' + word).length > maxChars) {
      lines.push(cur);                            // line is full, so start a new one
      cur = word;
    } else {
      cur = (cur + ' ' + word).trim();            // still fits, so add the word
    }
  }
  if (cur) lines.push(cur);                       // keep the last line
  return lines;
}

@customElement('cost-line-chart')
export class CostLineChart extends ChartBase {
  // Data and text passed in from calculator-element.ts.
  @property({ attribute: false }) curve: Point[] = [];        // standard-cost curve
  @property({ type: Number }) flatLine = 0;                   // cost with the patch (flat line)
  @property() standardLabel = '';                             // legend text, standard line
  @property() flatLabel = '';                                 // legend text, patch line
  @property() xLabel = 'Days in Hospital';                    // x-axis title
  @property() yLabel = '$$$';                                 // y-axis title
  @property({ type: Boolean }) showTicks = false;             // show $ values on the y-axis?
  @property({ attribute: false }) noLeak: Mark = { day: 0, cost: 0 };  // discharge, no leak
  @property({ attribute: false }) leak: Mark = { day: 0, cost: 0 };    // discharge, with leak
  @property({ attribute: false }) dischargeLabels = { noLeak: '', leak: '' };  // callout text

  static override styles: CSSResultGroup = [
    ChartBase.styles,
    css`
      /* Price labels get a pale outline so they stay readable over lines */
      svg text.price { paint-order: stroke; stroke: #e5f3f7; stroke-width: 3px; stroke-linejoin: round; }

      /* Legend: a wrapping row under the chart */
      .legend { list-style: none; margin: 10px 0 0; padding: 0; display: flex; flex-wrap: wrap;
                justify-content: flex-start; gap: 6px 16px; font-size: 0.75rem; }
      .legend li { display: flex; align-items: center; gap: 6px; }

      /* The little line sample shown next to each legend entry */
      .sw { width: 22px; height: 0; border-top: 3px solid; flex: none; }
      .sw.dashed { border-top: 2px dashed; }
      .sw.dotted { border-top: 2px dotted; }
    `,
  ];

  // Builds the HTML
  override render() {
    // Helper: one legend row = a coloured line sample + text.
    const item = (cls: string, color: string, text: string) => html`
      <li><span class="sw ${cls}" style="border-top-color:${color}"></span>${text}</li>`;

    return html`${super.render()}
      <ul class="legend">
        ${item('', COLORS.standardLine, this.standardLabel)}
        ${item('', COLORS.patchLine, this.flatLabel)}
      </ul>`;
  }

  // Runs whenever data or size changes.
  protected override draw() {
    // Do nothing until the chart has a width and data.
    if (!this.svgEl || this.width < 10 || this.curve.length === 0) return;

    // 1. Size and x-scale
    const w = this.width, h = SETTINGS.lineChartHeight;
    const left = this.showTicks ? 64 : 40, right = 16;      // side margins (px)
    const svg = select(this.svgEl).attr('viewBox', `0 0 ${w} ${h}`);

    const minDay = this.curve[0].day;
    const maxDay = this.curve[this.curve.length - 1].day;
    // x scale: days (e.g. 10 to 32) map to pixels (left margin to right margin).
    const x = scaleLinear().domain([minDay, maxDay]).range([left, w - right]);

    // 2. Callout box sizes
    // The boxes sit at the top and show the full discharge-date labels. Width
    // adapts to the gap between the two vertical lines so they don't overlap.
    const gap = Math.abs(x(this.leak.day) - x(this.noLeak.day));
    const boxW = Math.min(100, Math.max(60, gap - 8));
    const maxChars = Math.max(10, Math.floor((boxW - 12) / 5.6));   // ~5.6px per character
    const noLeakLines = wrapText(this.dischargeLabels.noLeak, maxChars);
    const leakLines = wrapText(this.dischargeLabels.leak, maxChars);
    const lineH = 12.5;                                              // px between text lines
    const rows = Math.max(noLeakLines.length, leakLines.length) + 1; // +1 for the "16.8 days" line
    const boxH = rows * lineH + 10, boxY = 4;

    // Margins. The top margin is as tall as the boxes, so the plot starts below them.
    const m = { top: boxY + boxH + 12, right, bottom: 48, left };

    // 3. y-scale
    // The y-axis fits the data (it does not start at $0), with 10% padding.
    const values = [this.flatLine, ...this.curve.map(d => d.value)];
    const yLo = Math.min(...values), yHi = Math.max(...values);
    const pad = (yHi - yLo || 1) * 0.1;
    const y = scaleLinear().domain([yLo - pad, yHi + pad]).nice().range([h - m.bottom, m.top]);

    // A path generator: turns a list of points into the "d" attribute of an SVG path.
    const path = line<Point>().x(d => x(d.day)).y(d => y(d.value)).curve(curveLinear);

    // 4. Axes and axis titles
    // .data([0]).join('g') means "create this group once, reuse it on later
    // redraws". Removing D3's default font attributes lets our CSS font apply.
    svg.selectAll<SVGGElement, number>('g.x-axis').data([0]).join('g')
      .attr('class', 'x-axis')
      .attr('transform', `translate(0,${h - m.bottom})`)
      .call(axisBottom(x).ticks(Math.min(maxDay - minDay, 11)).tickFormat(d => String(d)))
      .attr('font-family', null).attr('font-size', null);

    svg.selectAll<SVGGElement, number>('g.y-axis').data([0]).join('g')
      .attr('class', 'y-axis')
      .attr('transform', `translate(${m.left},0)`)
      .call(axisLeft(y).ticks(5)
        .tickSize(this.showTicks ? 6 : 0)
        .tickFormat(this.showTicks ? (d) => moneyCompact(Number(d)) : () => ''))
      .attr('font-family', null).attr('font-size', null);

    svg.selectAll<SVGTextElement, number>('text.x-title').data([0]).join('text')
      .attr('class', 'x-title').attr('x', (m.left + w - m.right) / 2).attr('y', h - 8)
      .attr('text-anchor', 'middle').text(this.xLabel);

    svg.selectAll<SVGTextElement, number>('text.y-title').data([0]).join('text')
      .attr('class', 'y-title')
      .attr('transform', `translate(14,${(m.top + h - m.bottom) / 2}) rotate(-90)`)
      .attr('text-anchor', 'middle').text(this.yLabel);

    // 5. Vertical discharge lines and callout boxes
    // This group is cleared and redrawn every time (simpler than updating it).
    // pointer-events:none lets mouse hovers pass through to the chart below.
    const dg = svg.selectAll<SVGGElement, number>('g.discharge').data([0]).join('g')
      .attr('class', 'discharge').style('pointer-events', 'none');
    dg.selectAll('*').remove();

    // One entry per discharge day: dashed line for "no leak", dotted for "leak".
    [
      { mk: this.noLeak, dash: '6 4', lines: noLeakLines },
      { mk: this.leak, dash: '2 4', lines: leakLines },
    ].forEach(({ mk, dash, lines }) => {
      const px = x(mk.day);                                           // x position of the line
      const bx = Math.max(2, Math.min(w - boxW - 2, px - boxW / 2));  // box left edge, kept on-screen

      // Vertical line from the bottom of the box down to the x-axis.
      dg.append('line')
        .attr('x1', px).attr('x2', px).attr('y1', boxY + boxH).attr('y2', h - m.bottom)
        .attr('stroke', LINE).attr('stroke-width', 1.5).attr('stroke-dasharray', dash);

      // The callout box.
      dg.append('rect')
        .attr('x', bx).attr('y', boxY).attr('width', boxW).attr('height', boxH).attr('rx', 6)
        .attr('fill', '#d6ecef').attr('stroke', LINE);

      // Text inside the box: the wrapped label, then the day count in bold.
      const t = dg.append('text').attr('text-anchor', 'middle')
        .style('font-size', '0.65rem').style('fill', LINE);
      lines.forEach((l, i) =>
        t.append('tspan').attr('x', bx + boxW / 2).attr('y', boxY + 14 + i * lineH).text(l));
      t.append('tspan').attr('x', bx + boxW / 2).attr('y', boxY + 14 + lines.length * lineH)
        .style('font-weight', '700').text(`${mk.day} days`);
    });

    // 6. Standard cost line
    // Solid up to the "with leak" discharge day, then a dotted continuation.
    const split = this.leak.day;
    const solid = this.curve.filter(d => d.day <= split);
    const ext = this.curve.filter(d => d.day >= split);

    // Solid part. The first draw appears at once, later draws animate (300ms).
    svg.selectAll<SVGPathElement, Point[]>('path.standard').data([solid]).join(
      enter => enter.append('path').attr('d', d => path(d)))
      .attr('class', 'standard').attr('fill', 'none')
      .attr('stroke', COLORS.standardLine).attr('stroke-width', 3)
      .transition().duration(300).attr('d', d => path(d));

    // Dotted part (the continuation after the "with leak" discharge day).
    svg.selectAll<SVGPathElement, Point[]>('path.standard-ext').data([ext]).join(
      enter => enter.append('path').attr('d', d => path(d)))
      .attr('class', 'standard-ext').attr('fill', 'none')
      .attr('stroke', COLORS.standardLine).attr('stroke-width', 3)
      .attr('stroke-dasharray', '1 6').attr('stroke-linecap', 'round')
      .transition().duration(300).attr('d', d => path(d));

    // 7. Flat patch cost line
    // A horizontal line at the patch cost (surgery cost + patch price).
    svg.selectAll<SVGLineElement, number>('line.flat').data([this.flatLine]).join(
      enter => enter.append('line').attr('y1', d => y(d)).attr('y2', d => y(d)))
      .attr('class', 'flat').attr('x1', m.left).attr('x2', w - m.right)
      .attr('stroke', COLORS.patchLine).attr('stroke-width', 3)
      .transition().duration(300).attr('y1', d => y(d)).attr('y2', d => y(d));

    // 8. Price points: dots and $ labels
    const pg = svg.selectAll<SVGGElement, number>('g.points').data([0]).join('g')
      .attr('class', 'points').style('pointer-events', 'none');
    pg.selectAll('*').remove();

    // Helper: draw a dot on the standard-cost line at a discharge day.
    const dot = (mk: Mark) =>
      pg.append('circle').attr('cx', x(mk.day)).attr('cy', y(mk.cost)).attr('r', 5)
        .attr('fill', COLORS.standardLine).attr('stroke', '#fff').attr('stroke-width', 1.5);

    // Helper: draw a price label at a given position.
    const price = (text: string, px: number, py: number, anchor: string, color: string) =>
      pg.append('text').attr('class', 'price')
        .attr('x', px).attr('y', py).attr('text-anchor', anchor)
        .style('fill', color).style('font-weight', '700').text(text);

    dot(this.noLeak);
    dot(this.leak);
    price(money(this.noLeak.cost), x(this.noLeak.day) - 10, y(this.noLeak.cost) - 10, 'end', COLORS.standardLine);
    price(money(this.leak.cost), x(this.leak.day) - 10, y(this.leak.cost) - 10, 'end', COLORS.standardLine);
    price(money(this.flatLine), w - m.right, y(this.flatLine) - 8, 'end', COLORS.patchLine);

    //9. Hover readout
    // A faint vertical guide line follows the pointer, and a tooltip shows the
    // costs for the nearest whole day. Opacity 0 hides the guide until needed.
    const guide = svg.selectAll<SVGLineElement, number>('line.guide').data([0]).join('line')
      .attr('class', 'guide').attr('y1', m.top).attr('y2', h - m.bottom)
      .attr('stroke', '#555').attr('stroke-dasharray', '4 3').attr('opacity', 0);

    // An invisible rectangle over the plot area that catches pointer events.
    // This is added last so it sits on top. touch-action:auto lets a horizontal
    // swipe on phones still scroll the chart carousel.
    svg.selectAll<SVGRectElement, number>('rect.overlay').data([0]).join('rect')
      .attr('class', 'overlay')
      .attr('x', m.left).attr('y', m.top)
      .attr('width', w - m.left - m.right).attr('height', h - m.top - m.bottom)
      .attr('fill', 'transparent').style('touch-action', 'auto')
      .on('pointermove', (e: PointerEvent) => {
        const [px] = pointer(e, this.svgEl);                       // pointer x in SVG pixels
        const day = Math.max(minDay, Math.min(maxDay, Math.round(x.invert(px))));  // pixels back to days
        const p = this.curve.find(d => d.day === day);
        if (!p) return;
        guide.attr('x1', x(day)).attr('x2', x(day)).attr('opacity', 1);
        this.showTip(e, `Day ${day}\n${this.standardLabel}: ${money(p.value)}\nWith patch: ${money(this.flatLine)}`);
      })
      .on('pointerleave', () => { guide.attr('opacity', 0); this.hideTip(); });
  }
}