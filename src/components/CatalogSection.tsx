import {useMemo, useState} from 'react';
import {ShoppingBag} from 'lucide-react';
import type {Product, ProductCategory} from '../types';
import {formatEGP} from '../data/products';

interface CatalogSectionProps {
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product, size: string) => void;
}

const CATEGORIES: Array<{id: ProductCategory; label: string}> = [
  {id: 'all', label: 'كل القطع'},
  {id: 'film', label: 'إصدار الفيلم'},
  {id: 'sweaters', label: 'البلوفرات والكارديجان'},
  {id: 'accessories', label: 'إكسسوارات شتوية'},
];

type SortKey = 'featured' | 'price-asc' | 'price-desc';

export function CatalogSection({
  products,
  onSelectProduct,
  onQuickAdd,
}: CatalogSectionProps) {
  const [activeCategory, setActiveCategory] = useState<ProductCategory>('all');
  const [sortBy, setSortBy] = useState<SortKey>('featured');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    const base =
      activeCategory === 'all'
        ? products
        : products.filter((p) => p.category === activeCategory);

    if (sortBy === 'price-asc') {
      return [...base].sort((a, b) => a.priceEGP - b.priceEGP);
    }
    if (sortBy === 'price-desc') {
      return [...base].sort((a, b) => b.priceEGP - a.priceEGP);
    }
    return base;
  }, [products, activeCategory, sortBy]);

  return (
    <section
      id="collection"
      className="relative bg-[#ece0d8] py-20 md:py-28 px-[var(--pad)] border-t border-[#100d0c]/10"
    >
      <div className="max-w-[1440px] mx-auto">
        {/* Header Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 md:mb-14">
          <div>
            <p className="font-sans-ar text-sm font-bold text-[#c8101a] mb-2">
              متجر راڤل الشتوي · أسعار شاملة الضريبة بالجنيه المصري
            </p>
            <h2 className="text-[clamp(38px,5.2vw,84px)] text-[#100d0c] leading-[1.08]">
              تشكيلة الموسم الكاملة.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Interactive Category Filter Tabs */}
            <div
              role="tablist"
              aria-label="تصنيف المنتجات"
              className="flex flex-wrap items-center gap-1 p-1 bg-[#e2d3c8] rounded-xl"
            >
              {CATEGORIES.map((cat) => {
                const active = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveCategory(cat.id)}
                    className={`px-4 py-2 rounded-lg font-ruqaa text-[17px] md:text-[18px] font-bold whitespace-nowrap cursor-pointer border-none transition-colors ${
                      active
                        ? 'bg-[#100d0c] text-[#ece0d8]'
                        : 'bg-transparent text-[#3a312d] hover:text-[#100d0c]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* Sort Select */}
            <select
              aria-label="ترتيب المنتجات"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="h-[46px] px-4 rounded-xl bg-[#f4ebe4] border border-[#100d0c]/15 text-[#100d0c] font-sans-ar text-sm font-bold cursor-pointer"
            >
              <option value="featured">الأكثر تميزاً</option>
              <option value="price-asc">السعر: من الأقل للأعلى</option>
              <option value="price-desc">السعر: من الأعلى للأقل</option>
            </select>
          </div>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-10">
          {filtered.map((product) => {
            const defaultSize = product.sizes.includes('M')
              ? 'M'
              : product.sizes[0];
            const imgFailed = failedImages[product.id];

            return (
              <article
                key={product.id}
                className="group flex flex-col"
              >
                {/* Product Image Container */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectProduct(product)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectProduct(product);
                    }
                  }}
                  aria-label={`عرض تفاصيل ${product.name}`}
                  className={`relative aspect-square rounded-2xl overflow-hidden cursor-pointer transition-transform duration-300 group-hover:-translate-y-1 ${
                    product.isTransparentPng
                      ? 'bg-[#e3d4c7] p-6 flex items-center justify-center'
                      : 'bg-[#d8c1ad]'
                  }`}
                >
                  {imgFailed ? (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center bg-gradient-to-br from-[#e6d6c8] to-[#d9c4b1]">
                      <span
                        className="w-12 h-12 rounded-full opacity-90"
                        style={{backgroundColor: product.color.hex}}
                      />
                      <span className="font-ruqaa text-2xl font-bold text-[#100d0c]">
                        {product.name}
                      </span>
                    </div>
                  ) : (
                    <img
                      src={product.image}
                      alt={product.imageAlt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({
                          ...prev,
                          [product.id]: true,
                        }))
                      }
                      className={`w-full h-full transition-transform duration-500 ease-out group-hover:scale-105 ${
                        product.isTransparentPng
                          ? 'object-contain'
                          : 'object-cover'
                      }`}
                    />
                  )}

                  {/* Subtle Quick-Add floating button on hover/mobile */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onQuickAdd(product, defaultSize);
                    }}
                    aria-label={`إضافة ${product.name} إلى السلة`}
                    className="absolute bottom-3 left-3 h-10 px-4 rounded-full bg-[#100d0c]/92 text-[#ece0d8] hover:bg-[#c8101a] font-ruqaa text-[16px] font-bold inline-flex items-center gap-1.5 border-none cursor-pointer transition-all md:opacity-0 md:translate-y-2 md:group-hover:opacity-100 md:group-hover:translate-y-0"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>إضافة سريعة</span>
                  </button>
                </div>

                {/* Unboxed clean metadata below card */}
                <div className="mt-4 flex flex-col flex-1">
                  <div className="flex items-center gap-2 text-[13px] font-sans-ar text-[#5f524b]">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 border border-[#100d0c]/15"
                      style={{backgroundColor: product.color.hex}}
                      aria-hidden="true"
                    />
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

                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="mt-1.5 text-right bg-transparent border-none p-0 cursor-pointer"
                  >
                    <h3 className="text-[28px] text-[#100d0c] group-hover:text-[#c8101a] transition-colors leading-snug">
                      {product.name}
                    </h3>
                  </button>

                  <p className="mt-1 font-sans-ar text-sm text-[#4a3f3a] line-clamp-1">
                    {product.subtitle}
                  </p>

                  <div className="mt-auto pt-3 flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span className="font-sans-ar text-[20px] font-extrabold text-[#100d0c] tabular-nums">
                        {formatEGP(product.priceEGP)}
                      </span>
                      {product.oldPriceEGP && (
                        <span className="font-sans-ar text-sm text-[#7a6b63] line-through tabular-nums">
                          {formatEGP(product.oldPriceEGP)}
                        </span>
                      )}
                    </div>
                    <span className="font-sans-ar text-xs text-[#695a52] whitespace-nowrap">
                      {product.sizes.join(' · ')}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
