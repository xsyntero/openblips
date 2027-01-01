// A separate process for speech recognition: an error in the library ends only this process, and ending it frees the memory.
import path from 'node:path';
import sherpa from 'sherpa-onnx-node';

/** What the process answers: it is ready, it can't work at all, or the text of one piece. */
export interface WorkerAnswer { ready?: true; fatal?: string; id?: number; text?: string; error?: string }
const folder = process.argv[2]!, file = (n: string) => path.join(folder, n), send = (m: WorkerAnswer) => process.parentPort.postMessage(m);
try {
  const recognizer = await sherpa.OfflineRecognizer.createAsync({ featConfig: { sampleRate: 16000, featureDim: 80 }, modelConfig: {
    transducer: { encoder: file('encoder.int8.onnx'), decoder: file('decoder.int8.onnx'), joiner: file('joiner.int8.onnx') }, tokens: file('tokens.txt'), modelType: 'nemo_transducer', numThreads: 4, provider: 'cpu', debug: 0 } });
  process.parentPort.on('message', ({ data: { id, samples } }) => {
    try { const s = recognizer.createStream(); s.acceptWaveform({ samples, sampleRate: 16000 }); recognizer.decode(s); send({ id, text: recognizer.getResult(s).text }); } catch (e) { send({ id, error: (e as Error).message }); }
  });
  send({ ready: true });
} catch (e) { send({ fatal: (e as Error).message.split('\n')[0]! }); }
