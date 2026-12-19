import {useEffect, useState} from 'react';
import {X, ShoppingBag, Minus, Plus, Check} from 'lucide-react';
import type {Product} from '../types';
import {formatEGP} from '../data/products';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, size: string, quantity: number) => void;
}

export function ProductModal({
  product,
  onClose,
  onAddToCart,
}: ProductModalProps) {
  const [selectedSize, setSelectedSize] = useState('M');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (product) {
      setSelectedSize(product.sizes.includes('M') ? 'M' : product.sizes[0]);
      setQty(1);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [product, onClose]);

  if (!product) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#100d0c]/60 backdrop-blur-sm animate-fade"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`تفاصيل ${product.name}`}
    >
      <div
        className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto drawer-scroll bg-[#f4ebe4] text-[#100d0c] rounded-3xl shadow-2xl grid grid-cols-1 md:grid-cols-2 animate-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق النافذة"
          className="absolute top-4 left-4 z-10 w-10 h-10 rounded-full bg-[#ece0d8] text-[#100d0c] hover:bg-[#c8101a] hover:text-white flex items-center justify-center border-none cursor-pointer transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Product Image */}
        <div
          className={`aspect-square md:aspect-auto md:h-full flex items-center justify-center overflow-hidden ${
            product.isTransparentPng ? 'bg-[#e6d6c8] p-8' : 'bg-[#d8c1ad]'
          }`}
        >
          <img
            src={product.image}
            alt={product.imageAlt}
            referrerPolicy="no-referrer"
            className={`w-full h-full ${
              product.isTransparentPng ? 'object-contain' : 'object-cover'
            }`}
          />
        </div>

        {/* Product Purchase Module */}
        <div className="p-6 md:p-9 flex flex-col">
          <div className="flex items-center gap-2 font-sans-ar text-sm text-[#5f524b]">
            <span>{product.color.name}</span>
            {product.badge && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#c8101a] font-bold">
                  {product.badge}
                </span>
              </>
            )}
          </div>

          <h2 className="mt-1 text-[42px] md:text-[50px] text-[#100d0c] leading-[1.08]">
            {product.name}
          </h2>

          <div className="mt-3 flex items-baseline gap-3">
            <span className="font-sans-ar text-[30px] font-extrabold text-[#100d0c] tabular-nums">
              {formatEGP(product.priceEGP)}
            </span>
            {product.oldPriceEGP && (
              <span className="font-sans-ar text-base text-[#7a6b63] line-through tabular-nums">
                {formatEGP(product.oldPriceEGP)}
              </span>
            )}
          </div>

          <p className="mt-1 font-sans-ar text-xs text-[#4a3f3a]">
            قسّطها على 4 دفعات شهرية × {formatEGP(product.priceEGP / 4)} عبر
            Sympl أو valU بدون فوائد.
          </p>

          <p className="mt-5 font-sans-ar text-[15px] text-[#3a312d] leading-relaxed">
            {product.description}
          </p>

          {/* Size Selector */}
          <div className="mt-6">
            <span className="block font-sans-ar text-sm font-bold text-[#100d0c] mb-2">
              اختر المقاس
            </span>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  className={`min-w-[52px] h-[44px] px-4 rounded-xl font-sans-ar text-sm font-bold cursor-pointer transition-colors ${
                    selectedSize === sz
                      ? 'bg-[#100d0c] text-[#ece0d8] border border-[#100d0c]'
                      : 'bg-transparent text-[#100d0c] border border-[#100d0c]/20 hover:border-[#c8101a]'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity & Buy */}
          <div className="mt-6 flex items-center gap-3">
            <div className="inline-flex items-center border border-[#100d0c]/20 rounded-full h-[54px] px-1">
              <button
                type="button"
                aria-label="زيادة الكمية"
                onClick={() => setQty((q) => Math.min(10, q + 1))}
                className="w-10 h-10 rounded-full flex items-center justify-center bg-transparent border-none text-[#100d0c] hover:bg-[#100d0c]/10 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
              <span className="w-8 text-center font-sans-ar font-bold tabular-nums">
                {qty}
              </span>
              <button
                type="button"
                aria-label="تقليل الكمية"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-10 h-10 rounded-full flex items-center justify-center bg-transparent border-none text-[#100d0c] hover:bg-[#100d0c]/10 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onAddToCart(product, selectedSize, qty);
                onClose();
              }}
              className="btn-ravel flex-1"
            >
              <ShoppingBag className="w-5 h-5" />
              <span>أضف للسلة · {formatEGP(product.priceEGP * qty)}</span>
            </button>
          </div>

          {/* Specs Divider */}
          <dl className="mt-7 pt-5 border-t border-[#100d0c]/10 space-y-2.5 font-sans-ar text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-[#6a5b53]">الخامة</dt>
              <dd className="font-bold text-[#100d0c] text-left">
                {product.fabric}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#6a5b53]">الوزن والمقاسات</dt>
              <dd className="font-bold text-[#100d0c] text-left">
                {product.weight}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#6a5b53]">العناية</dt>
              <dd className="text-[#3a312d] text-left max-w-[65%]">
                {product.care}
              </dd>
            </div>
            <div className="flex items-center gap-1.5 pt-2 text-[#1b6b3a] font-bold">
              <Check className="w-4 h-4" />
              <span>متوفر للشحن الفوري داخل مصر والدفع عند الاستلام</span>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
