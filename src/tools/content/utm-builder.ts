import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'UTM builder',
  lede: 'Add utm_source, utm_medium and utm_campaign to one URL or a whole list. It keeps your other query parameters and the #fragment, lowercases and cleans the values, and warns about the naming mistakes that split one campaign into several rows. Or paste a tagged URL to read its parameters back. Runs in your browser; nothing is uploaded.',
  steps: [
    { title: 'Paste your URLs', body: 'One URL per line, each starting with http:// or https://. The same campaign values are added to every line.' },
    { title: 'Fill the campaign fields', body: 'Source is where the link sits, medium is the channel, campaign is the promotion. Term, content and a campaign ID are optional.' },
    { title: 'Copy the tagged URLs', body: 'Check the warnings first. Values are lowercased by default, because Google Analytics treats Email and email as different values.' },
  ],
  faq: [
    { q: 'What are UTM parameters?', a: 'Tags added to the end of a link, such as utm_source and utm_medium. Analytics tools read them to tell which campaign or channel sent a visit.' },
    { q: 'Which ones are required?', a: 'None are enforced, but Google says to always set utm_source, utm_medium and utm_campaign. If one is missing, reports can show (not set) for it.' },
    { q: 'Are they case sensitive?', a: 'Yes, in Google Analytics. utm_source=google and utm_source=Google are different values, so pick lowercase and stay with it. The tool lowercases for you unless you turn that off.' },
    { q: 'Should I tag links inside my own site?', a: 'No. A UTM tag on an internal link starts a new session and replaces the real source of the visit.' },
    { q: 'What happens to parameters already in the URL?', a: 'They are kept. If the URL already has utm parameters, the ones you fill in replace them and the rest stay.' },
  ],
  example: {
    intro: 'One newsletter link, tagged.',
    inputLabel: 'url and fields',
    input: 'url: https://example.com/pricing\nsource: newsletter\nmedium: email\ncampaign: spring_sale\ncontent: top_link',
    outputLabel: 'tagged url',
    output: 'https://example.com/pricing?utm_source=newsletter&utm_medium=email&utm_campaign=spring_sale&utm_content=top_link',
    note: 'With several URLs in the box, each one gets the same parameters.',
  },
  mistakes: [
    { title: 'Mixed capitals', body: 'Email, email and E-mail become three rows in a report. Keep one lowercase spelling for each source and medium.' },
    { title: 'A new medium for every link', body: 'Use one medium per channel, such as email or paid_social, so the numbers add up.' },
    { title: 'Tagging internal links', body: 'Tags belong on links that bring people to your site from outside it.' },
    { title: 'Spaces and symbols', body: 'Spaces turn into %20 and characters like & break the tag. Use dashes or underscores.' },
  ],
  sources: [
    { title: 'URL builders: Collect campaign data with custom URLs (Google Analytics Help)', url: 'https://support.google.com/analytics/answer/10917952', about: 'the parameters, the three to always set, and the case sensitivity rule' },
  ],
  related: ['meta-tag-generator', 'url-encoder', 'serp-preview', 'slug-generator'],
};

export default content;
