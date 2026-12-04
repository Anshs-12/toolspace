import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'A/B test significance calculator',
  lede: 'Enter visitors and conversions for two variants to get both rates, the difference and relative change, the z statistic, a two-sided p-value and a confidence interval for the difference. A second section tells you how many visitors each variant needs before you start. Runs in your browser; nothing is uploaded.',
  steps: [
    { title: 'Enter both variants', body: 'Visitors and conversions for A (the control) and B (the variant). Conversions cannot be higher than visitors.' },
    { title: 'Choose a confidence level', body: '95% is the usual choice. The result says whether p is below the matching line, 0.05 for 95%.' },
    { title: 'Plan the sample size', body: 'Give your baseline rate and the smallest relative lift you care about to see how many visitors each variant needs.' },
  ],
  faq: [
    { q: 'Which test does this use?', a: 'A two-proportion z-test. The p-value uses the pooled standard error under the assumption that both variants convert at the same rate. The confidence interval uses the unpooled standard error.' },
    { q: 'What does the p-value mean?', a: 'If the two variants truly converted at the same rate, it is the chance of seeing a gap at least this large by luck. It is not the chance that B is better.' },
    { q: 'When is the result unreliable?', a: 'When any of the four counts (conversions or non-conversions in A or B) is under 10, when visitors are not independent, or when you looked at the data many times and stopped as soon as it crossed the line.' },
    { q: 'Does it handle more than two variants?', a: 'No. With several variants or several metrics, chance findings become more likely and this calculator does not adjust for that.' },
    { q: 'How is the sample size worked out?', a: 'From the baseline rate, the relative lift, the confidence level and the power, using the standard formula for comparing two proportions. Treat it as a planning estimate.' },
  ],
  example: {
    intro: 'A worked example: 120 conversions out of 1,000 visitors in A, and 150 out of 1,000 in B.',
    inputLabel: 'inputs',
    input: 'A: 1000 visitors, 120 conversions\nB: 1000 visitors, 150 conversions\nconfidence: 95%',
    outputLabel: 'summary',
    output: 'A: 12.00%\nB: 15.00%\nDifference (B minus A): +3.00 percentage points\nRelative change: +25.0%\nz = 1.963, two-sided p = 0.0496\n95% confidence interval for the difference: +0.01 to +5.99 percentage points',
    note: 'The p-value is only just under 0.05 and the interval almost reaches zero, so this is a weak result.',
  },
  mistakes: [
    { title: 'Stopping when it turns green', body: 'Decide the sample size first. Peeking daily and stopping at the first p under 0.05 gives you false winners more often than 5% of the time.' },
    { title: 'Reading p as the chance B wins', body: 'It is a statement about how surprising the gap is if there were no real difference.' },
    { title: 'Ignoring the interval', body: 'A significant result with an interval from 0.01 to 6 points can still mean a tiny real gain. Look at the range, not only the verdict.' },
    { title: 'Testing too little traffic', body: 'Small differences need thousands of visitors per variant. Use the sample size section before you start.' },
  ],
  sources: [
    { title: 'Two-proportion Z-test (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Two-proportion_Z-test', about: 'the pooled z statistic, the interval for the difference, the conditions, and the 120 of 1,000 versus 150 of 1,000 worked example' },
  ],
  related: ['unix-timestamp', 'slug-generator', 'utm-builder', 'json-formatter'],
};

export default content;
