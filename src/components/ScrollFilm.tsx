import {useEffect, useRef} from 'react';
import {
  FILM_URL,
  FPS,
  STILLS,
  TOTAL_FRAMES,
  clamp,
  easeOutCubic,
  getSkyColor,
  mobilePan,
  mobileZoom,
  scrollToTime,
  seg,
} from '../data/filmData';

interface ScrollFilmProps {
  onNavigate: (hash: string) => void;
  onScrollMetrics?: (data: {s: number; stageHeight: number}) => void;
  onThreadTick?: () => void;
}

interface OverlaySpec {
  id: string;
  inFrom: number;
  inTo: number;
  outFrom: number;
  outTo: number;
}

const OVERLAY_SPECS: OverlaySpec[] = [
  {id: 's0', inFrom: -1, inTo: -0.5, outFrom: 0.3, outTo: 0.55},
  {id: 's1', inFrom: 1.4, inTo: 1.65, outFrom: 2.05, outTo: 2.25},
  {id: 's2', inFrom: 2.85, inTo: 3.1, outFrom: 3.55, outTo: 3.75},
  {id: 's3', inFrom: 4.2, inTo: 4.32, outFrom: 4.55, outTo: 4.68},
  {id: 's4', inFrom: 5.15, inTo: 5.5, outFrom: 9, outTo: 10},
];

export function ScrollFilm({
  onNavigate,
  onScrollMetrics,
  onThreadTick,
}: ScrollFilmProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const railBallRef = useRef<HTMLDivElement>(null);
  const sayRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const ctx = canvas.getContext('2d', {alpha: false});
    if (!ctx) return;

    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const hasRVFC =
      typeof HTMLVideoElement !== 'undefined' &&
      'requestVideoFrameCallback' in HTMLVideoElement.prototype;

    const frames: Array<HTMLImageElement | null> = new Array(TOTAL_FRAMES).fill(
      null
    );
    const isRealFrame = new Uint8Array(TOTAL_FRAMES);
    let dirtyFrame = true;

    // Load exact 5 stills immediately
    STILLS.forEach(({frame, url}) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      img.onload = () => {
        if (!isRealFrame[frame]) {
          frames[frame] = img;
          dirtyFrame = true;
        }
      };
      img.src = url;
    });

    const isPhoneLayout = () =>
      window.innerWidth <= 760 || window.innerHeight > window.innerWidth;

    let stageHeight = stage.clientHeight || window.innerHeight;
    let canvasCssW = window.innerWidth;
    let canvasCssH = stageHeight;
    let canvasW = canvasCssW;
    let canvasH = canvasCssH;
    let railTravel = 0;

    function layout() {
      if (!stage || !canvas || !ctx) return;
      stageHeight = stage.clientHeight || window.innerHeight;
      const phone = isPhoneLayout();
      const dpr = Math.min(window.devicePixelRatio || 1, phone ? 2 : 1.5);
      canvasCssW = stage.clientWidth || window.innerWidth;
      canvasCssH = stageHeight;
      canvasW = Math.round(canvasCssW * dpr);
      canvasH = Math.round(canvasCssH * dpr);
      canvas.width = canvasW;
      canvas.height = canvasH;
      if (railRef.current) {
        railTravel = Math.max(0, railRef.current.clientHeight);
      }
      dirtyFrame = true;
    }

    function getNearestFrame(idx: number): HTMLImageElement | null {
      const target = Math.max(0, Math.min(TOTAL_FRAMES - 1, idx));
      if (frames[target]) return frames[target];
      for (let d = 1; d < TOTAL_FRAMES; d++) {
        if (target - d >= 0 && frames[target - d]) return frames[target - d];
        if (target + d < TOTAL_FRAMES && frames[target + d])
          return frames[target + d];
      }
      return null;
    }

    function drawFrame(sVal: number) {
      if (!ctx) return;
      const phone = isPhoneLayout();
      let frameIdx = 0;
      let filmTime = 0;

      if (prefersReduced) {
        if (sVal < 0.9) frameIdx = 0;
        else if (sVal < 2.5) frameIdx = 121;
        else if (sVal < 4) frameIdx = 183;
        else if (sVal < 5) frameIdx = 264;
        else frameIdx = 360;
        filmTime = frameIdx / FPS;
      } else {
        filmTime = scrollToTime(clamp(sVal / 6, 0, 1) * 6);
        frameIdx = Math.round(filmTime * FPS);
      }

      const img = getNearestFrame(frameIdx);
      const sky = getSkyColor(frameIdx);

      ctx.fillStyle = phone ? sky : '#e0d4ce';
      ctx.fillRect(0, 0, canvasW, canvasH);

      if (!img || !img.naturalWidth) return;

      const iw = img.naturalWidth;
      const ih = img.naturalHeight;

      if (phone) {
        const z = mobileZoom(filmTime);
        const pan = mobilePan(filmTime);
        const a = canvasW / z;
        const h = (a * ih) / iw;
        const x = clamp(canvasW / 2 - pan * a, canvasW - a, 0);
        const y = canvasH - h;
        ctx.drawImage(img, x, y, a, h);

        // Smooth sky gradient over the top 13% of the picture
        const grad = ctx.createLinearGradient(0, y, 0, y + h * 0.13);
        grad.addColorStop(0, sky);
        grad.addColorStop(1, sky + '00');
        ctx.fillStyle = grad;
        ctx.fillRect(0, Math.max(0, y - 1), canvasW, h * 0.13 + 2);
      } else {
        // Cover fit centred
        const scale = Math.max(canvasW / iw, canvasH / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        const dx = (canvasW - dw) / 2;
        const dy = (canvasH - dh) / 2;
        ctx.drawImage(img, dx, dy, dw, dh);
      }
    }

    function updateOverlays(sVal: number) {
      OVERLAY_SPECS.forEach((spec) => {
        const el = sayRefs.current[spec.id];
        if (!el) return;
        const visible = sVal >= spec.inFrom - 0.05 && sVal <= spec.outTo + 0.05;
        el.style.visibility = visible ? 'visible' : 'hidden';
        if (!visible) return;

        const lines = el.querySelectorAll<HTMLElement>('.ln > span');
        lines.forEach((span, n) => {
          const gap = (spec.inTo - spec.inFrom) * 0.18 * n;
          const a = prefersReduced
            ? sVal >= spec.inFrom
              ? 1
              : 0
            : easeOutCubic(seg(sVal, spec.inFrom + gap, spec.inTo + gap));
          const b = prefersReduced
            ? sVal >= spec.outFrom
              ? 1
              : 0
            : seg(sVal, spec.outFrom, spec.outTo);
          const pct = (1 - a - b * b) * 112;
          span.style.transform = `translate3d(0, ${pct.toFixed(2)}%, 0)`;
        });

        const fades = el.querySelectorAll<HTMLElement>('[data-fade="true"]');
        fades.forEach((fadeEl) => {
          const a = prefersReduced
            ? sVal >= spec.inFrom
              ? 1
              : 0
            : easeOutCubic(seg(sVal, spec.inFrom, spec.inTo));
          const b = prefersReduced
            ? sVal >= spec.outFrom
              ? 1
              : 0
            : seg(sVal, spec.outFrom, spec.outTo);
          fadeEl.style.opacity = String(clamp(a * (1 - b), 0, 1));
        });
      });
    }

    // Background video frame extraction engine
    let videoEl: HTMLVideoElement | null = null;
    let videoAborted = false;
    let passes = 0;

    function startVideoExtraction() {
      if (prefersReduced || !hasRVFC) return;
      const phone = isPhoneLayout();
      const capW = phone ? 1120 : 1600;
      const capH = phone ? 630 : 900;
      const offCanvas = document.createElement('canvas');
      offCanvas.width = capW;
      offCanvas.height = capH;
      const offCtx = offCanvas.getContext('2d', {alpha: false});
      if (!offCtx) return;

      const v = document.createElement('video');
      videoEl = v;
      v.muted = true;
      v.playsInline = true;
      v.crossOrigin = 'anonymous';
      v.preload = 'auto';
      v.src = FILM_URL;
      v.style.cssText =
        'position:fixed;top:0;left:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1;';
      document.body.appendChild(v);

      let capturedCount = 0;
      const onFrame = (_now: number, meta: VideoFrameCallbackMetadata) => {
        if (videoAborted) return;
        const idx = Math.max(
          0,
          Math.min(TOTAL_FRAMES - 1, Math.round(meta.mediaTime * FPS))
        );
        if (!isRealFrame[idx]) {
          try {
            offCtx.drawImage(v, 0, 0, capW, capH);
            offCanvas.toBlob(
              (blob) => {
                if (!blob || videoAborted) return;
                const url = URL.createObjectURL(blob);
                const img = new Image();
                img.onload = () => {
                  URL.revokeObjectURL(url);
                  if (videoAborted) return;
                  frames[idx] = img;
                  isRealFrame[idx] = 1;
                  dirtyFrame = true;
                };
                img.onerror = () => URL.revokeObjectURL(url);
                img.src = url;
              },
              'image/jpeg',
              0.86
            );
            capturedCount++;
          } catch {
            // Cross-origin frame extraction guard — stills will stay active
          }
        }
        if (!v.ended && !videoAborted) {
          v.requestVideoFrameCallback(onFrame);
        }
      };

      v.addEventListener('ended', () => {
        if (videoAborted) return;
        passes++;
        if (capturedCount / TOTAL_FRAMES < 0.93 && passes < 2) {
          v.currentTime = 0;
          v.play().catch(() => {});
          v.requestVideoFrameCallback(onFrame);
        } else {
          v.remove();
          videoEl = null;
        }
      });

      const onVisibility = () => {
        if (!videoEl || videoAborted) return;
        if (document.hidden) videoEl.pause();
        else videoEl.play().catch(() => {});
      };
      document.addEventListener('visibilitychange', onVisibility);

      v.play()
        .then(() => {
          if (!videoAborted) v.requestVideoFrameCallback(onFrame);
        })
        .catch(() => {
          // Autoplay blocked — stills remain cleanly visible
          v.remove();
          videoEl = null;
        });

      return () => {
        document.removeEventListener('visibilitychange', onVisibility);
      };
    }

    const cleanupVis = startVideoExtraction();

    layout();
    window.addEventListener('resize', layout);
    window.addEventListener('load', layout);
    document.fonts?.ready?.then(layout);

    // Master animation loop
    let s = window.scrollY / Math.max(1, stageHeight);
    let lastDrawnS = -1;
    let lastTime = performance.now();
    let rafId = 0;

    function tick(now: number) {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const goal = window.scrollY / Math.max(1, stageHeight);
      if (prefersReduced) {
        s = goal;
      } else {
        s += (goal - s) * (1 - Math.exp(-dt / 0.1));
        if (Math.abs(goal - s) < 0.0003) s = goal;
      }

      const changed = Math.abs(s - lastDrawnS) > 0.0001;

      if ((changed || dirtyFrame) && s <= 7.2) {
        drawFrame(s);
        dirtyFrame = false;
      }

      if (changed) {
        lastDrawnS = s;
        updateOverlays(s);

        const p = clamp(s / 6, 0, 1);
        if (railBallRef.current) {
          railBallRef.current.style.transform = `translate3d(0, ${(
            p * railTravel
          ).toFixed(2)}px, 0) rotate(${(p * 900).toFixed(1)}deg)`;
        }
        if (railRef.current) {
          railRef.current.style.opacity = s > 6.3 ? '0' : '1';
        }

        onScrollMetrics?.({s, stageHeight});
      }

      onThreadTick?.();
      rafId = requestAnimationFrame(tick);
    }

    // Initial render
    drawFrame(s);
    updateOverlays(s);
    onScrollMetrics?.({s, stageHeight});
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', layout);
      window.removeEventListener('load', layout);
      videoAborted = true;
      cleanupVis?.();
      if (videoEl) {
        videoEl.pause();
        videoEl.remove();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      {/* Fixed Progress Rail (left edge in RTL) */}
      <div ref={railRef} className="ravel-rail" aria-hidden="true">
        <div ref={railBallRef} className="ravel-rail-ball">
          <svg viewBox="0 0 24 24" width="22" height="22">
            <circle cx="12" cy="12" r="11" fill="#c8101a" />
            <path
              d="M3 10.5c5.5-2.5 12.5-2.5 18 0"
              fill="none"
              stroke="#7d070d"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <path
              d="M2.5 15c6-3 13-3 19 0"
              fill="none"
              stroke="#7d070d"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <path
              d="M6.5 3.5c3 5.5 3 12 0 17"
              fill="none"
              stroke="#7d070d"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <path
              d="M12.5 1.8c3.5 5 3.5 15.4 0 20.4"
              fill="none"
              stroke="#7d070d"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <path
              d="M17.5 4.2c-2.5 5.2-2.5 10.8 0 15.6"
              fill="none"
              stroke="#7d070d"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>

      {/* Pinned 700svh Scroll Film */}
      <div id="top" className="ravel-top">
        <div ref={stageRef} className="ravel-stage">
          <canvas
            ref={canvasRef}
            id="film"
            role="img"
            aria-label="بكرة خيط أحمر تعبر عالماً مصنوعاً من الصوف، ثم تتكشف لتصبح نقشة بلوفر يرتديه أحد ثلاثة أصدقاء يضحكون"
          />

          {/* Overlay s0 — Opening */}
          <div
            ref={(el) => {
              sayRefs.current.s0 = el;
            }}
            id="s0"
            className="ravel-say"
          >
            <div className="say-s0">
              <h1>
                <span className="ln">
                  <span>كل الحكاية تبدأ</span>
                </span>
                <span className="ln">
                  <span>بخيطٍ واحد.</span>
                </span>
              </h1>
              <p className="sub">
                <span className="ln">
                  <span>تريكو صوف طبيعي لأيام الشتاء المفتوحة.</span>
                </span>
              </p>
            </div>
          </div>

          {/* Overlay s1 — Cobalt Beat */}
          <div
            ref={(el) => {
              sayRefs.current.s1 = el;
            }}
            id="s1"
            className="ravel-say"
          >
            <div className="say-s1">
              <h2 className="say-big" style={{color: '#0a2a9c'}}>
                <span className="ln">
                  <span>الكوبالت.</span>
                </span>
              </h2>
              <p className="say-sub">
                <span className="ln">
                  <span>دافئٌ حتى تحت ندى البحر.</span>
                </span>
              </p>
              <a
                href="#cobalt"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('#cobalt');
                }}
                className="more-link"
                data-fade="true"
              >
                اكتشف الكوبالت ←
              </a>
            </div>
          </div>

          {/* Overlay s2 — Butter Beat */}
          <div
            ref={(el) => {
              sayRefs.current.s2 = el;
            }}
            id="s2"
            className="ravel-say"
          >
            <div className="say-s2">
              <h2 className="say-big" style={{color: '#7a4a00'}}>
                <span className="ln">
                  <span>الزبدة.</span>
                </span>
              </h2>
              <p className="say-sub">
                <span className="ln">
                  <span>ناعمٌ لدرجة تستحق السقوط عليه.</span>
                </span>
              </p>
            </div>
          </div>

          {/* Overlay s3 — Wait Reveal */}
          <div
            ref={(el) => {
              sayRefs.current.s3 = el;
            }}
            id="s3"
            className="ravel-say"
          >
            <div className="say-s3">
              <span className="ln">
                <span className="wait-word">لحظة!</span>
              </span>
            </div>
          </div>

          {/* Overlay s4 — End Hold */}
          <div
            ref={(el) => {
              sayRefs.current.s4 = el;
            }}
            id="s4"
            className="ravel-say"
          >
            <div className="say-s4-title">
              <span className="ln">
                <span>خيط</span>
              </span>
              <span className="ln">
                <span>واحد.</span>
              </span>
            </div>
            <p className="say-s4-sub">
              <span className="ln">
                <span>العالم كله،</span>
              </span>
              <span className="ln">
                <span>منسوجٌ في بلوفر واحد.</span>
              </span>
            </p>
            <div className="say-s4-cta" data-fade="true">
              <button
                type="button"
                onClick={() => onNavigate('#world')}
                className="btn-ravel"
              >
                احصل على البلوفر
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
