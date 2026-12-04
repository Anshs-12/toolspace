import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'SPF and DMARC record generator',
  lede: 'Build an SPF or DMARC TXT record from a few fields, or paste the one you have to check it. The checker counts SPF DNS lookups against the limit of 10, flags +all, ptr and terms that are never read, and checks DMARC tags, policy values and report addresses. It gives you the TXT value and a DNS line to copy. Runs in your browser; nothing is uploaded and no DNS lookups are made.',
  steps: [
    { title: 'Pick SPF or DMARC', body: 'SPF lists the servers allowed to send for your domain. DMARC says what receivers should do with mail that fails, and where to send reports.' },
    { title: 'Fill the fields', body: 'For SPF add the include domains your mail providers give you, plus any IP ranges. For DMARC start with p=none and an address for aggregate reports.' },
    { title: 'Check, then add it in DNS', body: 'Read the findings, then publish the TXT value. SPF goes on your domain. DMARC goes on _dmarc.yourdomain.' },
  ],
  faq: [
    { q: 'How many SPF lookups are allowed?', a: 'Ten. RFC 7208 counts the include, a, mx, ptr and exists mechanisms and the redirect modifier. Over ten, the result is a permerror. Included domains add their own lookups, which this tool cannot see because it does not query DNS.' },
    { q: 'Where does the DMARC record go?', a: 'In a TXT record on _dmarc.yourdomain, for example _dmarc.example.com. RFC 9989, which replaced RFC 7489, keeps that name.' },
    { q: 'What is the difference between none, quarantine and reject?', a: 'none asks receivers to take no action. quarantine asks them to treat failing mail as suspicious. reject asks them to refuse it, ideally during the SMTP exchange.' },
    { q: 'What happened to pct?', a: 'RFC 7489 defined pct as the share of failing mail the policy applies to. RFC 9989 removed it and IANA lists it as historic, so do not count on receivers honoring it. This tool does not add it. If you paste a record that has pct, the checker warns and leaves your text alone. To roll out slowly, start at p=none, then move up one policy at a time. RFC 9989 also defines t=y to ask receivers to apply a policy one level lighter while you test.' },
    { q: 'Can I have two SPF records?', a: 'No. Publish one. RFC 7208 says a domain with more than one SPF record produces a permerror.' },
  ],
  example: {
    intro: 'An SPF record for a domain that sends through two providers and its own server, and a DMARC record that collects reports.',
    inputLabel: 'spf',
    input: 'mx\nip4: 203.0.113.10\ninclude: _spf.google.com\nend with: ~all',
    outputLabel: 'txt value',
    output: 'v=spf1 mx ip4:203.0.113.10 include:_spf.google.com ~all\n\nv=DMARC1; p=quarantine; rua=mailto:dmarc-reports@example.com',
    note: 'Read the aggregate reports before you move from none to quarantine or reject.',
  },
  mistakes: [
    { title: 'More than one SPF record', body: 'Merge them into one. Two records make SPF fail for the whole domain.' },
    { title: 'Going past 10 lookups', body: 'Every include, a, mx, ptr and exists counts, and so does each include inside an include. Swap some for ip4 ranges.' },
    { title: 'Ending with +all', body: '+all lets any server send as you. Use ~all or -all.' },
    { title: 'Jumping to reject on day one', body: 'Start with p=none, read the reports, and raise the policy once your real senders pass.' },
  ],
  sources: [
    { title: 'RFC 7208: Sender Policy Framework (SPF)', url: 'https://www.rfc-editor.org/rfc/rfc7208', about: 'the 10 lookup limit, ptr, terms after all, redirect, the 255 character string limit' },
    { title: 'RFC 9989: DMARC', url: 'https://www.rfc-editor.org/rfc/rfc9989', about: 'the current DMARC specification (May 2026). It obsoletes RFC 7489 and removes the pct tag' },
    { title: 'IANA DMARC tag registry', url: 'https://www.iana.org/assignments/dmarc-parameters/tag.csv', about: 'which tags are active and which, such as pct, ri and rf, are historic' },
  ],
  related: ['robots-txt', 'meta-tag-generator', 'http-status', 'csp-builder'],
};

export default content;
