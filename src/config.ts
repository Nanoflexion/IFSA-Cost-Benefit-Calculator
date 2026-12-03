// config.ts
// Contains the settings and variables used by the charts

// Constants used in the calculations
export const CONSTANTS = {
  monthsPerYear: 12,
  leakReduction: 1,          // e: 100% of leaks prevented (assumption)
  patchesPerCase: 1,         // q: one patch per eligible surgery
  implementationCost: 0,     // I: annual training/implementation cost (assumption)
  baseSurgeryCost: 44308,    // C0: cost per surgery without a leak (from Hammond 2014)
  daysNoLeak: 16.8,          // D0: total inpatient days, no leak
  daysLeak: 26.3,            // DL: total inpatient days, with a leak
  patchPrice: 500            // P: price of the patch (not finalized quote)    
};

// Settings for the calculator and charts
export const SETTINGS = {
  years: 3,              // number of years to calculate savings over (currently calculates savings over 3 years)

  // Line chart settings
  lineChartHeight: 300,  // height of the line chart in pixels
  minDay: 12,            // first day shown on the x-axis of the line chart
  maxDay: 28,            // last day shown on the x-axis of the line chart

  // Bar chart settings
  barChartHeight: 310,   // height of the bar chart in pixels
  showYTicks: true,      // whether to show the y-axis ticks on the bar chart
  barAxisHeadroom: {     // headroom for the y-axis of the bar chart (to avoid cutting off the top of the bars)
    withSurgery: 2,
    difference: 3,
  },
};

// The variables for each input in the calculator
export interface InputDef {
  id: string;      // unique identifier for the input
  label: string;   // label displayed next to the input
  help?: string;   // optional help text for the input
  min: number;     // minimum value for the input
  max: number;     // maximum value for the input
  step: number;    // step size for the input (how many units it increases by each time)
  default: number; // default value for the input
  prefix?: string; // optional; e.g. '$' for units that represent money
  suffix?: string; // optional; e.g. 'days' for units that represent time
}

// Defines each input in the calculator
// The order of the inputs in this array determines the order they are displayed in the calculator
// Edit the existing inputs here to change the default values, min/max, or help text. Add new inputs to the end of the array.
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

// The text displayed in the calculator and charts
export const COPY = {
  // Title
  title: 'Calculate Potential Savings',
  subtitle:
    'Change any figure to match your facility for an estimate on how much your facility can save.',

  // Annual savings label; {years} is replaced with the number of years in SETTINGS.years
  resultLabel: 'Potential Net {years}-Year Savings',

  // Bar chart labels
  barTitle: 'Expected monthly savings:',
  barDescription:
    'Compare the difference in costs per month with and without the patch. Hover over or tap a section of a bar to see the cost breakdown.',
  yAxisBarExtra: 'Expected Cost per Month ($)',
  barStandard: 'Leakage with Existing Treatment',
  barPatch: 'Leakage with Nanoflexion Patch',

  // Line chart labels
  lineTitle: 'Cost of a patient with a leak vs. days in hospital',
  lineDescription:
    'Compare the expected cost of a patient with a leak vs. a patient with the patch, based on the average number of days in the hospital.',
  yAxisLine: 'Cost per Patient ($)',
  xAxisDays: 'Days in Hospital',
  lineStandard: 'Standard Patient Cost with Leak',
  linePatch: 'Projected Patient Cost with Nanoflexion Patch',
  dischargeNoLeak: 'Average discharge date without leak',
  dischargeLeak: 'Average discharge date with leak',

  // Disclaimer text
  disclaimer:
  '*These estimates assume the patch prevents 100% of leaks, one patch is used per surgery, and the patch is quoted at $500. These are hypothetical planning assumptions, not verified clinical results or a finalized Nanoflexion price quote.',
};

// Color palette used in the charts
const hexcode_WithoutPatch = `#0f4a59`;
const hexcode_WithPatch = `#399d8c`;

export const COLORS = {
  leakage_existingTreatment: hexcode_WithoutPatch,
  leakage_withPatch: hexcode_WithPatch,
  standardLine: hexcode_WithoutPatch,
  patchLine: hexcode_WithPatch,
};

export const fill = (s: string) => s.replace('{years}', String(SETTINGS.years));