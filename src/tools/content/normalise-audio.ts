import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Normalise audio volume',
  lede: 'Even out a recording that came out too quiet: the tool finds the loudest sample and lifts the whole file until the peak sits at the level you pick, then saves it as a WAV. Nothing is uploaded.',
  steps: [
    { title: 'Drop the file', body: 'WAV, MP3, M4A, OGG or FLAC, up to 100 MB, decoded by your browser on your device.' },
    { title: 'Pick the peak level', body: 'Loud is -1 dBFS, balanced is -3, cautious is -6, or type any level you like. The line under the boxes says how far the file moves.' },
    { title: 'Save the WAV', body: 'Every sample is scaled by the same gain, so the shape of the sound is unchanged, and the result is written as a WAV with "-normalised" added to the name.' },
  ],
  faq: [
    { q: 'What does normalising do?', a: 'It raises or lowers the whole file by one fixed amount so that its loudest moment lands on the level you chose. Quiet parts get louder by the same amount as loud parts.' },
    { q: 'What is dBFS?', a: 'Decibels relative to full scale. 0 dBFS is the loudest a digital file can hold, and every real level is negative. -1 dBFS leaves a little headroom so nothing clips when the file is played back.' },
    { q: 'Does this make quiet parts as loud as loud parts?', a: 'No. That is compression, which changes the dynamics. Normalising moves the whole file by one gain, so the difference between quiet and loud stays exactly as it was.' },
    { q: 'Why does the level sometimes go down?', a: 'If a file already peaks above your target, normalising has to lower it to reach that target. That is the honest result: the target is where the peak ends up.' },
    { q: 'Why is the output a WAV?', a: 'A WAV needs no encoder in the page. The trade is size, about 10 MB a minute of stereo at 44.1 kHz.' },
    { q: 'Is my file uploaded?', a: 'No. The samples are read, scaled and written inside the tab.' },
  ],
  example: {
    intro: 'A three-second tone peaking at about -12 dBFS, lifted to -1 dBFS.',
    inputLabel: 'the level',
    input: 'Bring the peak to -1 dBFS',
    outputLabel: 'tone-normalised.wav',
    output: 'The same tone, about 11 dB louder, with the loudest sample now at -1 dBFS',
    note: 'Load example builds the tone in the browser so you can watch the gain change.',
  },
  mistakes: [
    { title: 'Expecting a compressor', body: 'Normalising is one gain for the whole file. If the quiet parts still feel quiet, the recording needs compression, not normalising.' },
    { title: 'Chasing 0 dBFS', body: 'A peak right at 0 leaves no room, and lossy playback or a re-encode can push it into clipping. -1 dBFS is the usual safe target.' },
    { title: 'Normalising a silent file', body: 'If every sample is zero there is no peak to lift, so the tool says so instead of multiplying noise.' },
  ],
  sources: [
    { title: 'Web Audio API, W3C specification', url: 'https://www.w3.org/TR/webaudio/', about: 'decoding a file into samples in the browser' },
    { title: 'Audio loudness, ITU-R BS.1770', url: 'https://www.itu.int/rec/R-REC-BS.1770/en', about: 'why peak level and perceived loudness are different measurements' },
  ],
  related: ['fade-audio', 'trim-audio', 'audio-speed'],
};

export default content;
