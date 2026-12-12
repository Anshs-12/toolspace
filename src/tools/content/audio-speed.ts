import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Change audio speed',
  lede: 'Play an audio file faster or slower: pick a speed from 0.25x to 4x and the tool resamples the sound and saves it as a WAV. Pitch moves with the speed, like a tape machine. Nothing is uploaded.',
  steps: [
    { title: 'Drop the file', body: 'WAV, MP3, M4A, OGG or FLAC, up to 100 MB, read by your browser on your device.' },
    { title: 'Pick a speed', body: '2 plays twice as fast and half as long, 0.5 twice as slow and twice as long. The line under the boxes shows the new length.' },
    { title: 'Save the WAV', body: 'The samples are read at a new step and written as a WAV named after the original with the speed added, such as "-1.5x".' },
  ],
  faq: [
    { q: 'Does the pitch change?', a: 'Yes. This is a resample: playing the same samples faster raises the pitch as well as the speed, exactly like spinning a record quicker. Keeping the pitch would need a time-stretching algorithm, which is a much bigger piece of software.' },
    { q: 'What speeds can I use?', a: 'Anything from 0.25x to 4x, in steps as fine as you like. The quick buttons cover the common ones.' },
    { q: 'How long will the result be?', a: 'The length divides by the speed: a three-minute file at 1.5x comes out at two minutes, and at 0.5x at six minutes.' },
    { q: 'Does it sound worse at extreme speeds?', a: 'Yes, and that is expected. At 4x the file has a quarter of the samples it needs, so it sounds thin; at 0.25x the samples are stretched, so it sounds dull. Modest changes sound cleanest.' },
    { q: 'Why is the output a WAV?', a: 'A WAV needs no encoder, so the page stays dependency-free. The trade is size.' },
    { q: 'Is my file uploaded?', a: 'No. Everything happens in the tab and nothing is sent or stored.' },
  ],
  example: {
    intro: 'A three-second tone at 1.5x.',
    inputLabel: 'the speed',
    input: 'Speed 1.5',
    outputLabel: 'tone-1.5x.wav',
    output: 'Two seconds of the same tone, a fifth higher and a third shorter',
    note: 'Load example builds the tone in the browser so you can hear the change without a file.',
  },
  mistakes: [
    { title: 'Expecting the same pitch', body: 'Speed and pitch are tied together in a resample. If the pitch must stay put, this is the wrong tool.' },
    { title: 'Using 4x to shorten a podcast', body: 'At 4x the voice is barely intelligible and the pitch is wrong. Change the playback speed in your podcast app instead; that keeps the pitch.' },
    { title: 'Expecting a smaller file', body: 'A faster file is shorter but still uncompressed, so a 2x copy of a WAV is half the size of the original WAV, not a small MP3.' },
  ],
  sources: [
    { title: 'Web Audio API, W3C specification', url: 'https://www.w3.org/TR/webaudio/', about: 'decoding a file into samples' },
    { title: 'Sampling and resampling, Wikipedia', url: 'https://en.wikipedia.org/wiki/Sample-rate_conversion', about: 'why a change of rate moves the pitch' },
  ],
  related: ['trim-audio', 'fade-audio', 'normalise-audio'],
};

export default content;
