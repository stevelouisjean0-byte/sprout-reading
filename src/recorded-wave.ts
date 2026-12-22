// The web player needs a complete media file for each selection. A mono PCM
// slice preserves the exact boundaries without a network seek or re-encoding
// with a lossy codec. All bundled narration and prompt tracks are mono.
export function recordedWave(samples: Float32Array, rate: number): ArrayBuffer {
  const bytes = samples.length * 2;
  const file = new ArrayBuffer(44 + bytes);
  const view = new DataView(file);
  const label = (at: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(at + i, value.charCodeAt(i));
  };
  label(0, 'RIFF');
  view.setUint32(4, 36 + bytes, true);
  label(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  label(36, 'data');
  view.setUint32(40, bytes, true);
  // Fade only the very edges to avoid clicks when seeking to a word.
  const edge = Math.max(1, Math.round(rate * .004));
  for (let i = 0; i < samples.length; i++) {
    const gain = Math.min(1, i / edge, (samples.length - i - 1) / edge);
    const sample = Math.max(-1, Math.min(1, samples[i] * gain));
    view.setInt16(44 + i * 2, Math.round(sample * 32767), true);
  }
  return file;
}
