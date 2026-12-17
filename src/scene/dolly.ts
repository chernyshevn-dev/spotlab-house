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
    // Keep small reverse deltas even while the hotspots are still active.
    this.target =
      value >= 0.98 && this.progress < 0.98 && event.deltaY > 0
        ? 1
        : Math.min(1, Math.max(0, value));
    if (this.frame) return;

    let last = performance.now();
    const tick = (now: number) => {
      const gap = this.target - this.progress;
      const alpha = 1 - Math.exp(-Math.max(1, now - last) / 85);
      last = now;
      const p =
        Math.abs(gap) < 0.001 ? this.target : this.progress + gap * alpha;
      const wasMid = this.progress >= 0.98;
      this.draw(stage, p);
      if (wasMid !== p >= 0.98) onChange(p >= 0.98);
      this.frame = p === this.target ? 0 : requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  move(stage: HTMLElement, mid: boolean, reduced: boolean) {
    this.stop();
    const start = this.progress;
    this.target = mid ? 1 : 0;
    const begin = performance.now();
    return new Promise<void>((resolve) => {
      const tick = (now: number) => {
        const t = Math.max(
          0,
          Math.min(1, (now - begin) / (reduced ? 200 : 900)),
        );
        // Invert the x coordinate of cubic-bezier(.22,1,.36,1).
        let lo = 0,
          hi = 1;
        for (let i = 0; i < 16; i++) {
          const u = (lo + hi) / 2;
          if (3 * u * (1 - u) * (0.22 * (1 - u) + 0.36 * u) + u ** 3 < t)
            lo = u;
          else hi = u;
        }
        const ease = reduced || t === 1 ? t : 1 - (1 - hi) ** 3;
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
