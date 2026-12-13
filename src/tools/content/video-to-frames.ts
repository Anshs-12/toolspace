import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Extract frames from a video',
  lede: 'Pull still frames out of a clip at the interval you choose and save them as PNGs at the video\'s own resolution. The clip is read in your browser, so nothing is uploaded.',
  steps: [
    { title: 'Drop the clip', body: 'MP4, MOV or WebM from your device, up to 200 MB. The browser plays it from a blob in this tab; there is no upload step.' },
    { title: 'Choose the spacing', body: 'Seconds between frames: 1 gives one frame a second, 0.5 gives two. Up to 60 frames at a time, which keeps a long clip from filling memory.' },
    { title: 'Save the ones you want', body: 'Every frame appears with its timestamp and size, and its own Save PNG button. Files are named after the clip with the time added, such as clip-1.50s.png.' },
  ],
  faq: [
    { q: 'How do I get a still image from a video?', a: 'Drop the clip, set the spacing so the frame you want is in the set, extract, and save that frame. A two-minute clip at one frame a second gives 60 stills to choose from.' },
    { q: 'Do the frames keep the original resolution?', a: 'Yes. Each frame is drawn at the video\'s own width and height and saved as PNG, so a 1080p clip gives 1920 by 1080 frames with no scaling and no JPEG artefacts.' },
    { q: 'Why is there a limit of 60 frames?', a: 'Each frame is held as an image in the tab until you save or leave the page. Sixty 1080p PNGs is already a lot of memory; extract in batches if you need more.' },
    { q: 'Can I get one specific frame, not a whole set?', a: 'Set the spacing so the set lands near the moment you want, or use the sticker page, which steps a tenth of a second at a time and saves the frame you are looking at.' },
    { q: 'What if a frame comes out black?', a: 'Some clips start with a black frame or a fade, and a clip whose codec the browser cannot decode will not play at all. Step the spacing past the fade and extract again.' },
    { q: 'Is my video uploaded?', a: 'No. It is read from the file you chose, played from memory in this tab, and never sent anywhere or stored.' },
  ],
  example: {
    intro: 'A two-second test clip at one frame a second.',
    inputLabel: 'the settings',
    input: 'clip-test.webm · 2.00 s · every 1 s',
    outputLabel: '2 frames',
    output: '0.00 s and 1.00 s, at 320 by 240, each saved as a PNG',
    note: 'There is no sample clip: a frame comes from your own video, so the drop zone is the start.',
  },
  mistakes: [
    { title: 'Expecting every frame', body: 'This takes frames at an interval, not all 30 a second. A clip shot at 30 fps has 1800 frames a minute, which is not something to hold in a tab.' },
    { title: 'A spacing smaller than the clip needs', body: 'A tenth of a second on a ten-minute clip would be 6000 frames. The page stops at 60 and takes the first 60, so use a longer spacing for long clips.' },
    { title: 'Watching the browser block the saves', body: 'Saving many files at once makes browsers ask for permission per file. Save the frames you actually want rather than all 60.' },
  ],
  sources: [
    { title: 'HTML video element, WHATWG', url: 'https://html.spec.whatwg.org/multipage/media.html', about: 'seeking a clip to an exact time' },
    { title: 'HTML canvas element, WHATWG', url: 'https://html.spec.whatwg.org/multipage/canvas.html', about: 'drawing a video frame and exporting it as PNG' },
  ],
  related: ['video-to-sticker', 'pdf-to-image', 'image-resizer'],
};

export default content;
