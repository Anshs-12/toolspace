import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Compress a video',
  lede: 'Make a clip smaller without an upload: pick a target, and the page plays the clip and re-records it at a lower bitrate inside your browser. Nothing leaves the device.',
  steps: [
    { title: 'Drop the clip', body: 'MP4, MOV or WebM from your device, up to 200 MB. The page shows its length and its current size.' },
    { title: 'Pick a target', body: 'Smaller is 720p at about 1.5 Mbit/s, Balanced 720p at 3, Sharper 1080p at 6. The clip plays once while it records, so a one-minute clip takes about a minute.' },
    { title: 'Check both sizes, then save', body: 'The result shows the new size next to the old one before you download. If it came out bigger, the original was already efficient and the page tells you so instead of hiding it.' },
  ],
  faq: [
    { q: 'How do I make a video file smaller?', a: 'Drop the clip, pick Smaller, and let it re-record. A 40 MB phone clip usually lands between a third and a half of its size, at 720p and about 1.5 Mbit/s.' },
    { q: 'Why does compressing take as long as the video?', a: 'The browser records the clip as it plays. There is no faster in-tab route without shipping a full video encoder, which is the dependency this site does not take.' },
    { q: 'What actually changes?', a: 'The picture is re-encoded at a lower bitrate, which drops fine detail and motion smoothness. The resolution follows the target, so a 4K clip becomes 720p on the Smaller setting.' },
    { q: 'Can the file get bigger?', a: 'Yes. A clip that was already compressed hard, or one that is mostly still, can come out larger at a fixed bitrate. The page shows the before and after sizes so you can see it before saving.' },
    { q: 'What format comes out?', a: 'WebM, because that is what the browser\'s own recorder writes. It plays in Chrome, Edge, Firefox and most phones. Some older players and apps want MP4, which would need a separate encoder.' },
    { q: 'Is my video uploaded?', a: 'No. It is read from the file you chose, played and recorded in this tab, and never sent anywhere or stored.' },
  ],
  example: {
    intro: 'A 22 KB two-second test clip at the Smaller target.',
    inputLabel: 'the target',
    input: 'Smaller · 720p · 1.5 Mbit/s',
    outputLabel: 'clip-smaller.webm',
    output: 'Re-recorded WebM, with both sizes shown before you save',
    note: 'There is no sample clip: compressing works on your own video, so the drop zone is the start.',
  },
  mistakes: [
    { title: 'Leaving the tab in the background', body: 'Browsers slow a hidden tab, and the recording follows the playback. Keep the tab in front until it finishes.' },
    { title: 'Compressing an already-small clip', body: 'A clip that is already 720p at 1 Mbit/s has nothing left to give. The result may be bigger; keep the original.' },
    { title: 'Expecting MP4', body: 'The output is WebM. If an app insists on MP4, this page cannot produce it without an encoder library.' },
  ],
  sources: [
    { title: 'MediaStream Recording, W3C', url: 'https://www.w3.org/TR/mediastream-recording/', about: 'recording the playing clip at a chosen bitrate' },
    { title: 'WebM project, container and codecs', url: 'https://www.webmproject.org/', about: 'the container the recorder writes' },
  ],
  related: ['trim-video', 'video-to-frames', 'video-to-sticker'],
};

export default content;
