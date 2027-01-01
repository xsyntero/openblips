// A library without its own types: only what the app uses from it.
declare module 'sherpa-onnx-node' {
  interface Stream { acceptWaveform(sound: { samples: Float32Array; sampleRate: number }): void }
  class OfflineRecognizer { static createAsync(config: object): Promise<OfflineRecognizer>; createStream(): Stream; decode(s: Stream): void; getResult(s: Stream): { text: string } }
  const sherpa: { OfflineRecognizer: typeof OfflineRecognizer }; export default sherpa;
}
