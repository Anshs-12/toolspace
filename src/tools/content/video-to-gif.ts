import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Make a GIF from a video',
  lede: 'Turn a few seconds of a clip into a looping GIF: choose the frame rate, the width and the range, and the frames are read and compressed in your browser. Nothing is uploaded.',
  steps: [
    { title: 'Drop the clip', body: 'MP4, MOV or WebM from your device, up to 200 MB. A GIF works best on a few seconds, so pick a short moment.' },
    { title: 'Set the three numbers', body: 'Frames a second (10 is a good balance), the width in pixels (480 keeps a short GIF under a megabyte or two), and the range in seconds.' },
    { title: 'Make it, then save', body: 'The GIF previews with its frame count and size before you download it. If it is too big, lower the width or the frame rate and make it again.' },
  ],
  faq: [
    { q: 'How do I turn a video into a GIF?', a: 'Drop the clip, set the range to the few seconds you want, and make it. The frames are read from the video at the rate you chose and written into a single looping GIF file.' },
    { q: 'Why is a GIF bigger than the video?', a: 'A GIF stores every frame as a full picture with at most 256 colours and no motion compression. Ten seconds of video that is 2 MB can become a 20 MB GIF. Short, small and few frames keeps it sane.' },
    { q: 'What frame rate should I use?', a: 'Ten a second looks smooth for most things and is half the data of twenty. Six is enough for a slideshow-like GIF; fifteen is about the limit of what looks better.' },
    { q: 'Can the GIF have sound?', a: 'No. The GIF format has no audio at all, which is why a GIF is silent everywhere it is posted.' },
    { q: 'How many frames can it make?', a: 'Up to 120, which at ten a second is twelve seconds. Past that the file gets heavy and the tab has to hold every frame at once.' },
    { q: 'Is my video uploaded?', a: 'No. It is read from the file you chose, drawn frame by frame in this tab, and never sent anywhere or stored.' },
  ],
  example: {
    intro: 'A two-second test clip at ten frames a second and 320 px wide.',
    inputLabel: 'the settings',
    input: '10 fps · 320 px · 0 to 2 s',
    outputLabel: 'clip-test.gif',
    output: '20 frames, a looping GIF at 320 by 240, a few hundred kilobytes',
    note: 'There is no sample clip: a GIF comes from your own video, so the drop zone is the start.',
  },
  mistakes: [
    { title: 'A whole minute of video', body: 'A minute at ten frames a second is 600 frames: far past what the page will make, and far past what a GIF should be. Pick the moment.' },
    { title: 'Full resolution', body: 'A 1080p GIF is enormous. 480 px wide is what most chat apps and forums want anyway.' },
    { title: 'Expecting smooth motion', body: 'GIF has no blending between frames and only 256 colours, so gradients band and slow pans judder. That is the format, not the encoder.' },
  ],
  sources: [
    { title: 'GIF89a specification', url: 'https://www.w3.org/Graphics/GIF/spec-gif89a.txt', about: 'the file format this page writes, including its LZW compression' },
    { title: 'HTML canvas element, WHATWG', url: 'https://html.spec.whatwg.org/multipage/canvas.html', about: 'reading each video frame as pixels' },
  ],
  related: ['video-to-frames', 'trim-video', 'video-to-sticker'],
};

export default content;
