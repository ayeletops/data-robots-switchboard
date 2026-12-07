/** Pure, serializable interaction state. Times are milliseconds on the caller's clock. */
                                                      
                                                   
                                                                                                                         
                                                                                                      

                                  
                     
                     
                 
               
                   
                 
                       
               
                        
                  
 

                                       
                     
                                
 

                                                           
             
                   
                     
                    
                         
                           
                           
                            
                                   
                         
                        
                        
                                    
 

                                                                                                                                                                                                                                   
                               
             
                  
             
                  
                  
 

                                
                      
                    
 

                          
                   
             
                    
                    
                         
                          
                        
                            
                         
 

const STATUSES               = ["processing", "queued", "pending", "playing", "caught", "interrupted", "missed", "error"];
const SOURCES               = ["rss", "push", "simulated"];

function validTime(now        )         {
  if (!Number.isFinite(now) || now < 0) throw new Error("A finite, nonnegative timestamp is required.");
  return now;
}

function time(session         , now        )         {
  return Math.max(validTime(now), session.updatedAt);
}

function copy(session         )          {
  return { ...session, config: { ...session.config }, items: session.items.map(item => ({ ...item, revisions: [...item.revisions] })), events: [...session.events] };
}

function event(session         , type           , at        , itemId         , reason         )       {
  session.events.push({ id: session.events.length + 1, type, at, ...(itemId ? { itemId } : {}), ...(reason ? { reason } : {}) });
  session.updatedAt = at;
}

function rawCopy(raw                 )                  {
  if (!raw || typeof raw.externalId !== "string" || !raw.externalId || !SOURCES.includes(raw.source) || typeof raw.outlet !== "string" || !raw.outlet || typeof raw.text !== "string" || !raw.text.trim() || typeof raw.category !== "string" || !raw.category) {
    throw new Error("Notification requires externalId, source, outlet, text, and category.");
  }
  if (raw.ringLevel && !["soft", "medium", "loud"].includes(raw.ringLevel)) throw new Error("Invalid ring level.");
  // Detach source payloads from the collector's mutable objects.
  return JSON.parse(JSON.stringify(raw))                   ;
}

export function createSession(now        , config                         = {})          {
  validTime(now);
  const settings = { socketCount: 20, waitingMs: 25_000, ...config };
  if (!Number.isInteger(settings.socketCount) || settings.socketCount < 1 || settings.socketCount > 64 || !Number.isFinite(settings.waitingMs) || settings.waitingMs <= 0) throw new Error("Invalid session configuration.");
  return {
    schemaVersion: 1, id: `session-${now.toString(36)}`, startedAt: now, updatedAt: now, endedAt: null,
    activeId: null, config: settings, items: [], events: [{ id: 1, type: "session-started", at: now }],
  };
}

/** A revision is archived without changing the text already scheduled for narration. */
export function ingest(session         , notification                 , now        )          {
  if (session.endedAt !== null) return session;
  const raw = rawCopy(notification);
  const at = time(session, now);
  const dedupKey = JSON.stringify([raw.source, raw.outlet, raw.externalId]);
  const prior = session.items.find(item => item.dedupKey === dedupKey);
  if (prior) {
    const last = prior.revisions.at(-1)?.notification ?? prior;
    if (last.text === raw.text && last.title === raw.title && last.category === raw.category && last.url === raw.url && last.publishedAt === raw.publishedAt) return session;
    const next = copy(session);
    next.items.find(item => item.id === prior.id) .revisions.push({ capturedAt: at, notification: raw });
    event(next, "revision", at, prior.id, "Source revision archived; initial narration text retained.");
    return next;
  }
  const next = copy(session);
  const item                   = {
    ...raw, id: `${session.id}-item-${session.items.length + 1}`, dedupKey, status: "processing", arrivedAt: at,
    readyAt: null, offeredAt: null, expiresAt: null, selectedAt: null, playbackStartedAt: null, endedAt: null,
    socket: null, reason: null, revisions: [],
  };
  next.items.push(item);
  event(next, "arrival", at, item.id);
  return next;
}

/** Mutates only a freshly copied session, never a caller's existing snapshot. */
function offerOldest(session         , at        )         {
  const occupied = new Set(session.items.filter(item => item.status === "pending" || item.status === "playing").map(item => item.socket));
  const available = Array.from({ length: session.config.socketCount }, (_, index) => index).filter(index => !occupied.has(index));
  const queued = session.items.map((item, index) => ({ item, index })).filter(({ item }) => item.status === "queued")
    .sort((a, b) => a.item.arrivedAt - b.item.arrivedAt || a.index - b.index);
  let offered = 0;
  for (const { item } of queued) {
    if (offered >= available.length) break;
    item.status = "pending";
    item.socket = available[offered++];
    item.offeredAt = at;
    item.expiresAt = at + session.config.waitingMs;
    event(session, "offered", at, item.id, "oldest-ready-arrival");
  }
  return offered;
}

function expirePending(session         , at        )         {
  let expired = 0;
  for (const item of session.items) {
    if (item.status !== "pending" || item.expiresAt === null || item.expiresAt > at) continue;
    item.status = "missed";
    item.reason = "response-window-ended";
    // Preserve the real deadline even if the browser's timer callback was late.
    item.endedAt = item.expiresAt;
    event(session, "missed", at, item.id, "response-window-ended");
    expired++;
  }
  return expired;
}

/** Audio readiness enters the FIFO backlog; the answer window starts on offer. */
export function audioReady(session         , itemId        , now        )          {
  if (session.endedAt !== null) return session;
  const item = session.items.find(item => item.id === itemId);
  if (!item || item.status !== "processing") return tick(session, now);
  const at = time(session, now);
  const next = copy(session);
  expirePending(next, at);
  const target = next.items.find(item => item.id === itemId) ;
  target.readyAt = at;
  target.status = "queued";
  event(next, "audio-ready", at, itemId);
  offerOldest(next, at);
  if (target.status === "queued") event(next, "queued", at, itemId, "waiting-for-socket");
  return next;
}

/** Infrastructure failure is not a visitor miss. */
export function audioError(session         , itemId        , message        , now        )          {
  if (session.endedAt !== null) return session;
  const item = session.items.find(item => item.id === itemId);
  if (!item || !["processing", "queued", "pending", "playing"].includes(item.status)) return session;
  const next = copy(session);
  const at = time(session, now);
  const target = next.items.find(item => item.id === itemId) ;
  target.status = "error";
  target.reason = message || "Audio unavailable.";
  target.endedAt = at;
  if (next.activeId === itemId) next.activeId = null;
  event(next, "error", at, itemId, target.reason);
  offerOldest(next, at);
  return next;
}

export function tick(session         , now        )          {
  if (session.endedAt !== null) return session;
  const at = time(session, now);
  const expired = session.items.filter(item => item.status === "pending" && item.expiresAt !== null && item.expiresAt <= at);
  const occupied = session.items.filter(item => item.status === "pending" || item.status === "playing").length;
  const canOffer = occupied < session.config.socketCount && session.items.some(item => item.status === "queued");
  if (!expired.length && !canOffer) return session;
  const next = copy(session);
  expirePending(next, at);
  offerOldest(next, at);
  return next;
}

function interruptActive(session         , at        , reason        )       {
  const active = session.items.find(item => item.id === session.activeId && item.status === "playing");
  if (active) {
    active.status = "interrupted";
    active.endedAt = at;
    active.reason = reason;
    event(session, "interrupted", at, active.id, reason);
  }
  session.activeId = null;
}

export function connect(session         , socket        , now        )          {
  if (session.endedAt !== null || !Number.isInteger(socket) || socket < 0 || socket >= session.config.socketCount) return session;
  // Capture the clicked identity before tick expires/reuses a socket. A stale
  // click must not connect a different newly offered headline at that position.
  const clickedId = session.items.find(item => item.socket === socket && item.status === "pending")?.id;
  const current = tick(session, now);
  const target = current.items.find(item => item.id === clickedId && item.status === "pending");
  if (!target) return current;
  const at = time(current, now);
  const next = copy(current);
  interruptActive(next, at, "switched-socket");
  const item = next.items.find(item => item.id === target.id) ;
  item.status = "playing";
  item.selectedAt = at;
  next.activeId = item.id;
  event(next, "selected", at, item.id);
  offerOldest(next, at);
  return next;
}

export function playbackStarted(session         , itemId        , now        )          {
  if (session.endedAt !== null || session.activeId !== itemId) return session;
  const item = session.items.find(item => item.id === itemId);
  if (!item || item.status !== "playing" || item.playbackStartedAt !== null) return session;
  const next = copy(session);
  const at = time(session, now);
  next.items.find(item => item.id === itemId) .playbackStartedAt = at;
  event(next, "playback-started", at, itemId);
  return next;
}

/** Call from successful audio 'ended', never from a duration estimate. */
export function finish(session         , itemId        , now        )          {
  if (session.endedAt !== null || session.activeId !== itemId) return session;
  const item = session.items.find(item => item.id === itemId);
  if (!item || item.status !== "playing" || item.playbackStartedAt === null) return session;
  const next = copy(session);
  const at = time(session, now);
  const target = next.items.find(item => item.id === itemId) ;
  target.status = "caught";
  target.endedAt = at;
  next.activeId = null;
  event(next, "caught", at, itemId, "playback-completed");
  offerOldest(next, at);
  return next;
}

export function disconnect(session         , now        )          {
  if (session.endedAt !== null || session.activeId === null) return session;
  const next = copy(session);
  const at = time(session, now);
  interruptActive(next, at, "unplugged");
  offerOldest(next, at);
  return next;
}

export function endSession(session         , now        )          {
  if (session.endedAt !== null) return session;
  const next = copy(session);
  const at = time(next, now);
  // Honor deadlines already passed, but do not offer a new item while closing.
  expirePending(next, at);
  interruptActive(next, at, "session-ended");
  next.endedAt = at;
  event(next, "session-ended", at);
  return next;
}

/** Reopening is not audio completion. The page may continue an unfinished session. */
export function restoreSession(snapshot                  , now        )          {
  validTime(now);
  const parsed = typeof snapshot === "string" ? JSON.parse(snapshot) : snapshot;
  if (!parsed || typeof parsed !== "object") throw new Error("Invalid session snapshot.");
  const s = parsed           ;
  if (s.schemaVersion !== 1 || typeof s.id !== "string" || !Number.isFinite(s.startedAt) || !Number.isFinite(s.updatedAt) || !Array.isArray(s.items) || !Array.isArray(s.events) || !s.config || !Number.isInteger(s.config.socketCount) || s.config.socketCount < 1 || s.config.socketCount > 64 || !Number.isFinite(s.config.waitingMs) || s.config.waitingMs <= 0 || !(s.endedAt === null || Number.isFinite(s.endedAt)) || !(s.activeId === null || typeof s.activeId === "string")) throw new Error("Unsupported or damaged session snapshot.");
  const ids = new Set        ();
  const sockets = new Set        ();
  for (const item of s.items) {
    if (!item || typeof item.id !== "string" || ids.has(item.id) || !STATUSES.includes(item.status) || typeof item.dedupKey !== "string" || !Array.isArray(item.revisions) || !Number.isFinite(item.arrivedAt)) throw new Error("Invalid notification in snapshot.");
    rawCopy(item);
    ids.add(item.id);
    if (["pending", "playing"].includes(item.status)) {
      if (!Number.isInteger(item.socket) || item.socket  < 0 || item.socket  >= s.config.socketCount || sockets.has(item.socket ) || !Number.isFinite(item.expiresAt) || !Number.isFinite(item.readyAt)) throw new Error("Invalid socket state in snapshot.");
      sockets.add(item.socket );
    }
    if (item.status === "queued" && (item.socket !== null || item.expiresAt !== null || !Number.isFinite(item.readyAt) || (item.offeredAt !== undefined && item.offeredAt !== null))) throw new Error("Invalid queued state in snapshot.");
    if (item.offeredAt !== undefined && item.offeredAt !== null && !Number.isFinite(item.offeredAt)) throw new Error("Invalid offer time in snapshot.");
  }
  if (s.items.filter(item => item.status === "playing").length > 1 || (s.activeId !== null && !s.items.some(item => item.id === s.activeId && item.status === "playing"))) throw new Error("Invalid active selection in snapshot.");
  if (s.items.some(item => item.status === "playing" && item.id !== s.activeId)) throw new Error("Invalid active selection in snapshot.");
  if (s.events.some((e, index) => !e || e.id !== index + 1 || typeof e.type !== "string" || !Number.isFinite(e.at))) throw new Error("Invalid event history in snapshot.");
  const next = JSON.parse(JSON.stringify(s))           ;
  // Older schema-1 snapshots predate the backlog. Their ready item was offered
  // immediately, so its previous readyAt also describes its offer time.
  for (const item of next.items) {
    if (item.offeredAt === undefined) item.offeredAt = item.socket !== null && item.readyAt !== null ? item.readyAt : null;
  }
  if (next.endedAt !== null) return next;
  const at = time(next, now);
  interruptActive(next, at, "page-reloaded");
  // Processing may have been interrupted by page reload. The caller may retry
  // those items; leave them visibly processing rather than recording a miss.
  event(next, "session-restored", at);
  return tick(next, at);
}

export function counts(session         ) {
  const result = { total: session.items.length, arrived: session.items.length, processing: 0, queued: 0, pending: 0, playing: 0, caught: 0, interrupted: 0, missed: 0, errors: 0 };
  for (const item of session.items) {
    if (item.status === "error") result.errors++;
    else result[item.status]++;
  }
  return result;
}

/** The archive retains raw inputs, revisions, all states, and the event history. */
export function exportSession(session         )         {
  return JSON.stringify(session, null, 2);
}

export function exportCsv(session         )         {
  const columns = ["id", "source", "outlet", "externalId", "category", "text", "publishedAt", "arrivedAt", "readyAt", "offeredAt", "selectedAt", "playbackStartedAt", "endedAt", "status", "reason", "socket", "url"]         ;
  const quote = (value         ) => {
    const text = value === null || value === undefined ? "" : String(value);
    // Prevent spreadsheet formula interpretation while keeping JSON exact.
    return `"${text.replace(/^[=+@\-\t\r]/, "'$&").replace(/"/g, '""')}"`;
  };
  return "\uFEFF" + [columns.join(","), ...session.items.map(item => columns.map(column => quote(item[column])).join(","))].join("\r\n");
}
