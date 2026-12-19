import {ShoppingBag, Package} from 'lucide-react';

interface NavbarProps {
  scrolled: boolean;
  cartCount: number;
  ordersCount: number;
  onOpenCart: () => void;
  onOpenOrders: () => void;
  onNavigate: (hash: string) => void;
}

export function Navbar({
  scrolled,
  cartCount,
  ordersCount,
  onOpenCart,
  onOpenOrders,
  onNavigate,
}: NavbarProps) {
  return (
    <header className={`ravel-nav ${scrolled ? 'scrolled' : ''}`}>
      {/* Zone 1: Brand Wordmark */}
      <a
        href="#top"
        onClick={(e) => {
          e.preventDefault();
          onNavigate('#top');
        }}
        className="font-ruqaa text-[32px] md:text-[38px] font-bold leading-none text-[#100d0c] no-underline whitespace-nowrap shrink-0 hover:text-[#c8101a] transition-colors"
      >
        راڤل
      </a>

      {/* Zone 2: Clean single-line nav links */}
      <nav
        aria-label="التنقل الرئيسي"
        className="flex items-center gap-5 md:gap-9 text-[18px] md:text-[21px] font-ruqaa font-bold"
      >
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('#top');
          }}
          className="text-[#100d0c] no-underline whitespace-nowrap shrink-0 hover:text-[#c8101a] transition-colors"
        >
          الفيلم
        </a>
        <a
          href="#knits"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('#knits');
          }}
          className="text-[#100d0c] no-underline whitespace-nowrap shrink-0 hover:text-[#c8101a] transition-colors"
        >
          المنتجات
        </a>
        <a
          href="#collection"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('#collection');
          }}
          className="hidden sm:inline text-[#100d0c] no-underline whitespace-nowrap shrink-0 hover:text-[#c8101a] transition-colors"
        >
          المتجر
        </a>
        <button
          type="button"
          onClick={onOpenOrders}
          className="hidden md:inline-flex items-center gap-1.5 text-[#100d0c] bg-transparent border-none p-0 cursor-pointer font-ruqaa text-[21px] font-bold whitespace-nowrap shrink-0 hover:text-[#c8101a] transition-colors"
        >
          <Package className="w-4 h-4" />
          <span>طلباتي</span>
          {ordersCount > 0 && (
            <span className="font-sans-ar text-xs font-bold tabular-nums text-[#c8101a]">
              ({ordersCount})
            </span>
          )}
        </button>
      </nav>

      {/* Zone 3: Primary action — Shopping Bag */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenCart}
          aria-label="فتح سلة التسوق"
          className="inline-flex items-center gap-2 h-11 px-4 md:px-5 rounded-full bg-[#100d0c] text-[#ece0d8] hover:bg-[#c8101a] transition-colors cursor-pointer border-none whitespace-nowrap shrink-0"
        >
          <ShoppingBag className="w-4 h-4" />
          <span className="font-ruqaa text-[18px] font-bold">السلة</span>
          <span className="font-sans-ar text-[13px] font-bold tabular-nums bg-[#c8101a] text-white min-w-[22px] h-[22px] px-1.5 rounded-full inline-flex items-center justify-center">
            {cartCount}
          </span>
        </button>
      </div>
    </header>
  );
}
