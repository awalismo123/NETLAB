export interface ScheduledWork<T> {
  readonly id: string;
  readonly time: number;
  readonly sequence: number;
  readonly stableKey: string;
  readonly value: T;
}

export class DeterministicEventQueue<T> {
  private readonly items: ScheduledWork<T>[] = [];

  public get size(): number {
    return this.items.length;
  }

  public enqueue(item: ScheduledWork<T>): void {
    this.items.push(item);
  }

  public dequeue(): ScheduledWork<T> | undefined {
    if (this.items.length === 0) {
      return undefined;
    }

    this.items.sort(compareScheduledWork);
    return this.items.shift();
  }

  public clear(): void {
    this.items.length = 0;
  }

  public snapshot(): readonly ScheduledWork<T>[] {
    return [...this.items].sort(compareScheduledWork);
  }
}

function compareScheduledWork<T>(left: ScheduledWork<T>, right: ScheduledWork<T>): number {
  return (
    left.time - right.time ||
    left.sequence - right.sequence ||
    left.stableKey.localeCompare(right.stableKey)
  );
}
