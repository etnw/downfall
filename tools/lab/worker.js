// Worker thread of the lab: runs tasks of the plan it was started with.
import { parentPort, workerData } from 'node:worker_threads';
import { runTask } from './task.js';

const cache = new Map();
parentPort.on('message', (task) => {
  parentPort.postMessage(runTask(workerData, task, cache));
});
