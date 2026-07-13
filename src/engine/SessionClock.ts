export class SessionClock {
  private pausedAt?: number;
  private pausedTotal = 0;
  private readonly startedAt: number;
  constructor(private now: () => number = () => performance.now()) {
    this.startedAt = this.now();
  }
  pause() {
    if (this.pausedAt === undefined) this.pausedAt = this.now();
  }
  resume() {
    if (this.pausedAt !== undefined) {
      this.pausedTotal += this.now() - this.pausedAt;
      this.pausedAt = undefined;
    }
  }
  time() {
    return (this.pausedAt ?? this.now()) - this.startedAt - this.pausedTotal;
  }
}
