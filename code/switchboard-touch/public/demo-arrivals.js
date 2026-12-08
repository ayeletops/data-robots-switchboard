/** Demo intake timing. Item reminder rhythms use a separate, unchanged clock. */
export class DemoArrivalClock {
  constructor(saved = {}, {now = Date.now(), random = Math.random} = {}) {
    this.random = random;
    this.dueAt = Number.isFinite(saved.dueAt) ? saved.dueAt : now + this.between(400, 1400);
    this.remaining = Math.max(0, Math.min(9, Number(saved.remaining) || 0));
    this.clusterSize = Number(saved.clusterSize) || 0;
    this.clusterIndex = Number(saved.clusterIndex) || 0;
    this.serial = Number(saved.serial) || 0;
    this.startCluster = Boolean(saved.startCluster);
    this.phase = saved.phase || 'ordinary';
  }
  between(min, max) { return min + this.random() * (max - min); }
  take(now, cadence = 1800) {
    if (now < this.dueAt) return null;
    const scale = Math.max(.55, Math.min(4.5, Number(cadence) / 1800 || 1));
    let event;
    if (this.startCluster) {
      this.startCluster = false;
      this.clusterSize = 4 + Math.floor(this.random() * 7);
      this.clusterIndex = 0;
      this.remaining = this.clusterSize;
      this.serial++;
    }
    if (this.remaining) {
      event = {kind: 'cluster', id: this.serial, size: this.clusterSize, index: this.clusterIndex++};
      this.remaining--;
    } else event = {kind: 'ordinary'};
    if (this.remaining) {
      this.phase = 'cluster';
      this.dueAt = now + this.between(180, 520) * Math.sqrt(scale);
    } else {
      // Each choice is independent: no fixed quiet/busy cycle and no overdue catch-up burst.
      const choice = this.random();
      const quietChance = event.kind === 'cluster' ? .6 : .2;
      if (choice < quietChance) {
        this.phase = 'quiet';
        this.dueAt = now + this.between(8000, 20000) * Math.sqrt(scale);
      } else if (choice < quietChance + .25) {
        this.phase = 'cluster-gap';
        this.startCluster = true;
        this.dueAt = now + this.between(700, 2500) * scale;
      } else {
        this.phase = 'ordinary';
        this.dueAt = now + this.between(1000, 5000) * scale;
      }
    }
    return event;
  }
  snapshot() {
    const {dueAt, remaining, clusterSize, clusterIndex, serial, startCluster, phase} = this;
    return {dueAt, remaining, clusterSize, clusterIndex, serial, startCluster, phase};
  }
}
