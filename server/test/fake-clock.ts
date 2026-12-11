import type { Clock } from '../src/common/clock/clock.js';

export class FakeClock implements Clock {
  constructor(private current: Date) {}

  now() {
    return new Date(this.current);
  }

  set(time: Date) {
    this.current = new Date(time);
  }
}
