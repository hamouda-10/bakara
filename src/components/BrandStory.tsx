import {ShieldCheck, Truck, CreditCard, RefreshCw} from 'lucide-react';

interface BrandStoryProps {
  onNavigate: (hash: string) => void;
  onOpenOrders: () => void;
}

export function BrandStory({onNavigate, onOpenOrders}: BrandStoryProps) {
  return (
    <footer className="bg-[#100d0c] text-[#ece0d8] pt-16 md:pt-24 pb-12 px-[var(--pad)]">
      <div className="max-w-[1440px] mx-auto">
        {/* Local Payment & Service Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-14 border-b border-[#ece0d8]/12">
          <div className="flex items-start gap-3.5">
            <CreditCard className="w-6 h-6 text-[#c8101a] shrink-0 mt-1" />
            <div>
              <h3 className="text-[24px] text-[#ece0d8]">دفع محلي مرن</h3>
              <p className="mt-1 font-sans-ar text-sm text-[#c7b7ad] leading-relaxed">
                إنستاباي، فودافون كاش، أورانج كاش، بطاقات ميزة والبنوك، والدفع
                عند الاستلام، وتقسيط بدون فوائد.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <Truck className="w-6 h-6 text-[#c8101a] shrink-0 mt-1" />
            <div>
              <h3 className="text-[24px] text-[#ece0d8]">شحن لكل مصر</h3>
              <p className="mt-1 font-sans-ar text-sm text-[#c7b7ad] leading-relaxed">
                توصيل خلال 1–2 يوم للقاهرة والجيزة والإسكندرية، وشحن مجاني
                للطلبات فوق 4,000 ج.م.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <RefreshCw className="w-6 h-6 text-[#c8101a] shrink-0 mt-1" />
            <div>
              <h3 className="text-[24px] text-[#ece0d8]">استبدال خلال 14 يوماً</h3>
              <p className="mt-1 font-sans-ar text-sm text-[#c7b7ad] leading-relaxed">
                معاينة القطعة عند الاستلام وتبديل مجاني للمقاس خلال أسبوعين من
                وصول الطلب.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <ShieldCheck className="w-6 h-6 text-[#c8101a] shrink-0 mt-1" />
            <div>
              <h3 className="text-[24px] text-[#ece0d8]">صوف طبيعي أصلي</h3>
              <p className="mt-1 font-sans-ar text-sm text-[#c7b7ad] leading-relaxed">
                منسوجات عالية الكثافة مصممة لتدوم شتاءً بعد شتاء بنفس الدفء
                والنعومة.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Brand Row */}
        <div className="pt-10 flex flex-col md:flex-row md:items-end justify-between gap-8">
          <div>
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('#top');
              }}
              className="font-ruqaa text-[54px] md:text-[68px] font-bold leading-none text-[#ece0d8] no-underline hover:text-[#c8101a] transition-colors"
            >
              راڤل
            </a>
            <p className="mt-3 font-sans-ar text-sm text-[#b9a99e] max-w-md">
              دار تريكو ومنسوجات شتوية منسوجة بشغف من خيطٍ واحد. كود خصم
              الافتتاح: <strong className="text-[#ece0d8] tabular-nums">RAVEL10</strong>{' '}
              (خصم 10% عند الدفع).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 font-ruqaa text-[20px]">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('#top');
              }}
              className="text-[#ece0d8] no-underline hover:text-[#c8101a] transition-colors"
            >
              العودة للفيلم
            </a>
            <a
              href="#knits"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('#knits');
              }}
              className="text-[#ece0d8] no-underline hover:text-[#c8101a] transition-colors"
            >
              إصدار الفيلم
            </a>
            <a
              href="#collection"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('#collection');
              }}
              className="text-[#ece0d8] no-underline hover:text-[#c8101a] transition-colors"
            >
              المتجر الكامل
            </a>
            <button
              type="button"
              onClick={onOpenOrders}
              className="bg-transparent border-none p-0 cursor-pointer font-ruqaa text-[20px] text-[#ece0d8] hover:text-[#c8101a] transition-colors"
            >
              متابعة طلباتي
            </button>
          </div>
        </div>

        {/* Supported Egyptian Payments Line */}
        <div className="mt-10 pt-6 border-t border-[#ece0d8]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-sans-ar text-xs text-[#9e8e84]">
          <span>© 2026 راڤل للتريكو — جميع الحقوق محفوظة. الأسعار بالجنيه المصري (EGP).</span>
          <span>
            وسائل الدفع المقبولة: إنستاباي · فودافون كاش · أورانج كاش · ميزة · فيزا · ماستركارد · فاليو · عند الاستلام
          </span>
        </div>
      </div>
    </footer>
  );
}
