import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Trim a video clip',
  lede: 'Cut a clip down to the part you want and save it, without a video editor or an upload. The clip is played and re-recorded inside your browser, so it never leaves the device.',
  steps: [
    { title: 'Drop the clip', body: 'MP4, MOV or WebM from your device, up to 200 MB. Play it in the page to find the moment you want to keep.' },
    { title: 'Type the two times', body: 'Start and end in seconds, such as 3.5 to 12. Leave the end empty to keep everything to the end of the clip.' },
    { title: 'Record the part you keep', body: 'The page plays that section once and records it, which takes as long as the section itself. Leave the tab open until it finishes, then save the WebM.' },
  ],
  faq: [
    { q: 'How do I cut a video without an editor?', a: 'Drop the clip, type the start and end in seconds, and record. You get a WebM of just that section, ready to download, with no account and no upload.' },
    { q: 'Why does it take as long as the clip?', a: 'The browser records the section as it plays, so a thirty-second trim takes about thirty seconds. There is no faster way to re-encode in a tab without shipping a video encoder.' },
    { q: 'Does trimming lose quality?', a: 'A little. The section is re-recorded rather than cut at the original keyframes, so it is re-encoded to WebM at about 4 Mbit/s. That is smaller than the original and slightly softer; the page says so rather than pretending it is lossless.' },
    { q: 'Why WebM and not MP4?', a: 'The browser\'s own recorder writes WebM. An MP4 would need a separate encoder library, which is the dependency this site does not take. WebM plays in Chrome, Edge, Firefox and most phones; WhatsApp and some older players want MP4.' },
    { q: 'Can I trim without sound?', a: 'The recording takes the clip as the browser plays it, sound included. To drop the audio, mute the tab while it records, or trim it and then use a tool that strips audio.' },
    { q: 'Is my video uploaded?', a: 'No. It is read from the file you chose, played in this tab, recorded in this tab, and never sent anywhere or stored.' },
  ],
  example: {
    intro: 'A two-second test clip, keeping 0.5 s to 1.5 s.',
    inputLabel: 'the range',
    input: 'Start 0.5 · End 1.5',
    outputLabel: 'clip-trimmed.webm',
    output: 'About one second of WebM, re-recorded at roughly 4 Mbit/s',
    note: 'There is no sample clip: a trim comes from your own video, so the drop zone is the start.',
  },
  mistakes: [
    { title: 'Switching tabs while it records', body: 'Browsers slow or pause a background tab, and the recording follows the playback. Keep the tab in front until it finishes.' },
    { title: 'Expecting a frame-exact cut', body: 'This is a re-record, so the cut lands within a frame of the time you typed rather than exactly on it.' },
    { title: 'A very long section', body: 'The whole section plays in real time. Trimming five minutes takes five minutes; trim the parts you need rather than the whole file.' },
  ],
  sources: [
    { title: 'MediaStream Recording, W3C', url: 'https://www.w3.org/TR/mediastream-recording/', about: 'recording the playing clip in the tab' },
    { title: 'HTMLMediaElement.captureStream, W3C', url: 'https://www.w3.org/TR/mediacapture-streams/', about: 'taking the video element\'s stream' },
  ],
  related: ['video-to-sticker', 'video-to-frames', 'trim-audio'],
};

export default content;
