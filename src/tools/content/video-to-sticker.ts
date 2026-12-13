import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Make a sticker from a video frame',
  lede: 'Pick a short clip from your device, scrub to the frame you want, and save it as a 512 by 512 WebP sticker for WhatsApp. The clip plays from your own machine, so nothing is uploaded.',
  steps: [
    { title: 'Drop the clip', body: 'MP4, MOV or WebM from your device, up to 200 MB. The browser plays it from a blob in this tab; there is no upload step.' },
    { title: 'Find the frame', body: 'Drag the slider or step by a tenth of a second at a time. The square preview on the right updates to the frame under the playhead.' },
    { title: 'Save the sticker', body: 'The middle square of the frame is scaled to 512 by 512 and saved as a WebP named after the clip with "-sticker" added. Your video is untouched.' },
  ],
  faq: [
    { q: 'How do I make a WhatsApp sticker from a video?', a: 'Drop the clip, scrub to the frame, and save. The file that comes out is a 512 by 512 WebP, which is the size WhatsApp wants for a static sticker; import it in WhatsApp through the sticker maker on your phone.' },
    { q: 'Is the sticker animated?', a: 'No. This page takes one frame and saves it as a still sticker. Animated stickers are WebP files with several frames inside, which is a different job and not what this page does.' },
    { q: 'Why is the picture cropped square?', a: 'Stickers are square. The largest square that fits inside your frame is taken from the middle of it, so a wide clip loses its left and right edges. Framing the subject in the centre before you save is the fix.' },
    { q: 'What clip formats work?', a: 'Anything the browser itself can play: usually MP4 with H.264, WebM, and MOV from phones. A codec the browser does not have (some HEVC files) will not open, and the page cannot add one without a large decoder.' },
    { q: 'Can I paste a link to a video instead?', a: 'No. A page cannot reach into YouTube, Instagram or TikTok to grab a frame: the file is on their servers, not yours. This tool works on a clip you already have on the device.' },
    { q: 'Is my video uploaded?', a: 'No. It is read from the file you chose, played from memory in this tab, and never sent anywhere or stored.' },
  ],
  example: {
    intro: 'A two-second phone clip of a friend laughing, frame picked at 1.20 s.',
    inputLabel: 'the clip',
    input: 'laughing.mp4 · 0:02.0',
    outputLabel: 'laughing-sticker.webp',
    output: '512 by 512 WebP, the middle square of the frame at 1.20 s',
    note: 'There is no sample clip: a sticker comes from your own video, so the drop zone is the start.',
  },
  mistakes: [
    { title: 'A dark or blurry frame', body: 'A sticker is small, so a frame that is soft or badly lit on a phone screen will look worse at 512 pixels. Step through a few frames before saving.' },
    { title: 'Expecting the whole clip', body: 'One frame only. If you wanted the movement, that is an animated sticker, which this page does not make.' },
    { title: 'A subject at the edge', body: 'The square comes from the middle of the frame, so a subject near the edge is cut off. Re-shoot with the subject centred, or pick a frame where they are.' },
  ],
  sources: [
    { title: 'WhatsApp stickers, file formats and sizes', url: 'https://github.com/WhatsApp/stickers', about: 'the 512 by 512 WebP static sticker WhatsApp expects' },
    { title: 'HTML video element, WHATWG', url: 'https://html.spec.whatwg.org/multipage/media.html', about: 'playing a clip from a blob in the tab' },
  ],
  related: ['image-to-pdf', 'image-compressor', 'trim-audio'],
};

export default content;
