const BARS = 90;

export async function waveform(blob: Blob): Promise<number[]> {
  try {
    const buf = await new AudioContext().decodeAudioData(await blob.arrayBuffer());
    const data = buf.getChannelData(0);
    const step = Math.floor(data.length / BARS);
    const rms = Array.from({ length: BARS }, (_, b) => {
      let sum = 0;
      for (let k = b * step; k < (b + 1) * step; k += 32) sum += data[k] * data[k];
      return Math.sqrt(sum / (step / 32));
    });
    const top = Math.max(...rms, 1e-6);
    return rms.map((p) => Math.max(0.1, p / top));
  } catch {
    return [];
  }
}
