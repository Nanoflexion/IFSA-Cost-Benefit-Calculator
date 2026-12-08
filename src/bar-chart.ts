// bar-chart.ts
// A bar chart showing the expected monthly cost, with and without the patch

import { customElement, property } from 'lit/decorators.js';
import { select, type Selection } from 'd3-selection';
import { scaleBand, scaleLinear } from 'd3-scale';
import { axisBottom, axisLeft } from 'd3-axis';
import 'd3-transition';
import { ChartBase } from './chart-base';
import { money, moneyCompact, type Segment } from './formulas';
import { SETTINGS } from './config';

export interface BarGroup { label: string; segments: Segment[] }                     // Defines a group of bars in the bar chart
interface Rect { id: string; seg: Segment; group: BarGroup; y0: number; y1: number } // Defines a rectangle in the bar chart

// Splits a sentence into lines of at most `maxChars` characters, and wraps the text in <tspan> elements.
function wrapLabels(sel: Selection<any, any, any, any>, maxChars: number) {
  sel.each(function () {
    const t = select(this);
    const words = t.text().split(/\s+/);
    t.text(null).attr('dy', null);
    const lines: string[] = [];
    let cur = '';
    for (const wd of words) {
      if (cur && (cur + ' ' + wd).length > maxChars) { lines.push(cur); cur = wd; }
      else cur = (cur + ' ' + wd).trim();
    }
    if (cur) lines.push(cur);
    lines.forEach((l, i) =>
      t.append('tspan').attr('x', 0).attr('dy', i === 0 ? '0.9em' : '1.15em').text(l));
  });
}

@customElement('stacked-bar-chart')
export class StackedBarChart extends ChartBase {
  @property({ attribute: false }) groups: BarGroup[] = [];                 // The data for the bar chart, each group contains a label and an array of segments
  @property() yLabel = '$$$';                                              // The label for the y-axis of the bar chart
  @property({ type: Boolean, attribute: 'show-ticks' }) showTicks = false; // Whether to show tick marks on the y-axis
  @property({ type: Number }) yMax = 0;                                    // The maximum value for the y-axis of the bar chart; if 0, the maximum value is calculated from the data

  // Draws the bar chart, including the axes, bars, and total cost labels
  // Called whenever the data changes or the chart is resized
  protected override draw() {
    if (!this.svgEl || this.width < 10) return;                                   // don't draw if the chart is not visible or has no width
    const w = this.width, h = SETTINGS.barChartHeight;                            // width and height of the chart     
    const m = { top: 28, right: 16, bottom: 58, left: this.showTicks ? 72 : 40 }; // margins for the chart, including space for the axes and labels
    const svg = select(this.svgEl).attr('viewBox', `0 0 ${w} ${h}`);              // set the viewBox of the SVG to the width and height of the chart

    const x = scaleBand().domain(this.groups.map(g => g.label)) // x-axis scale: maps group labels to pixel positions
      .range([m.left, w - m.right]).padding(0.5);
    const dataMax = Math.max(1, ...this.groups.map(g => g.segments.reduce((s, d) => s + d.value, 0))); // maximum value of the data, used to set the y-axis scale
    const yMax = this.yMax > 0 ? this.yMax : dataMax; // maximum value for the y-axis, either from the property or calculated from the data
    const y = scaleLinear().domain([0, yMax]).nice().range([h - m.bottom, m.top]); // y-axis scale: maps data values to pixel positions

    // Axes
    const xAxis = svg.selectAll<SVGGElement, number>('g.x-axis').data([0]).join('g') // create a group for the x-axis, or reuse it if it already exists
      .attr('class', 'x-axis')
      .attr('transform', `translate(0,${h - m.bottom})`)
      .call(axisBottom(x).tickSize(0))
      .attr('font-family', null)
      .attr('font-size', null);

    xAxis.selectAll('text').call(wrapLabels, Math.max(10, Math.floor(x.step() / 7)));

    svg.selectAll<SVGGElement, number>('g.y-axis').data([0]).join('g') // create a group for the y-axis, or reuse it if it already exists
      .attr('class', 'y-axis')
      .attr('transform', `translate(${m.left},0)`)
      .call(axisLeft(y).ticks(5)
        .tickSize(this.showTicks ? 6 : 0)
        .tickFormat(this.showTicks ? (d) => moneyCompact(Number(d)) : () => ''));

    svg.selectAll<SVGTextElement, number>('text.y-title').data([0]).join('text') // create a text element for the y-axis title, or reuse it if it already exists
      .attr('class', 'y-title')
      .attr('transform', `translate(14,${(m.top + h - m.bottom) / 2}) rotate(-90)`)
      .attr('text-anchor', 'middle')
      .text(this.yLabel);

    // Stack segments
    // Each segment is represented by a rectangle, with the y0 and y1 values representing the bottom and top of the rectangle, respectively.
    const rects: Rect[] = this.groups.flatMap(g => {
      let acc = 0;
      return g.segments.map(seg => {
        const r = { id: `${g.label}|${seg.key}`, seg, group: g, y0: acc, y1: acc + seg.value };
        acc += seg.value;
        return r;
      });
    });

    // Total cost label on top of each bar
    const totals = this.groups.map(g => ({
      label: g.label,
      total: g.segments.reduce((s, d) => s + d.value, 0),
    }));

    // Draw the total cost labels on top of each bar, and animate them to move up or down as the data changes
    svg.selectAll<SVGGElement, number>('g.totals').data([0]).join('g')
        .attr('class', 'totals')
        .selectAll<SVGTextElement, { label: string; total: number }>('text')
        .data(totals, d => d.label)
        .join(enter => enter.append('text').attr('y', y(0)))
        .attr('class', 'total')
        .attr('text-anchor', 'middle')
        .attr('x', d => x(d.label)! + x.bandwidth() / 2)
        .text(d => money(d.total))
        .transition().duration(300)
        .attr('y', d => y(d.total) - 6);


    // Draw the bars, and animate them to grow or shrink as the data changes
    svg.selectAll<SVGGElement, number>('g.bars').data([0]).join('g').attr('class', 'bars')
      .selectAll<SVGRectElement, Rect>('rect')
      .data(rects, d => d.id)
      .join(enter => enter.append('rect').attr('y', y(0)).attr('height', 0))
      .attr('x', d => x(d.group.label)!)
      .attr('width', x.bandwidth())
      .attr('fill', d => d.seg.color ?? '#999')
      .on('pointermove', (e: PointerEvent, d) =>
        this.showTip(e, `${d.seg.label}\n${d.seg.detail ?? money(d.seg.value)}`))
      .on('pointerleave', () => this.hideTip())
      .transition().duration(300)
      .attr('y', d => y(d.y1))
      .attr('height', d => y(d.y0) - y(d.y1));
  }
}
