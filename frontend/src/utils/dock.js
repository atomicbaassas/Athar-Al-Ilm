// Dock motion: the item under the mouse swells and its neighbours follow. Off on touch and with reduced motion.
// <ol class="dock" v-dock="'hadithShelf'"><li class="dock-item"><span class="dock-grow">…</span></li></ol>
const DOCKS = {
  prayerTimes:   { axis: 'x', push: false, grow: 0.3, reach: 260, from: '50% 100%' },
  hadithShelf:   { axis: 'x', push: true, grow: 0.28, reach: 280, from: '0 100%', shelf: true },
  dashboardMenu: { axis: 'y', push: false, grow: 0.4, reach: 110, from: '50% 50%' },
  subjects:      { axis: 'x', push: true, grow: 0.18, reach: 230, from: '0 100%' },
  libraryCovers: { axis: 'xy', push: true, grow: 0.1, reach: 420, from: '50% 50%' },
  hadithSpines:  { axis: 'y', push: false, grow: 1.6, reach: 170, from: '0 50%', sideways: true },
  trackCards:    { axis: 'x', push: false, grow: 0.17, reach: 420, from: '50% 100%' }
};
class MouseDock {
  // Dock motion. Items near the mouse swell and, where asked, their neighbours ease aside.
  // axis: how distance is measured (x, y or both). push: neighbours move. grow: extra size. reach: how far it spreads, in px.
  dock(name, opt) {
    const all = (this.docks = this.docks || {});
    const d = (all[name] = all[name] || { size: 0, want: 0, x: 0, y: 0, toX: 0, toY: 0, items: [], inside: false });
    const wake = (box, x, y) => {
      if (getComputedStyle(box).getPropertyValue('--dock').trim() === '0') return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (d.box !== box || d.width !== box.offsetWidth || !d.items.length || !d.items[0].el.isConnected) {
        d.box = box;
        d.opt = opt;
        d.width = box.offsetWidth;
        // A sideways item grows away from its row's start edge, which is the right one in Arabic.
        d.mirror = opt.sideways && getComputedStyle(box).direction === 'rtl';
        d.items = Array.from(box.querySelectorAll('.dock-item')).map((el) => {
          const part = el.querySelector('.dock-grow') || el;
          part.style.transformOrigin = d.mirror ? '100% 50%' : opt.from;
          return { el, part, follow: el.querySelector('.dock-follow'), x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
        });
      }
      if (d.size < 0.01) { d.x = x; d.y = y; }
      d.toX = x;
      d.toY = y;
      d.want = 1;
      this.dockRun();
    };
    const rest = () => { d.want = 0; if (d.box) this.dockRun(); };
    return {
      move: (e) => {
        if (!window.matchMedia('(hover: hover)').matches) return;
        const box = e.currentTarget;
        const r = box.getBoundingClientRect();
        const zoom = box.offsetWidth / r.width;
        d.inside = true;
        wake(box, (e.clientX - r.left) * zoom, (e.clientY - r.top) * zoom);
      },
      leave: () => { d.inside = false; rest(); },
      focus: (e) => {
        const el = e.target.closest('.dock-item');
        if (el && e.target.matches(':focus-visible')) wake(e.currentTarget, el.offsetLeft + el.offsetWidth / 2, el.offsetTop + el.offsetHeight / 2);
      },
      blur: () => { if (!d.inside) rest(); }
    };
  }
  stop() {
    cancelAnimationFrame(this.dockRaf);
    this.docks = {};
  }
  dockRun() {
    if (this.dockRaf) return;
    this.dockLast = performance.now();
    const step = (now) => {
      const dt = Math.min(48, Math.max(1, now - this.dockLast));
      this.dockLast = now;
      let busy = false;
      Object.values(this.docks).forEach((d) => {
        if (!d.box || (d.size === 0 && d.want === 0)) return;
        const move = 1 - Math.exp(-dt / 40);
        d.size += (d.want - d.size) * (1 - Math.exp(-dt / 85));
        d.x += (d.toX - d.x) * move;
        d.y += (d.toY - d.y) * move;
        const done = Math.abs(d.want - d.size) < 0.002 && Math.abs(d.toX - d.x) + Math.abs(d.toY - d.y) < 0.3;
        if (done) { d.size = d.want; d.x = d.toX; d.y = d.toY; } else busy = true;
        this.dockPaint(d);
      });
      this.dockRaf = busy ? requestAnimationFrame(step) : 0;
    };
    this.dockRaf = requestAnimationFrame(step);
  }
  dockPaint(d) {
    const { axis, push, reach, shelf, sideways } = d.opt;
    const grow = d.opt.grow * d.size;
    const swell = (far) => (far >= reach ? 0 : grow * Math.pow(Math.cos((Math.PI * far) / (2 * reach)), 2));
    const shift = (far) => grow * (far / 2 + (reach / (2 * Math.PI)) * Math.sin((Math.PI * far) / reach));
    const place = (x) => x + shift(Math.max(-reach, Math.min(reach, x - d.x)));
    const px = (n) => n.toFixed(2) + 'px';
    d.items.forEach((it) => {
      const dx = it.x + it.w / 2 - d.x;
      const dy = it.y + it.h / 2 - d.y;
      let tx = 0;
      let ty = 0;
      let scale = 1;
      if (push && axis === 'x') {
        tx = place(it.x) - it.x;
        scale = (place(it.x + it.w) - it.x - tx) / it.w;
      } else {
        const far = axis === 'x' ? Math.abs(dx) : axis === 'y' ? Math.abs(dy) : Math.hypot(dx, dy);
        scale = 1 + swell(far);
        if (push && far > 0) {
          const out = far < reach ? shift(far) : shift(reach) * Math.max(0, 1 - (far - reach) / (3 * reach));
          tx = (dx / far) * out;
          ty = (dy / far) * out;
        }
      }
      const still = d.size === 0;
      const size = (sideways ? 'scaleX(' : 'scale(') + scale.toFixed(4) + ')';
      if (it.part === it.el) {
        it.el.style.transform = still ? '' : 'translate(' + px(tx) + ', ' + px(ty) + ') ' + size;
      } else {
        if (push) it.el.style.transform = still ? '' : 'translate(' + px(tx) + ', ' + px(ty) + ')';
        it.part.style.transform = still ? '' : size;
        if (it.follow) it.follow.style.transform = still ? '' : 'translateX(' + px((d.mirror ? 1 - scale : scale - 1) * it.part.offsetWidth) + ')';
      }
    });
    if (shelf) {
      d.box.style.setProperty('--grow-l', px(0 - place(0)));
      d.box.style.setProperty('--grow-r', px(place(d.width) - d.width));
    }
  }
}

export const dock = {
  mounted(box, { value }) {
    const motion = new MouseDock();
    const on = motion.dock('box', DOCKS[value]);
    box.classList.add('dock');
    box.addEventListener('mousemove', on.move);
    box.addEventListener('mouseleave', on.leave);
    box.addEventListener('focusin', on.focus);
    box.addEventListener('focusout', on.blur);
    box.stopDock = () => motion.stop();
  },
  unmounted(box) {
    box.stopDock?.();
  },
  getSSRProps: () => ({ class: 'dock' })
};
