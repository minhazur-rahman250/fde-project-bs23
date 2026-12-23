type Release = () => void;

/** Lets a few run at once; the rest wait in line, but not longer than the given time. */
export class Semaphore {
  private readonly waiting: (() => void)[] = [];

  constructor(
    private free: number,
    private readonly maxWaitMs: number,
  ) {}

  /** A function that gives the place back, or null when the wait was too long. */
  acquire(): Promise<Release | null> {
    if (this.free > 0) {
      this.free--;
      return Promise.resolve(this.releaseOnce());
    }
    return new Promise((resolve) => {
      const enter = () => {
        clearTimeout(timer);
        resolve(this.releaseOnce());
      };
      const timer = setTimeout(() => {
        this.waiting.splice(this.waiting.indexOf(enter), 1);
        resolve(null);
      }, this.maxWaitMs);
      this.waiting.push(enter);
    });
  }

  private releaseOnce(): Release {
    let released = false;
    return () => {
      if (released) return;
      released = true;
      const next = this.waiting.shift();
      if (next) next();
      else this.free++;
    };
  }
}
