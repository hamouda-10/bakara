import {useCallback, useEffect, useRef, useState} from 'react';
import {Check} from 'lucide-react';
import {PRODUCTS} from './data/products';
import type {CartItem, Order, Product} from './types';
import {Navbar} from './components/Navbar';
import {ScrollFilm} from './components/ScrollFilm';
import {HeroShowcase, type HeroShowcaseHandle} from './components/HeroShowcase';
import {CatalogSection} from './components/CatalogSection';
import {BrandStory} from './components/BrandStory';
import {ProductModal} from './components/ProductModal';
import {CartDrawer} from './components/CartDrawer';
import {CheckoutModal} from './components/CheckoutModal';
import {OrdersDrawer} from './components/OrdersDrawer';

const CART_STORAGE_KEY = 'ravel_eg_cart_v1';
const ORDERS_STORAGE_KEY = 'ravel_eg_orders_v1';

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [navScrolled, setNavScrolled] = useState(false);
  const [cart, setCart] = useState<CartItem[]>(() =>
    loadJson<CartItem[]>(CART_STORAGE_KEY, [])
  );
  const [orders, setOrders] = useState<Order[]>(() =>
    loadJson<Order[]>(ORDERS_STORAGE_KEY, [])
  );
  const [promoCode, setPromoCode] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const heroShowcaseRef = useRef<HeroShowcaseHandle>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastNavScrolledRef = useRef(false);

  const worldProduct = PRODUCTS[0];
  const cobaltProduct = PRODUCTS[1];

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // ignore storage quota errors
    }
  }, [orders]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  const handleNavigate = useCallback((hash: string) => {
    const id = hash.replace(/^#/, '');
    const target = document.getElementById(id);
    if (!target) return;

    const rect = target.getBoundingClientRect();
    const targetY = rect.top + window.scrollY;
    const distance = Math.abs(targetY - window.scrollY);
    const instant = distance > window.innerHeight * 3;
    const block = id === 'world' || id === 'cobalt' ? 'center' : 'start';

    target.scrollIntoView({
      behavior: instant ? 'auto' : 'smooth',
      block,
    });
    window.history.replaceState(null, '', hash);
  }, []);

  const handleScrollMetrics = useCallback(({s}: {s: number}) => {
    const shouldSolid = s > 6.5;
    if (shouldSolid !== lastNavScrolledRef.current) {
      lastNavScrolledRef.current = shouldSolid;
      setNavScrolled(shouldSolid);
    }
  }, []);

  const handleThreadTick = useCallback(() => {
    heroShowcaseRef.current?.updateThread();
  }, []);

  const handleAddToCart = useCallback(
    (product: Product, size: string, quantity = 1) => {
      setCart((prev) => {
        const idx = prev.findIndex(
          (item) => item.productId === product.id && item.size === size
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = {
            ...next[idx],
            quantity: Math.min(15, next[idx].quantity + quantity),
          };
          return next;
        }
        return [...prev, {productId: product.id, size, quantity}];
      });
      showToast(`تمت إضافة "${product.name}" (${size}) إلى السلة`);
    },
    [showToast]
  );

  const handleUpdateQty = useCallback(
    (productId: string, size: string, delta: number) => {
      setCart((prev) =>
        prev
          .map((item) =>
            item.productId === productId && item.size === size
              ? {...item, quantity: item.quantity + delta}
              : item
          )
          .filter((item) => item.quantity > 0)
      );
    },
    []
  );

  const handleRemoveItem = useCallback((productId: string, size: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.size === size))
    );
  }, []);

  const handleCompleteOrder = useCallback(
    (order: Order) => {
      setOrders((prev) => [order, ...prev]);
      setCart([]);
      setPromoCode(null);
      showToast(`تم تأكيد طلبك رقم ${order.id}`);
    },
    [showToast]
  );

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div dir="rtl" className="min-h-screen bg-[#ece0d8] text-[#100d0c]">
      <Navbar
        scrolled={navScrolled}
        cartCount={cartCount}
        ordersCount={orders.length}
        onOpenCart={() => setCartOpen(true)}
        onOpenOrders={() => setOrdersOpen(true)}
        onNavigate={handleNavigate}
      />

      <main>
        <ScrollFilm
          onNavigate={handleNavigate}
          onScrollMetrics={handleScrollMetrics}
          onThreadTick={handleThreadTick}
        />

        <HeroShowcase
          ref={heroShowcaseRef}
          worldProduct={worldProduct}
          cobaltProduct={cobaltProduct}
          onQuickAdd={(p, sz) => handleAddToCart(p, sz, 1)}
          onSelectProduct={setSelectedProduct}
        />

        <CatalogSection
          products={PRODUCTS}
          onSelectProduct={setSelectedProduct}
          onQuickAdd={(p, sz) => handleAddToCart(p, sz, 1)}
        />
      </main>

      <BrandStory
        onNavigate={handleNavigate}
        onOpenOrders={() => setOrdersOpen(true)}
      />

      {/* Quick View / Product Detail Modal */}
      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      {/* Persistent Shopping Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        items={cart}
        products={PRODUCTS}
        promoCode={promoCode}
        onApplyPromo={setPromoCode}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      {/* Multi-step Egyptian Local Payment Checkout */}
      <CheckoutModal
        open={checkoutOpen}
        items={cart}
        products={PRODUCTS}
        promoCode={promoCode}
        onClose={() => setCheckoutOpen(false)}
        onCompleteOrder={handleCompleteOrder}
        onToast={showToast}
      />

      {/* Local Orders History Drawer */}
      <OrdersDrawer
        open={ordersOpen}
        orders={orders}
        onClose={() => setOrdersOpen(false)}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#100d0c] text-[#ece0d8] shadow-xl font-sans-ar text-sm font-bold animate-pop whitespace-nowrap"
        >
          <Check className="w-4 h-4 text-[#4ade80] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
