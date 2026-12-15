import { useState } from 'react';
import { FileUp, X } from 'lucide-react';
import { toast } from 'sonner';
import { LinkInput } from './shared';
import { MAX_AUDIO_BYTES, decodeAudio, encodeWav, formatTime, type AudioFacts } from '@/lib/audioTrim';
import { IconButton, downloadFile } from './shared';

export const AUDIO_ACCEPT = 'audio/*,.mp3,.m4a,.wav,.ogg,.oga,.flac,.aac,.opus,.webm';

/** A three-second tone, built in the page, so a tool can be tried without a file. */
export function sampleTone(seconds = 3, sampleRate = 44100, name = 'tone.wav'): File {
  const frames = seconds * sampleRate;
  const samples = new Float32Array(frames);
  for (let i = 0; i < frames; i++) samples[i] = Math.sin((2 * Math.PI * 440 * i) / sampleRate) * 0.25;
  const bytes = encodeWav([samples], sampleRate);
  return new File([bytes as unknown as BlobPart], name, { type: 'audio/wav' });
}

export interface AudioPick {
  file: File;
  buffer: AudioBuffer;
  facts: AudioFacts;
}

/** Every channel of a decoded file, as copies that can be edited. */
export function bufferChannels(buffer: AudioBuffer): Float32Array[] {
  const channels: Float32Array[] = [];
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) channels.push(new Float32Array(buffer.getChannelData(channel)));
  return channels;
}

/** Reads a file the person picked, once, and keeps the decoded samples. */
export function useAudioFile() {
  const [pick, setPick] = useState<AudioPick | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const take = async (file: File) => {
    setBusy(true);
    setError(null);
    try {
      if (file.size > MAX_AUDIO_BYTES) throw new Error('too big');
      const decoded = await decodeAudio(new Uint8Array(await file.arrayBuffer()));
      setPick({
        file,
        buffer: decoded,
        facts: { seconds: decoded.duration, sampleRate: decoded.sampleRate, channels: decoded.numberOfChannels },
      });
    } catch (e) {
      setPick(null);
      setError(
        (e as Error)?.message === 'too big'
          ? `${file.name} is over 100 MB; use a smaller copy or split it first`
          : `${file.name} is not audio this browser can read. WAV, MP3, M4A, OGG and FLAC usually work; a video file does not.`,
      );
    }
    setBusy(false);
  };

  const clear = () => {
    setPick(null);
    setError(null);
  };

  return { pick, error, busy, take, clear, setError };
}

/** The drop target, and the same choice as a button. */
export function AudioDrop({ onPick }: { onPick: (file: File) => void }) {
  return (
    <div className="p-4">
      <div
        onDragOver={(e) => {
          if (![...e.dataTransfer.types].includes('Files')) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
        }}
        onDrop={(e) => {
          e.preventDefault();
          const picked = [...e.dataTransfer.files][0];
          if (picked) onPick(picked);
          else toast.error('Drop an audio file');
        }}
        className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center"
      >
        <FileUp className="size-6 text-muted-foreground" aria-hidden="true" />
        <p className="text-[13.5px]">
          Drop an audio file here, or{' '}
          <label className="cursor-pointer font-medium underline underline-offset-4">
            choose a file
            <input
              type="file"
              accept={AUDIO_ACCEPT}
              className="sr-only"
              aria-label="Choose an audio file"
              onChange={(e) => {
                const picked = e.target.files?.[0];
                e.target.value = '';
                if (picked) onPick(picked);
              }}
            />
          </label>
        </p>
        <p className="font-mono text-[11.5px] text-faint">WAV, MP3, M4A, OGG or FLAC · read on your device</p>
      <div className="mt-3 flex justify-center">
        <LinkInput onFile={onPick} hint="Paste a direct link to an audio file." />
      </div>
      </div>
    </div>
  );
}

/** What the browser made of the file: name, length, rate, channels. */
export function AudioSource({ pick, onClear }: { pick: AudioPick; onClear: () => void }) {
  const { file, facts } = pick;
  return (
    <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="audio-source">
      <span>
        {file.name} · {formatTime(facts.seconds)} · {(facts.sampleRate / 1000).toFixed(1)} kHz ·{' '}
        {facts.channels === 1 ? 'mono' : facts.channels === 2 ? 'stereo' : `${facts.channels} channels`}
      </span>
      <div className="ml-auto flex items-center gap-2">
        <IconButton label="Choose another file" onClick={onClear}>
          <X />
        </IconButton>
      </div>
    </div>
  );
}

/** Saves edited samples as a 16-bit WAV. */
export function saveWav(channels: Float32Array[], sampleRate: number, name: string) {
  const bytes = encodeWav(channels, sampleRate);
  downloadFile(new Blob([bytes as unknown as BlobPart], { type: 'audio/wav' }), name, 'audio/wav');
}

/** "song.mp3" becomes "song-faded.wav". */
export function wavName(source: string, suffix: string): string {
  return `${source.replace(/\.[^.]+$/, '')}${suffix}.wav`;
}
