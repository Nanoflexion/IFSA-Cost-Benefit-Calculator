import { html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { select, pointer } from 'd3-selection';
import { scaleLinear } from 'd3-scale';
import { line, curveLinear } from 'd3-shape';
import { axisBottom, axisLeft } from 'd3-axis';
import 'd3-transition';
import { ChartBase } from './chart-base';
import { COLORS, SETTINGS } from './config';
import { money, moneyCompact } from './formulas';

export interface Point { day: number; value: number }
export interface Mark { day: number; cost: number }

const LINE = '#0f4a59';   // vertical discharge lines and callout outlines

@customElement('cost-line-chart')
export class CostLineChart extends ChartBase {
  @property({ attribute: false }) curve: Point[] = [];
  @property({ type: Number }) flatLine = 0;
  @property() standardLabel = '';
  @property() flatLabel = '';
  @property() xLabel = 'Days in Hospital';
  @property() yLabel = '$$$';
  @property({ type: Boolean }) showTicks = false;
  @property({ attribute: false }) noLeak: Mark = { day: 0, cost: 0 };
  @property({ attribute: false }) leak: Mark = { day: 0, cost: 0 };
  @property({ attribute: false }) dischargeLabels =
    { noLeak: '', leak: '', noLeakShort: '', leakShort: '' };

  static override styles = [
    ChartBase.styles,
    css`
      svg text.price { paint-order: stroke; stroke: #e5f3f7; stroke-width: 3px; stroke-linejoin: round; }
      .legend { list-style: none; margin: 10px 0 0; padding: 0; display: flex; flex-wrap: wrap;
                justify-content: left; gap: 6px 16px; font-size: 0.75rem; }
      .legend li { display: flex; align-items: center; gap: 6px; }
      .sw { width: 22px; height: 0; border-top: 3px solid; flex: none; }
      .sw.dashed { border-top: 2px dashed; }
      .sw.dotted { border-top: 2px dotted; }
    `,
  ];

  override render() {
    const item = (cls: string, color: string, text: string) => html`
      <li><span class="sw ${cls}" style="border-top-color:${color}"></span>${text}</li>`;
    return html`${super.render()}
      <ul class="legend">
        ${item('', COLORS.standardLine, this.standardLabel)}
        ${item('', COLORS.patchLine, this.flatLabel)}
      </ul>`;
  }

  protected override draw() {
    if (!this.svgEl || this.width < 10 || this.curve.length === 0) return;
    const w = this.width, h = SETTINGS.lineChartHeight;
    const m = { top: 52, right: 16, bottom: 48, left: this.showTicks ? 64 : 40 };
    const svg = select(this.svgEl).attr('viewBox', `0 0 ${w} ${h}`);

    const minDay = this.curve[0].day;
    const maxDay = this.curve[this.curve.length - 1].day;
    const x = scaleLinear().domain([minDay, maxDay]).range([m.left, w - m.right]);

    const values = [this.flatLine, ...this.curve.map(d => d.value)];
    const yLo = Math.min(...values), yHi = Math.max(...values);
    const pad = (yHi - yLo || 1) * 0.1;
    const y = scaleLinear().domain([yLo - pad, yHi + pad]).nice().range([h - m.bottom, m.top]);
    const path = line<Point>().x(d => x(d.day)).y(d => y(d.value)).curve(curveLinear);

    // Axes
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

    // Vertical discharge lines with callouts
    const dg = svg.selectAll<SVGGElement, number>('g.discharge').data([0]).join('g')
      .attr('class', 'discharge').style('pointer-events', 'none');
    dg.selectAll('*').remove();

    const gap = Math.abs(x(this.leak.day) - x(this.noLeak.day));
    const boxW = Math.min(88, Math.max(64, gap - 8));
    const boxH = 32, boxY = 4;

    [
      { mk: this.noLeak, dash: '6 4', text: this.dischargeLabels.noLeakShort },
      { mk: this.leak, dash: '2 4', text: this.dischargeLabels.leakShort },
    ].forEach(({ mk, dash, text }) => {
      const px = x(mk.day);
      const bx = Math.max(2, Math.min(w - boxW - 2, px - boxW / 2));
      dg.append('line')
        .attr('x1', px).attr('x2', px).attr('y1', boxY + boxH).attr('y2', h - m.bottom)
        .attr('stroke', LINE).attr('stroke-width', 1.5).attr('stroke-dasharray', dash);
      dg.append('rect')
        .attr('x', bx).attr('y', boxY).attr('width', boxW).attr('height', boxH).attr('rx', 6)
        .attr('fill', '#d6ecef').attr('stroke', LINE);
      const t = dg.append('text').attr('text-anchor', 'middle')
        .style('font-size', '0.65rem').style('fill', LINE);
      t.append('tspan').attr('x', bx + boxW / 2).attr('y', boxY + 13).text(text);
      t.append('tspan').attr('x', bx + boxW / 2).attr('dy', '1.2em')
        .style('font-weight', '700').text(`${mk.day} days`);
    });

    // Standard cost: solid up to the "with leak" discharge day, dotted after
    const split = this.leak.day;
    const solid = this.curve.filter(d => d.day <= split);
    const ext = this.curve.filter(d => d.day >= split);

    svg.selectAll<SVGPathElement, Point[]>('path.standard').data([solid]).join(
      enter => enter.append('path').attr('d', d => path(d)))
      .attr('class', 'standard').attr('fill', 'none')
      .attr('stroke', COLORS.standardLine).attr('stroke-width', 3)
      .transition().duration(300).attr('d', d => path(d));

    svg.selectAll<SVGPathElement, Point[]>('path.standard-ext').data([ext]).join(
      enter => enter.append('path').attr('d', d => path(d)))
      .attr('class', 'standard-ext').attr('fill', 'none')
      .attr('stroke', COLORS.standardLine).attr('stroke-width', 3)
      .attr('stroke-dasharray', '1 6').attr('stroke-linecap', 'round')
      .transition().duration(300).attr('d', d => path(d));

    // Flat patch cost line
    svg.selectAll<SVGLineElement, number>('line.flat').data([this.flatLine]).join(
      enter => enter.append('line').attr('y1', d => y(d)).attr('y2', d => y(d)))
      .attr('class', 'flat').attr('x1', m.left).attr('x2', w - m.right)
      .attr('stroke', COLORS.patchLine).attr('stroke-width', 3)
      .transition().duration(300).attr('y1', d => y(d)).attr('y2', d => y(d));

    // Price points
    const pg = svg.selectAll<SVGGElement, number>('g.points').data([0]).join('g')
      .attr('class', 'points').style('pointer-events', 'none');
    pg.selectAll('*').remove();

    const dot = (mk: Mark) =>
      pg.append('circle').attr('cx', x(mk.day)).attr('cy', y(mk.cost)).attr('r', 5)
        .attr('fill', COLORS.standardLine).attr('stroke', '#fff').attr('stroke-width', 1.5);
    const price = (text: string, px: number, py: number, anchor: string, color: string) =>
      pg.append('text').attr('class', 'price')
        .attr('x', px).attr('y', py).attr('text-anchor', anchor)
        .style('fill', color).style('font-weight', '700').text(text);

    dot(this.noLeak);
    dot(this.leak);
    price(money(this.noLeak.cost), x(this.noLeak.day) - 10, y(this.noLeak.cost) - 10, 'end', COLORS.standardLine);
    price(money(this.leak.cost), x(this.leak.day) - 10, y(this.leak.cost) - 10, 'end', COLORS.standardLine);
    price(money(this.flatLine), w - m.right, y(this.flatLine) - 8, 'end', COLORS.patchLine);

    // Hover readout
    const guide = svg.selectAll<SVGLineElement, number>('line.guide').data([0]).join('line')
      .attr('class', 'guide').attr('y1', m.top).attr('y2', h - m.bottom)
      .attr('stroke', '#555').attr('stroke-dasharray', '4 3').attr('opacity', 0);

    svg.selectAll<SVGRectElement, number>('rect.overlay').data([0]).join('rect')
      .attr('class', 'overlay')
      .attr('x', m.left).attr('y', m.top)
      .attr('width', w - m.left - m.right).attr('height', h - m.top - m.bottom)
      .attr('fill', 'transparent').style('touch-action', 'auto')
      .on('pointermove', (e: PointerEvent) => {
        const [px] = pointer(e, this.svgEl);
        const day = Math.max(minDay, Math.min(maxDay, Math.round(x.invert(px))));
        const p = this.curve.find(d => d.day === day);
        if (!p) return;
        guide.attr('x1', x(day)).attr('x2', x(day)).attr('opacity', 1);
        this.showTip(e, `Day ${day}\n${this.standardLabel}: ${money(p.value)}\nWith patch: ${money(this.flatLine)}`);
      })
      .on('pointerleave', () => { guide.attr('opacity', 0); this.hideTip(); });
  }
}