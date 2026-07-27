const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');

if (isMainThread) {
  const worker = new Worker(__filename);
  const sharedBuffer = new SharedArrayBuffer(4);
  const int32 = new Int32Array(sharedBuffer);
  
  worker.postMessage({ buffer: sharedBuffer, query: 'SELECT 1 as x' });
  
  Atomics.wait(int32, 0, 0); // Block until worker sets to 1
  console.log("Worker finished!");
} else {
  parentPort.on('message', (msg) => {
    setTimeout(() => {
      const int32 = new Int32Array(msg.buffer);
      Atomics.store(int32, 0, 1);
      Atomics.notify(int32, 0, 1);
    }, 1000);
  });
}
