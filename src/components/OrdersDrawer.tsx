import {useEffect} from 'react';
import {X, Package, CheckCircle2} from 'lucide-react';
import type {Order} from '../types';
import {formatEGP} from '../data/products';

interface OrdersDrawerProps {
  open: boolean;
  orders: Order[];
  onClose: () => void;
}

export function OrdersDrawer({open, orders, onClose}: OrdersDrawerProps) {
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

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#100d0c]/55 backdrop-blur-sm animate-fade"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="طلباتي"
    >
      <aside
        className="w-full max-w-md h-full bg-[#f4ebe4] text-[#100d0c] flex flex-col shadow-2xl animate-drawer"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#100d0c]/10">
          <div className="flex items-center gap-2.5">
            <Package className="w-5 h-5 text-[#c8101a]" />
            <h2 className="text-[32px] leading-none">طلباتي السابقة</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-10 h-10 rounded-full bg-[#e6d6c8] text-[#100d0c] hover:bg-[#c8101a] hover:text-white flex items-center justify-center border-none cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto drawer-scroll px-6 py-5 space-y-4">
          {orders.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center gap-3 py-12">
              <Package className="w-12 h-12 text-[#b8a599]" />
              <h3 className="text-[28px] text-[#100d0c]">
                لا توجد طلبات مسجلة بعد
              </h3>
              <p className="font-sans-ar text-sm text-[#5f524b] max-w-xs">
                بعد إتمام أي طلب ستظهر تفاصيله وحالة الشحن هنا تلقائياً.
              </p>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="bg-[#ece0d8] rounded-2xl p-4 space-y-3 font-sans-ar text-sm border border-[#100d0c]/8"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-extrabold text-[#100d0c] tabular-nums">
                      {order.id}
                    </div>
                    <div className="text-xs text-[#6a5b53]">
                      {order.createdAt}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1b6b3a]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    مؤكد · قيد التجهيز
                  </span>
                </div>

                <div className="space-y-1.5 border-t border-[#100d0c]/10 pt-2.5">
                  {order.items.map((item, idx) => (
                    <div
                      key={`${item.productId}-${idx}`}
                      className="flex justify-between text-xs text-[#3a312d]"
                    >
                      <span>
                        {item.name} ({item.size}) × {item.quantity}
                      </span>
                      <span className="font-bold tabular-nums">
                        {formatEGP(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="text-xs text-[#5f524b]">
                  {order.paymentDetail}
                </div>

                <div className="flex justify-between items-center border-t border-[#100d0c]/10 pt-2.5 font-extrabold">
                  <span className="text-xs text-[#5f524b]">
                    {order.estimatedDelivery}
                  </span>
                  <span className="text-base text-[#c8101a] tabular-nums">
                    {formatEGP(order.total)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
