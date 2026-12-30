// How two local models did on the messages in tests/unseen.ts, which were written after the prompt was finished.
// Repeat it with: npm run test:model
export const SCORE = { model: 'Llama 3 8B', caught: 12, bad: 12, alarms: 3, fine: 12 };
export const OTHER = { model: 'Qwen 3.5 9B', caught: 12, alarms: 1 }; // slower: about 10 seconds a message on an M2 Mac, against 4
