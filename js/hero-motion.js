/**
 * ============================================================================
 * YN TECHNOLOGY — INTERACTIVE ARCHITECTURAL HEX-CIRCUIT MOTION ENGINE
 * Pure Vanilla JS 60fps HTML5 Canvas inspired by the YN hexagonal circuit logo.
 * Features gentle geometric drift, cursor-reactive circuit traces, live signal
 * pulses, HiDPI scaling, offscreen auto-pause, and reduced-motion support.
 * ============================================================================
 */
(function () {
  function initHeroMotion() {
    const canvas = document.getElementById('heroMotionCanvas');
    const host = document.getElementById('hero');
    if (!canvas || !host) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let nodes = [];
    let hexRings = [];
    let pulses = [];
    let isInView = true;
    let rafId = null;

    const pointer = { x: -9999, y: -9999, active: false };

    function resize() {
      const rect = host.getBoundingClientRect();
      width = Math.max(320, Math.floor(rect.width));
      height = Math.max(420, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedGeometry();
    }

    function seedGeometry() {
      const isCompact = width < 768;
      const nodeCount = isCompact ? 22 : 46;
      nodes = [];

      for (let i = 0; i < nodeCount; i++) {
        const isAccent = i % 4 === 0;
        nodes.push({
          x: Math.random() * width,
          y: Math.random() * height * 0.72,
          vx: (Math.random() - 0.5) * 0.34,
          vy: (Math.random() - 0.5) * 0.28,
          r: isAccent ? 3.2 : 2.1,
          accent: isAccent,
          phase: Math.random() * Math.PI * 2
        });
      }

      // Architectural floating wireframe hexagons echoing the YN logo geometry
      hexRings = [
        {
          x: width * 0.84,
          y: height * 0.22,
          radius: isCompact ? 68 : 118,
          angle: 0.2,
          speed: 0.0014,
          color: 'rgba(245, 106, 0, 0.16)',
          dashed: false
        },
        {
          x: width * 0.84,
          y: height * 0.22,
          radius: isCompact ? 96 : 162,
          angle: 0.8,
          speed: -0.0009,
          color: 'rgba(13, 33, 49, 0.1)',
          dashed: true
        },
        {
          x: width * 0.14,
          y: height * 0.32,
          radius: isCompact ? 54 : 88,
          angle: 1.1,
          speed: 0.0011,
          color: 'rgba(13, 75, 90, 0.11)',
          dashed: true
        }
      ];

      pulses = [];
    }

    function drawHexagon(cx, cy, r, rotation, strokeStyle, dashed) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotation);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      if (dashed) ctx.setLineDash([5, 7]);
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Corner terminal rings matching the YN circuit emblem
      ctx.setLineDash([]);
      for (let i = 0; i < 6; i += 2) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#f6f4ee';
        ctx.fill();
        ctx.strokeStyle = strokeStyle;
        ctx.stroke();
      }
      ctx.restore();
    }

    function maybeSpawnPulse(a, b) {
      if (pulses.length < 10 && Math.random() < 0.004) {
        pulses.push({
          a,
          b,
          t: 0,
          speed: 0.012 + Math.random() * 0.012,
          orange: a.accent || b.accent
        });
      }
    }

    function renderFrame(time) {
      ctx.clearRect(0, 0, width, height);

      // 1. Subtle architectural wireframe hexagons
      hexRings.forEach((h) => {
        if (!prefersReduced) h.angle += h.speed;
        const driftY = prefersReduced ? 0 : Math.sin(time * 0.0006 + h.radius) * 6;
        drawHexagon(h.x, h.y + driftY, h.radius, h.angle, h.color, h.dashed);
      });

      const maxDist = width < 768 ? 115 : 155;
      const pointerDist = 195;

      // 2. Update & draw circuit nodes + hairline connections
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (!prefersReduced) {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < 12 || n.x > width - 12) n.vx *= -1;
          if (n.y < 12 || n.y > height * 0.74) n.vy *= -1;
        }

        // Pairwise subtle circuit traces
        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const dx = n.x - m.x;
          const dy = n.y - m.y;
          const dist = Math.hypot(dx, dy);

          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.18;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.strokeStyle = n.accent || m.accent
              ? `rgba(245, 106, 0, ${alpha.toFixed(3)})`
              : `rgba(13, 33, 49, ${(alpha * 0.85).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.stroke();

            if (!prefersReduced) maybeSpawnPulse(n, m);
          }
        }

        // Cursor-reactive luminous circuit links
        if (pointer.active) {
          const pdx = n.x - pointer.x;
          const pdy = n.y - pointer.y;
          const pdist = Math.hypot(pdx, pdy);
          if (pdist < pointerDist) {
            const alpha = (1 - pdist / pointerDist) * 0.42;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.strokeStyle = `rgba(245, 106, 0, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1.25;
            ctx.stroke();
          }
        }
      }

      // 3. Signal data pulses travelling along active circuit vectors
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.t += p.speed;
        if (p.t >= 1) {
          pulses.splice(i, 1);
          continue;
        }
        const px = p.a.x + (p.b.x - p.a.x) * p.t;
        const py = p.a.y + (p.b.y - p.a.y) * p.t;
        ctx.beginPath();
        ctx.arc(px, py, 2.3, 0, Math.PI * 2);
        ctx.fillStyle = p.orange ? 'rgba(245, 106, 0, 0.85)' : 'rgba(13, 75, 90, 0.78)';
        ctx.fill();
      }

      // 4. Draw terminal circuit rings (hollow core like the YN emblem)
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const pulseScale = prefersReduced ? 1 : 1 + Math.sin(time * 0.002 + n.phase) * 0.14;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * pulseScale, 0, Math.PI * 2);
        ctx.fillStyle = '#f6f4ee';
        ctx.fill();
        ctx.lineWidth = n.accent ? 1.7 : 1.2;
        ctx.strokeStyle = n.accent ? 'rgba(245, 106, 0, 0.72)' : 'rgba(13, 33, 49, 0.34)';
        ctx.stroke();
      }
    }

    function loop(time) {
      if (!isInView) {
        rafId = null;
        return;
      }
      renderFrame(time || 0);
      if (!prefersReduced) {
        rafId = requestAnimationFrame(loop);
      }
    }

    host.addEventListener(
      'mousemove',
      (e) => {
        const rect = host.getBoundingClientRect();
        pointer.x = e.clientX - rect.left;
        pointer.y = e.clientY - rect.top;
        pointer.active = true;
      },
      { passive: true }
    );

    host.addEventListener('mouseleave', () => {
      pointer.active = false;
    });

    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          isInView = entries[0].isIntersecting;
          if (isInView && !rafId) {
            rafId = requestAnimationFrame(loop);
          }
        },
        { threshold: 0.02 }
      );
      obs.observe(host);
    }

    window.addEventListener('resize', resize, { passive: true });
    resize();
    rafId = requestAnimationFrame(loop);
  }

  document.addEventListener('DOMContentLoaded', initHeroMotion);
})();
