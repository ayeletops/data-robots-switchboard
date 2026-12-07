export const SIGNAL_STATES=[
 ['Empty','Dark circle and pixels. No item is offered here.'],
 ['Preparing / backlog','The item is off the board with no response deadline yet. It contributes to Q when it exceeds its own source’s available socket capacity; ordinary preparation for a free socket does not light Q.'],
 ['Calling','The source zone is fixed. Dim color means waiting; bright flashes follow actual instrument hits. The main tile flashes its main beats, and each topic pixel flashes its own accents. Different items run at independent rates and phases.'],
 ['Listening','Hold continuously. The main square stays visible and this item’s alert stops; other items continue.'],
 ['Heard in full','Natural completion while held. The tile clears and this listener receives the heard outcome.'],
 ['Expired / interrupted','Deadline expiry or an early release. The tile clears, the reason stays in the log, and a waiting item from that source may be promoted.'],
 ['Handed over','This listener ended with the item unresolved. The next listener inherits it; the earlier listener is not credited with a later completion.'],
 ['System error','Input or narration failed. Preserved separately from listener misses.'],
];
export const CONTROL_KEYS=[
 ['board','Board','Open the text-free live instrument.'],
 ['manual','Manual','Open the full legend; time keeps running.'],
 ['log','Log','Current listener, earlier listeners, stream total and combined total.'],
 ['sound','Speaker','Enable or mute notification instruments. Holding a tile explicitly starts its headline.'],
 ['stop','Stop (top bar)','Stop all instruments, scheduled auditions and narration immediately. Input and logging continue.'],
 ['reset','New listener','Start the next listener record; preserve every tile, queue position and deadline.'],
 ['mode','LIVE / DEMO','Highlight the active input and switch between live headlines and synthetic demo. Input changes archive the prior stream; connection health remains in Setup.'],
 ['gear','Setup','Choose input, source connections, timing and narrator. Input changes create an archived stream boundary.'],
 ['fullscreen','Fullscreen','Enter or leave fullscreen presentation.'],
];
