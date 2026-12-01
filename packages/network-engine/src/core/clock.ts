export interface VirtualClockSnapshot {
  readonly time: number;
}

export class VirtualClock {
  private currentTime = 0;

  public now(): number {
    return this.currentTime;
  }

  public advanceTo(time: number): void {
    if (!Number.isSafeInteger(time) || time < this.currentTime) {
      throw new Error("Virtual time must advance monotonically by safe integer steps.");
    }

    this.currentTime = time;
  }

  public snapshot(): VirtualClockSnapshot {
    return { time: this.currentTime };
  }

  public reset(): void {
    this.currentTime = 0;
  }
}
