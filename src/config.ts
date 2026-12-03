export const FONT_STACK = "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

export interface InputDef {
  id: string;
  label: string;
  help?: string;
  min: number;
  max: number;
  step: number;
  default: number;
  prefix?: string;   // e.g. '$'
  suffix?: string;   // e.g. 'days'
}

export const SETTINGS = {
  years: 3,           // the "X" in "X-year savings"
  liveUpdate: true,   // false = results only change when Calculate is clicked
  lineChartHeight: 300,  
  barChartHeight: 260,
  showYTicks: true,
  minDay: 12,    // first day shown on the x-axis
  maxDay: 28,    // last day shown
  showBaseCost: false,    // starting view: true = with surgery cost, false = leak vs. patch only
  barAxisHeadroom: {     // axis max = default-input bar height × this number
  withSurgery: 2,
  difference: 3,
},
};

export const INPUTS: InputDef[] = [
  { id: 'proceduresPerMonth', label: 'Eligible procedures per month',
    help: 'Colorectal surgeries with an anastomosis that your facility performs each month.',
    min: 1, max: 100, step: 1, default: 5 },
  { id: 'leakRate', label: 'Baseline leak rate', suffix: '%',
    help: 'How often an anastomotic leak occurs today without the patch.',
    min: 7, max: 20, step: 0.01, default: 7.18 },
  { id: 'leakCost', label: 'Added hospital cost per leak', prefix: '$',
    help: 'The extra hospital cost of one leak, including the longer stay and readmissions.',
    min: 30000, max: 60000, step: 1, default: 32597 },
];

export const CONSTANTS = {
  monthsPerYear: 12,
  leakReduction: 1,          // e: 100% what-if, NOT a verified clinical result
  patchesPerCase: 1,         // q: one patch per eligible surgery (per the PDF)
  implementationCost: 0,     // I: annual training/implementation cost
  baseSurgeryCost: 44308,    // C0: cost per surgery without a leak (Hammond 2014)
  daysNoLeak: 16.8,          // D0: total inpatient days, no leak
  daysLeak: 26.3,            // DL: total inpatient days, with a leak
  patchPrice: 500         
};

export const COPY = {
  title: 'Calculate Potential Savings',
  subtitle:
    'Change any figure to match your facility for an estimate on how much your facility can save.',
  resultLabel: 'Potential Net {years}-Year Savings',
  barStandard: 'Leakage with Existing Treatment',
  barPatch: 'Leakage with Nanoflexion Patch',
  lineStandard: 'Standard Patient Cost with Leak',
  linePatch: 'Projected Patient Cost with Nanoflexion Patch',
  xAxisDays: 'Days in Hospital',
  lineTitle: 'Cost of a patient with a leak vs. days in hospital',
  stayStandard: 'Average patient stay without patch',
  stayPatch: 'Average patient stay with patch',
  viewTotal: 'Total Costs',
  viewDifference: 'Cost Difference Only',
  yAxisBarExtra: 'Expected Cost per Month ($)',
  barTitle: 'Expected monthly savings:',
  yAxisLine: 'Cost per Patient ($)',
  yAxisBar: 'Total Cost per Month ($)',
  lineDescription:
    'Compare the expected cost of a patient with a leak vs. a patient with the patch, based on the average number of days in the hospital.',
  barDescription:
    'Compare the difference in costs per month with and without the patch. Hover over or tap a section of a bar to see the cost breakdown.',
    disclaimer:
  '*These estimates assume the patch prevents 100% of leaks, one patch is used per surgery, and the patch is quoted at $500. These are hypothetical planning assumptions, not verified clinical results or a finalized Nanoflexion price quote.',
  dischargeNoLeak: 'Average discharge date without leak',
  dischargeLeak: 'Average discharge date with leak',
  calloutNoLeak: 'Without leak',
  calloutLeak: 'With leak',
};

export const COLORS = {
  base: '#a1dab4',
  extended: '#0f4a59',
  device: '#399d8c',
  otherPatch: '#41b6c4',
  standardLine: '#0f4a59',
  patchLine: '#399d8c',
};

export const fill = (s: string) => s.replace('{years}', String(SETTINGS.years));