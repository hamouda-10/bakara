import {useEffect, useState} from 'react';
import {X, Minus, Plus, Trash2, ShoppingBag, Tag, ArrowLeft} from 'lucide-react';
import type {CartItem, Product} from '../types';
import {
  FREE_SHIPPING_THRESHOLD_EGP,
  PROMO_CODES,
  formatEGP,
} from '../data/products';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  products: Product[];
  promoCode: string | null;
  onApplyPromo: (code: string | null) => void;
  onClose: () => void;
  onUpdateQty: (productId: string, size: string, delta: number) => void;
  onRemoveItem: (productId: string, size: string) => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  items,
  products,
  promoCode,
  onApplyPromo,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
}: CartDrawerProps) {
  const [promoInput, setPromoInput] = useState('');
  const [promoError, setPromoError] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const enriched = items
    .map((ci) => {
      const product = products.find((p) => p.id === ci.productId);
      return product ? {...ci, product} : null;
    })
    .filter((x): x is CartItem & {product: Product} => x !== null);

  const subtotal = enriched.reduce(
    (sum, item) => sum + item.product.priceEGP * item.quantity,
    0
  );
  const promoRate = promoCode ? PROMO_CODES[promoCode]?.rate ?? 0 : 0;
  const discount = Math.round(subtotal * promoRate);
  const afterDiscount = Math.max(0, subtotal - discount);
  const remainingForFree = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD_EGP - afterDiscount
  );
  const freeProgress = Math.min(
    100,
    (afterDiscount / FREE_SHIPPING_THRESHOLD_EGP) * 100
  );

  function handlePromoSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = promoInput.trim().toUpperCase();
    if (!cleaned) return;
    if (PROMO_CODES[cleaned]) {
      onApplyPromo(cleaned);
      setPromoError('');
      setPromoInput('');
    } else {
      setPromoError('كود الخصم غير صحيح. جرّب RAVEL10 أو WINTER15');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#100d0c]/55 backdrop-blur-sm animate-fade"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="سلة التسوق"
    >
      <aside
        className="w-full max-w-md h-full bg-[#f4ebe4] text-[#100d0c] flex flex-col shadow-2xl animate-drawer"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#100d0c]/10">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#c8101a]" />
            <h2 className="text-[32px] leading-none">سلة التسوق</h2>
            <span className="font-sans-ar text-sm text-[#6a5b53] tabular-nums">
              ({enriched.reduce((s, i) => s + i.quantity, 0)})
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق السلة"
            className="w-10 h-10 rounded-full bg-[#e6d6c8] text-[#100d0c] hover:bg-[#c8101a] hover:text-white flex items-center justify-center border-none cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping bar */}
        {enriched.length > 0 && (
          <div className="px-6 py-3.5 bg-[#ece0d8] border-b border-[#100d0c]/8">
            <p className="font-sans-ar text-xs font-bold text-[#3a312d] mb-2">
              {remainingForFree === 0
                ? 'مبروك! حصلت على شحن مجاني لجميع محافظات مصر.'
                : `أضف بقيمة ${formatEGP(remainingForFree)} أخرى للحصول على شحن مجاني.`}
            </p>
            <div className="h-1.5 w-full bg-[#d8c8bc] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#c8101a] rounded-full transition-all duration-300"
                style={{width: `${freeProgress}%`}}
              />
            </div>
          </div>
        )}

        {/* Items list */}
        <div className="flex-1 overflow-y-auto drawer-scroll px-6 py-5 space-y-5">
          {enriched.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center gap-4 py-12">
              <ShoppingBag className="w-12 h-12 text-[#b8a599]" />
              <h3 className="text-[30px] text-[#100d0c]">سلتك فارغة حالياً</h3>
              <p className="font-sans-ar text-sm text-[#5f524b] max-w-xs">
                اكتشف تشكيلة البلوفرات الصوفية والإكسسوارات الشتوية وأضف ما
                يناسبك.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="btn-ravel mt-2"
              >
                تصفّح المنتجات
              </button>
            </div>
          ) : (
            enriched.map(({product, size, quantity}) => (
              <div
                key={`${product.id}-${size}`}
                className="flex gap-4 pb-5 border-b border-[#100d0c]/10 last:border-b-0"
              >
                <div
                  className={`w-22 h-22 rounded-xl overflow-hidden shrink-0 ${
                    product.isTransparentPng
                      ? 'bg-[#e6d6c8] p-2'
                      : 'bg-[#d8c1ad]'
                  }`}
                >
                  <img
                    src={product.image}
                    alt={product.imageAlt}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full ${
                      product.isTransparentPng
                        ? 'object-contain'
                        : 'object-cover'
                    }`}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[22px] text-[#100d0c] leading-tight truncate">
                      {product.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(product.id, size)}
                      aria-label={`حذف ${product.name}`}
                      className="text-[#7a6b63] hover:text-[#c8101a] bg-transparent border-none p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="font-sans-ar text-xs text-[#6a5b53] mt-0.5">
                    المقاس: {size} · {product.color.name}
                  </p>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center border border-[#100d0c]/20 rounded-full h-8 px-1">
                      <button
                        type="button"
                        aria-label="زيادة الكمية"
                        onClick={() => onUpdateQty(product.id, size, 1)}
                        className="w-6 h-6 rounded-full flex items-center justify-center bg-transparent border-none text-[#100d0c] hover:bg-[#100d0c]/10 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center font-sans-ar text-xs font-bold tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="تقليل الكمية"
                        onClick={() => onUpdateQty(product.id, size, -1)}
                        className="w-6 h-6 rounded-full flex items-center justify-center bg-transparent border-none text-[#100d0c] hover:bg-[#100d0c]/10 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="font-sans-ar text-base font-extrabold text-[#100d0c] tabular-nums">
                      {formatEGP(product.priceEGP * quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Summary & Checkout */}
        {enriched.length > 0 && (
          <div className="px-6 py-5 bg-[#ece0d8] border-t border-[#100d0c]/10 space-y-4">
            {/* Promo code */}
            {promoCode ? (
              <div className="flex items-center justify-between bg-[#e2d3c8] rounded-xl px-3.5 py-2.5 font-sans-ar text-sm">
                <div className="flex items-center gap-2 text-[#1b6b3a] font-bold">
                  <Tag className="w-4 h-4" />
                  <span>
                    {promoCode} — {PROMO_CODES[promoCode]?.label}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onApplyPromo(null)}
                  className="text-xs text-[#c8101a] font-bold bg-transparent border-none cursor-pointer"
                >
                  إزالة
                </button>
              </div>
            ) : (
              <form onSubmit={handlePromoSubmit} className="space-y-1.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="كود الخصم (مثال: RAVEL10)"
                    className="flex-1 h-10 px-3.5 rounded-xl bg-[#f4ebe4] border border-[#100d0c]/15 font-sans-ar text-sm text-[#100d0c] placeholder:text-[#86756b]"
                  />
                  <button
                    type="submit"
                    className="h-10 px-4 rounded-xl bg-[#100d0c] text-[#ece0d8] hover:bg-[#c8101a] font-sans-ar text-sm font-bold border-none cursor-pointer transition-colors"
                  >
                    تطبيق
                  </button>
                </div>
                {promoError && (
                  <p className="font-sans-ar text-xs text-[#c8101a]">
                    {promoError}
                  </p>
                )}
              </form>
            )}

            <div className="space-y-1.5 font-sans-ar text-sm">
              <div className="flex justify-between text-[#4a3f3a]">
                <span>المجموع الفرعي</span>
                <span className="font-bold tabular-nums">
                  {formatEGP(subtotal)}
                </span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#1b6b3a] font-bold">
                  <span>الخصم</span>
                  <span className="tabular-nums">-{formatEGP(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#100d0c] text-base font-extrabold pt-2 border-t border-[#100d0c]/10">
                <span>الإجمالي قبل الشحن</span>
                <span className="tabular-nums">{formatEGP(afterDiscount)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCheckout}
              className="btn-ravel w-full"
            >
              <span>متابعة إتمام الطلب</span>
              <ArrowLeft className="w-5 h-5" />
            </button>

            <p className="text-center font-sans-ar text-[11px] text-[#6a5b53]">
              يدعم إنستاباي · فودافون كاش · ميزة · فيزا · تقسيط · الدفع عند
              الاستلام
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
