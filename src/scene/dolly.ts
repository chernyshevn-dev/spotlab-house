// Wheel and timed moves share one playhead, including when a CTA interrupts a scrub.
export class Dolly {
  private progress = 0;
  private target = 0;
  private frame = 0;

  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private draw(stage: HTMLElement, p: number) {
    if ((this.progress === 1) !== (p === 1))
      stage.toggleAttribute("data-at-mid", p === 1);
    stage.toggleAttribute("data-moving", p > 0 && p < 1);
    this.progress = p;
    stage.style.setProperty("--progress", String(p));
  }

  scrub(
    stage: HTMLElement,
    event: WheelEvent,
    onChange: (mid: boolean) => void,
  ) {
    const unit =
      event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
    const value = this.target + (event.deltaY * unit) / 1000;
    this.target = Math.min(1, Math.max(0, value));
    if (this.frame) return;

    let last = performance.now();
    const tick = (now: number) => {
      const gap = this.target - this.progress;
      const alpha = 1 - Math.exp(-Math.max(1, now - last) / 85);
      last = now;
      const p =
        Math.abs(gap) < 0.001 ? this.target : this.progress + gap * alpha;
      const wasMid = this.progress === 1;
      this.draw(stage, p);
      if (wasMid !== (p === 1)) onChange(p === 1);
      this.frame = p === this.target ? 0 : requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  move(stage: HTMLElement, mid: boolean, reduced: boolean) {
    this.stop();
    const start = this.progress;
    this.target = mid ? 1 : 0;
    if (reduced) {
      this.draw(stage, this.target);
      return Promise.resolve();
    }
    const portrait = matchMedia(
      "(max-width: 768px) and (orientation: portrait)",
    ).matches;
    let begin: number | undefined;
    return new Promise<void>((resolve) => {
      const tick = (now: number) => {
        begin ??= now;
        const t = Math.min(1, (now - begin) / (portrait ? 1650 : 1500));
        // Quintic smootherstep brings desktop velocity and acceleration to zero at both ends.
        const ease = portrait
          ? t * t * (3 - 2 * t)
          : t * t * t * (10 + t * (6 * t - 15));
        this.draw(stage, start + (this.target - start) * ease);
        if (t < 1) this.frame = requestAnimationFrame(tick);
        else {
          this.frame = 0;
          resolve();
        }
      };
      this.frame = requestAnimationFrame(tick);
    });
  }
}
