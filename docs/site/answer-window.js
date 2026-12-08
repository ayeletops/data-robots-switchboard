export const ANSWER_WINDOWS=[{seconds:10,label:'10 seconds'},{seconds:30,label:'30 seconds'},{seconds:60,label:'1 minute'},{seconds:120,label:'2 minutes'}];
export const DEFAULT_ANSWER_WINDOW_SECONDS=60;
export function normalizeAnswerWindow(value){const seconds=Number(value);return ANSWER_WINDOWS.some(option=>option.seconds===seconds)?seconds:DEFAULT_ANSWER_WINDOW_SECONDS;}
/** Changing response time alone must not archive the stream or create a new listener. */
export function requiresNewStream(previous,next){return ['mode','slots','cadence','sound','voice','loadExisting'].some(key=>previous[key]!==next[key])||JSON.stringify([...(previous.feeds||[])].sort())!==JSON.stringify([...(next.feeds||[])].sort());}
