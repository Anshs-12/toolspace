import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Startup metrics calculator',
  lede: 'Runway and burn, MRR and ARR, churn, customer lifetime value, break-even and margin on one page. Each card shows its formula, handles the edge cases (no churn, revenue above costs, price below cost) and gives plain answers. Use any currency. Runs in your browser; nothing is uploaded.',
  steps: [
    { title: 'Fill the cards you need', body: 'Each card works on its own. Leave the others empty.' },
    { title: 'Read the formula under the title', body: 'It shows exactly what is calculated, so you can check it against your own spreadsheet.' },
    { title: 'Keep the assumptions in mind', body: 'The results assume your numbers stay the same. They are planning arithmetic, not a forecast.' },
  ],
  faq: [
    { q: 'How is runway calculated?', a: 'Net burn is monthly costs minus monthly revenue. Runway is cash divided by net burn. If revenue is at or above costs there is no burn and no runway figure.' },
    { q: 'What is the difference between gross burn and net burn?', a: 'Gross burn is total monthly spending. Net burn is what is left after subtracting revenue.' },
    { q: 'How is LTV calculated here?', a: 'Average monthly revenue per customer times gross margin, divided by monthly churn. It assumes constant margin and churn and ignores discounting. With zero churn the formula divides by zero, so the page says it is not defined.' },
    { q: 'What is the difference between margin and markup?', a: 'Margin is profit as a share of the selling price. Markup is profit as a share of cost. A 30% margin is a 42.9% markup.' },
    { q: 'How is break-even worked out?', a: 'Fixed costs divided by the contribution per unit, which is price minus variable cost. If the price is not above the variable cost there is no break-even.' },
    { q: 'What does annual churn mean here?', a: 'The share of a starting group of customers gone after 12 months if the same monthly rate repeats: 1 minus (1 minus monthly churn) to the power of 12.' },
  ],
  example: {
    intro: 'Cash of 120,000 with monthly revenue of 10,000 and monthly costs of 20,000.',
    inputLabel: 'inputs',
    input: 'cash: 120000\nmonthly revenue: 10000\nmonthly costs: 20000',
    outputLabel: 'result',
    output: 'Gross burn per month: 20,000\nNet burn per month: 10,000\nRunway: 12 months',
    note: 'If costs stay the same and revenue stays at 10,000, the cash lasts 12 months.',
  },
  mistakes: [
    { title: 'Using revenue growth you do not have yet', body: 'Enter this month\'s revenue and costs. A runway built on hoped-for growth is not a runway.' },
    { title: 'Mixing gross margin with profit margin', body: 'LTV here uses gross margin. Using net margin or revenue only gives a different, less comparable number.' },
    { title: 'Reading LTV as a promise', body: 'It is a simple estimate that treats churn as constant. Early customers often churn differently from later ones.' },
    { title: 'Confusing margin and markup', body: 'A 50% markup is a 33% margin. Check which one a price list or a supplier is quoting.' },
  ],
  sources: [
    { title: 'Customer lifetime value (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Customer_lifetime_value', about: 'the simple commerce example: monthly revenue times margin divided by monthly churn, and the constant-margin, constant-retention assumptions' },
    { title: 'Break-even (economics) (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Break-even_(economics)', about: 'break-even as fixed costs divided by unit contribution' },
    { title: 'Gross margin (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Gross_margin', about: 'margin as profit divided by revenue, and how it differs from markup' },
    { title: 'Revenue stream, MRR and ARR (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Monthly_recurring_revenue', about: 'MRR as average monthly payment times customers, excluding one-time payments' },
  ],
  related: ['ab-test', 'utm-builder', 'unix-timestamp', 'aspect-ratio'],
};

export default content;
