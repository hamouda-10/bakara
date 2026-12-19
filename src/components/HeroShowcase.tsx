import {useEffect, useImperativeHandle, useRef, useState, forwardRef} from 'react';
import {ShoppingBag, Eye} from 'lucide-react';
import type {Product} from '../types';
import {formatEGP} from '../data/products';
import {clamp} from '../data/filmData';

export interface HeroShowcaseHandle {
  updateThread: () => void;
  rebuildThread: () => void;
}

interface HeroShowcaseProps {
  worldProduct: Product;
  cobaltProduct: Product;
  onQuickAdd: (product: Product, size: string) => void;
  onSelectProduct: (product: Product) => void;
}

export const HeroShowcase = forwardRef<HeroShowcaseHandle, HeroShowcaseProps>(
  function HeroShowcase(
    {worldProduct, cobaltProduct, onQuickAdd, onSelectProduct},
    ref
  ) {
    const sectionRef = useRef<HTMLElement>(null);
    const svgRef = useRef<SVGSVGElement>(null);
    const pathRef = useRef<SVGPathElement>(null);
    const worldImgRef = useRef<HTMLImageElement>(null);
    const cobaltImgRef = useRef<HTMLImageElement>(null);
    const pathLengthRef = useRef(0);

    const [worldSize, setWorldSize] = useState('M');
    const [cobaltSize, setCobaltSize] = useState('M');

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    function rebuildThread() {
      const section = sectionRef.current;
      const svg = svgRef.current;
      const path = pathRef.current;
      if (!section || !svg || !path) return;

      const sRect = section.getBoundingClientRect();
      const W = sRect.width;
      const H = sRect.height;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

      const phone =
        window.innerWidth <= 760 || window.innerHeight > window.innerWidth;
      // Rail sits on the left edge in RTL
      const startX = phone ? 16 : Math.max(20, Math.min(48, W * 0.028));
      const strokeW = Math.max(5, W * 0.0065);
      path.setAttribute('stroke-width', String(strokeW));

      const pts: Array<{x: number; y: number}> = [{x: startX, y: 0}];
      [worldImgRef.current, cobaltImgRef.current].forEach((img) => {
        if (!img) return;
        const r = img.getBoundingClientRect();
        pts.push({
          x: r.left - sRect.left + r.width / 2,
          y: r.top - sRect.top + r.height / 2,
        });
      });

      // Gently exit toward bottom right/center to lead into the full store grid
      pts.push({x: phone ? 16 : W * 0.5, y: H});

      let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1];
        const p1 = pts[i];
        const m = (p1.y - p0.y) * 0.55;
        d += ` C ${p0.x.toFixed(1)} ${(p0.y + m).toFixed(1)}, ${p1.x.toFixed(
          1
        )} ${(p1.y - m).toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
      }

      path.setAttribute('d', d);
      const len = path.getTotalLength();
      pathLengthRef.current = len;
      path.style.strokeDasharray = String(len);
      updateThread();
    }

    function updateThread() {
      const section = sectionRef.current;
      const path = pathRef.current;
      if (!section || !path || !pathLengthRef.current) return;
      if (prefersReduced) {
        path.style.strokeDashoffset = '0';
        return;
      }
      const rect = section.getBoundingClientRect();
      const sectionTop = rect.top + window.scrollY;
      const sectionHeight = Math.max(1, rect.height);
      const progress = clamp(
        (window.scrollY + window.innerHeight * 0.72 - sectionTop) /
          sectionHeight,
        0,
        1
      );
      path.style.strokeDashoffset = String(
        pathLengthRef.current * (1 - progress)
      );
    }

    useImperativeHandle(ref, () => ({
      updateThread,
      rebuildThread,
    }));

    useEffect(() => {
      rebuildThread();
      const onResize = () => rebuildThread();
      window.addEventListener('resize', onResize);
      window.addEventListener('load', onResize);
      document.fonts?.ready?.then(rebuildThread);
      const timer = setTimeout(rebuildThread, 400);
      return () => {
        window.removeEventListener('resize', onResize);
        window.removeEventListener('load', onResize);
        clearTimeout(timer);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
      <section ref={sectionRef} id="knits" className="ravel-knits">
        {/* Self-drawing red yarn thread behind hero rows */}
        <svg ref={svgRef} id="yarn" className="ravel-yarn-svg" aria-hidden="true">
          <path
            ref={pathRef}
            fill="none"
            stroke="#c8101a"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <div className="relative z-10 max-w-[1440px] mx-auto">
          <div className="max-w-4xl">
            <h2 className="text-[clamp(44px,7.6vw,136px)] leading-[1.06] text-[#100d0c]">
              بلوفران أيقونيان.
              <br />
              بكرةُ صوفٍ لكلّ قطعة.
            </h2>
            <p className="mt-4 font-sans-ar text-[17px] md:text-[19px] text-[#4a3f3a] max-w-xl leading-relaxed">
              القطع التي ظهرت في الفيلم متاحة الآن للشحن داخل جميع محافظات مصر
              بأسعار شاملة الضريبة وخيارات دفع محلية متنوعة.
            </p>
          </div>

          {/* Row 1: The World */}
          <article id="world" className="ravel-row">
            <div className="ravel-row-media">
              <img
                ref={worldImgRef}
                src={worldProduct.image}
                alt={worldProduct.imageAlt}
                width="1000"
                height="1000"
                loading="lazy"
                referrerPolicy="no-referrer"
                onLoad={rebuildThread}
                onClick={() => onSelectProduct(worldProduct)}
                className="cursor-pointer"
              />
            </div>
            <div className="ravel-row-text">
              <p className="font-sans-ar text-sm font-bold text-[#c8101a] mb-2">
                إصدار الفيلم · صوف ميرينو 100%
              </p>
              <h3 className="text-[clamp(44px,6.2vw,110px)] text-[#100d0c]">
                {worldProduct.name}
              </h3>
              <p className="mt-4 font-sans-ar text-[clamp(17px,1.4vw,22px)] text-[#3a312d] max-w-[26em] leading-relaxed">
                {worldProduct.description}
              </p>

              {/* Price & Installment note */}
              <div className="mt-6 flex flex-wrap items-baseline gap-4">
                <span className="font-sans-ar text-[30px] md:text-[34px] font-extrabold text-[#100d0c] tabular-nums">
                  {formatEGP(worldProduct.priceEGP)}
                </span>
                {worldProduct.oldPriceEGP && (
                  <span className="font-sans-ar text-lg text-[#7a6b63] line-through tabular-nums">
                    {formatEGP(worldProduct.oldPriceEGP)}
                  </span>
                )}
                <span className="font-sans-ar text-sm text-[#4a3f3a]">
                  أو 4 دفعات × {formatEGP(worldProduct.priceEGP / 4)} بدون فوائد
                </span>
              </div>

              {/* Size Picker */}
              <div className="mt-5 flex items-center gap-2">
                <span className="font-sans-ar text-sm font-bold text-[#4a3f3a] ml-2">
                  المقاس:
                </span>
                {worldProduct.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setWorldSize(sz)}
                    className={`min-w-[44px] h-[40px] px-3 rounded-lg font-sans-ar text-sm font-bold cursor-pointer transition-colors ${
                      worldSize === sz
                        ? 'bg-[#100d0c] text-[#ece0d8] border border-[#100d0c]'
                        : 'bg-transparent text-[#100d0c] border border-[#100d0c]/25 hover:border-[#c8101a]'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>

              {/* Actions */}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onQuickAdd(worldProduct, worldSize)}
                  className="btn-ravel"
                >
                  <ShoppingBag className="w-5 h-5" />
                  <span>أضف للسلة</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectProduct(worldProduct)}
                  className="btn-outline-ravel"
                >
                  <Eye className="w-4 h-4" />
                  <span>تفاصيل القطعة</span>
                </button>
              </div>
            </div>
          </article>

          {/* Row 2: The Cobalt */}
          <article id="cobalt" className="ravel-row ravel-row-reverse">
            <div className="ravel-row-media">
              <img
                ref={cobaltImgRef}
                src={cobaltProduct.image}
                alt={cobaltProduct.imageAlt}
                width="1000"
                height="1000"
                loading="lazy"
                referrerPolicy="no-referrer"
                onLoad={rebuildThread}
                onClick={() => onSelectProduct(cobaltProduct)}
                className="cursor-pointer"
              />
            </div>
            <div className="ravel-row-text">
              <p className="font-sans-ar text-sm font-bold text-[#0a2a9c] mb-2">
                الأكثر مبيعاً في مصر · حياكة مضلّعة كثيفة
              </p>
              <h3 className="text-[clamp(44px,6.2vw,110px)] text-[#0a2a9c]">
                {cobaltProduct.name}
              </h3>
              <p className="mt-4 font-sans-ar text-[clamp(17px,1.4vw,22px)] text-[#3a312d] max-w-[26em] leading-relaxed">
                {cobaltProduct.description}
              </p>

              {/* Price & Installment note */}
              <div className="mt-6 flex flex-wrap items-baseline gap-4">
                <span className="font-sans-ar text-[30px] md:text-[34px] font-extrabold text-[#100d0c] tabular-nums">
                  {formatEGP(cobaltProduct.priceEGP)}
                </span>
                {cobaltProduct.oldPriceEGP && (
                  <span className="font-sans-ar text-lg text-[#7a6b63] line-through tabular-nums">
                    {formatEGP(cobaltProduct.oldPriceEGP)}
                  </span>
                )}
                <span className="font-sans-ar text-sm text-[#4a3f3a]">
                  أو 4 دفعات × {formatEGP(cobaltProduct.priceEGP / 4)} بدون فوائد
                </span>
              </div>

              {/* Size Picker */}
              <div className="mt-5 flex items-center gap-2">
                <span className="font-sans-ar text-sm font-bold text-[#4a3f3a] ml-2">
                  المقاس:
                </span>
                {cobaltProduct.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setCobaltSize(sz)}
                    className={`min-w-[44px] h-[40px] px-3 rounded-lg font-sans-ar text-sm font-bold cursor-pointer transition-colors ${
                      cobaltSize === sz
                        ? 'bg-[#0a2a9c] text-white border border-[#0a2a9c]'
                        : 'bg-transparent text-[#100d0c] border border-[#100d0c]/25 hover:border-[#0a2a9c]'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>

              {/* Actions */}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onQuickAdd(cobaltProduct, cobaltSize)}
                  className="btn-ravel"
                >
                  <ShoppingBag className="w-5 h-5" />
                  <span>أضف للسلة</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectProduct(cobaltProduct)}
                  className="btn-outline-ravel"
                >
                  <Eye className="w-4 h-4" />
                  <span>تفاصيل القطعة</span>
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>
    );
  }
);
