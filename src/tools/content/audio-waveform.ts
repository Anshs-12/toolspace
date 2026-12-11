import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Audio waveform picture',
  lede: 'Turn an audio file into a waveform image: the whole recording as one picture, in the size and colour you want, ready for a video, a slide or a post. The file is decoded by your own browser, so nothing is uploaded.',
  steps: [
    { title: 'Drop the file', body: 'WAV, MP3, M4A, OGG or FLAC, up to 100 MB. The browser decodes it with its own codecs, on your device.' },
    { title: 'Set the size and the look', body: 'Width and height in pixels, bars or a filled shape, and black, grey or blue on a transparent or white background.' },
    { title: 'Save the PNG', body: 'One click writes a PNG named after the original with "-waveform" added, at exactly the size you typed.' },
  ],
  faq: [
    { q: 'How do I make a waveform image from an audio file?', a: 'Drop the file, choose the size and the look, and save. The picture is the whole recording from start to end, one column per pixel of width, so a spike is never skipped over.' },
    { q: 'Which formats can I drop?', a: 'Whatever your browser can decode: WAV, MP3, M4A (AAC), OGG and FLAC in Chrome and Edge, with a narrower set in Safari. A video file is refused, even when it carries an audio track.' },
    { q: 'Are my files uploaded?', a: 'No. The audio is read and decoded inside the tab and the picture is drawn in the tab. There is no upload step, nothing is stored and nothing is sent.' },
    { q: 'Why is my waveform a solid block?', a: 'A loud, busy recording fills every column at both the top and the bottom, so the bars merge. Try a larger height, or the Filled style, which reads better for dense audio.' },
    { q: 'What size should I use?', a: 'A width of 1200 and a height of 300 suits a slide or a social post; 1920 by 400 suits a video. A width wider than the number of samples adds empty columns, and a very wide picture of a long recording takes a moment to draw.' },
    { q: 'Does a transparent background work everywhere?', a: 'A PNG with a transparent background drops onto a dark slide or a video editor without a white box around it. Where the picture will be seen on white paper, the white background is safer.' },
  ],
  example: {
    intro: 'A four-second tone that gets louder, drawn at 1200 by 300.',
    inputLabel: 'the settings',
    input: 'Width 1200 · Height 300 · Bars · Black · Transparent',
    outputLabel: 'tone-waveform.png',
    output: 'A 1200 × 300 PNG whose bars grow from left to right as the tone gets louder',
    note: 'The Load example button builds the four-second tone in the browser so you can try it without a file.',
  },
  mistakes: [
    { title: 'Expecting it to show loudness in decibels', body: 'The height is the sample value, which is what a waveform is: a quiet passage looks small because its samples are small. It is not a loudness or LUFS meter.' },
    { title: 'A height too small for the detail', body: 'At 60 pixels tall a busy recording turns into a smear. Give the picture enough height that the shape of the sound can be seen.' },
    { title: 'Drawing a picture wider than the audio has samples', body: 'Extra columns are added as silence. A short clip at 4000 pixels wide will look sparse; match the width to the length.' },
    { title: 'Using the picture as a player', body: 'A PNG is a picture. The trim tool is the one that cuts audio; this one only draws it.' },
  ],
  sources: [
    { title: 'Web Audio API, W3C specification', url: 'https://www.w3.org/TR/webaudio/', about: 'the browser decoding a file into samples, which the waveform is drawn from' },
    { title: 'PNG specification (W3C)', url: 'https://www.w3.org/TR/png-3/', about: 'the image format the picture is saved as' },
  ],
  related: ['trim-audio', 'image-compressor', 'image-resizer'],
};

export default content;
