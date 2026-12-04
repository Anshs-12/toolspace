import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'CSP header builder and checker',
  lede: 'Build a Content-Security-Policy from a preset, add sources one by one, or paste the policy you already have. The checker points out unquoted keywords, unsafe-inline, wildcards, missing object-src and base-uri, and other gaps. Copy the result as an HTTP header, a Report-Only header, nginx, Apache or a _headers file. Runs in your browser; nothing is uploaded.',
  steps: [
    { title: 'Start with a policy', body: 'Pick a preset or paste the header you use today. A leading "Content-Security-Policy:" is fine.' },
    { title: 'Add sources', body: "Choose a directive such as script-src and add 'self', a host, or a nonce. 'none' is replaced when you add a real source." },
    { title: 'Read the findings, then copy', body: 'Fix errors first. Warnings point at settings that weaken the policy. Notes cover directives that do not fall back to default-src.' },
  ],
  faq: [
    { q: 'What does a Content-Security-Policy do?', a: 'It tells the browser where a page may load scripts, styles, images and other resources from. It helps limit the damage of cross-site scripting.' },
    { q: 'Why is unsafe-inline flagged?', a: "MDN says to avoid 'unsafe-inline' because it defeats much of the purpose of a CSP. A nonce or hash lets specific inline scripts run instead." },
    { q: 'Does default-src cover everything?', a: 'No. It is the fallback for the fetch directives such as script-src and img-src. base-uri, form-action and frame-ancestors do not fall back to it, so set them yourself.' },
    { q: 'What is Report-Only mode?', a: 'The Content-Security-Policy-Report-Only header reports violations without blocking anything. It is for testing a policy before you enforce it.' },
    { q: 'Does this tool test my site?', a: 'No. It checks the policy text. It does not know which scripts and styles your pages load, so test with Report-Only first.' },
  ],
  example: {
    intro: 'A small policy for a static site, with the notes the checker would leave.',
    inputLabel: 'policy',
    input: "default-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
    outputLabel: 'http header',
    output: "Content-Security-Policy: default-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
    note: 'This blocks inline scripts and any third-party host until you add them.',
  },
  mistakes: [
    { title: 'Leaving out the quotes', body: "self, none and unsafe-inline need single quotes. Without them they are read as host names." },
    { title: 'Allowing a whole scheme', body: 'script-src https: lets scripts load from any https host. Name the hosts instead.' },
    { title: 'Enforcing too early', body: 'Send the policy as Report-Only first and watch the reports. Blocking a script your page needs breaks the page.' },
    { title: 'Forgetting base-uri', body: 'It does not fall back to default-src. An injected <base> tag can change where relative URLs point.' },
  ],
  sources: [
    { title: 'Content-Security-Policy header (MDN)', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy', about: 'directives, source keywords, nonce and hash behavior, Report-Only' },
  ],
  related: ['http-status', 'meta-tag-generator', 'robots-txt', 'jwt-decoder'],
};

export default content;
