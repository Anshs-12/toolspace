/**
 * Audio: the browser decodes the file with its own codecs (Web Audio), the
 * samples are cut here, and the result is written as a plain WAV. Nothing is
 * uploaded and no library is involved.
 */

/** What the browser made of a file it decoded. */
export interface AudioFacts {
  /** Length in seconds. */
  seconds: number;
  sampleRate: number;
  channels: number;
}

/** The most a page will read in one go: an hour of stereo is already a lot of memory once decoded. */
export const MAX_AUDIO_BYTES = 100 * 1024 * 1024;

/** Decodes with the browser's own codecs. The bytes are copied first: decoding takes the buffer. */
export async function decodeAudio(bytes: Uint8Array): Promise<AudioBuffer> {
  const context = new OfflineAudioContext(1, 1, 44100);
  return context.decodeAudioData(bytes.slice().buffer as ArrayBuffer);
}

/**
 * The samples a trim keeps: start and end in seconds, clamped to the file, and
 * refused when nothing would be left.
 */
export function trimFrames(facts: { seconds: number; sampleRate: number }, start: number, end: number): { start: number; end: number; frames: number } | null {
  const total = Math.max(0, Math.round(facts.seconds * facts.sampleRate));
  const first = Math.min(total, Math.max(0, Math.round((Number.isFinite(start) ? start : 0) * facts.sampleRate)));
  const last = Math.min(total, Math.max(0, Math.round((Number.isFinite(end) ? end : facts.seconds) * facts.sampleRate)));
  if (last - first < 1) return null;
  return { start: first, end: last, frames: last - first };
}

/** A WAV file: 44-byte header, then the samples as 16-bit PCM, channels interleaved. */
export function encodeWav(channels: Float32Array[], sampleRate: number): Uint8Array {
  const count = channels.length;
  const frames = channels[0]?.length ?? 0;
  const bytes = new Uint8Array(44 + frames * count * 2);
  const view = new DataView(bytes.buffer);
  const ascii = (at: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(at + i, text.charCodeAt(i));
  };
  ascii(0, 'RIFF');
  view.setUint32(4, 36 + frames * count * 2, true);
  ascii(8, 'WAVE');
  ascii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, count, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * count * 2, true);
  view.setUint16(32, count * 2, true);
  view.setUint16(34, 16, true);
  ascii(36, 'data');
  view.setUint32(40, frames * count * 2, true);
  let at = 44;
  for (let frame = 0; frame < frames; frame++) {
    for (let channel = 0; channel < count; channel++) {
      const sample = Math.max(-1, Math.min(1, channels[channel]![frame] ?? 0));
      // 16-bit two's complement: -1 is -32768, +1 stops at 32767
      view.setInt16(at, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      at += 2;
    }
  }
  return bytes;
}

/** Reads "1:23.5", "83.5" or "0:00.250" as seconds; null when it is not a time. */
export function parseTime(text: string): number | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const parts = trimmed.split(':');
  if (parts.length > 3) return null;
  let seconds = 0;
  for (const part of parts) {
    if (!/^\d+(\.\d+)?$/.test(part)) return null;
    seconds = seconds * 60 + Number(part);
  }
  return Number.isFinite(seconds) ? seconds : null;
}

/** "1:23.500", for showing a time back to the person who typed it. */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00.000';
  const whole = Math.floor(seconds);
  const minutes = Math.floor(whole / 60);
  const rest = seconds - minutes * 60;
  return `${minutes}:${rest.toFixed(3).padStart(6, '0')}`;
}

/** The bytes a WAV of this length will take. */
export function wavBytes(frames: number, channels: number): number {
  return 44 + frames * channels * 2;
}

/** Cuts a decoded buffer down to the chosen part, keeping every channel. */
export function cutBuffer(buffer: AudioBuffer, start: number, end: number): { channels: Float32Array[]; facts: AudioFacts } | null {
  const facts = { seconds: buffer.duration, sampleRate: buffer.sampleRate, channels: buffer.numberOfChannels };
  const range = trimFrames(facts, start, end);
  if (!range) return null;
  const channels: Float32Array[] = [];
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    channels.push(buffer.getChannelData(channel).slice(range.start, range.end));
  }
  return { channels, facts };
}
