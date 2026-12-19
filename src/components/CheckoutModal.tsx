import {useEffect, useMemo, useState} from 'react';
import {
  X,
  Check,
  Banknote,
  Smartphone,
  CreditCard,
  Zap,
  CalendarClock,
  Copy,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import type {
  CartItem,
  CustomerInfo,
  Order,
  PaymentMethod,
  Product,
  WalletProvider,
} from '../types';
import {
  FREE_SHIPPING_THRESHOLD_EGP,
  GOVERNORATES,
  PROMO_CODES,
  formatEGP,
} from '../data/products';

interface CheckoutModalProps {
  open: boolean;
  items: CartItem[];
  products: Product[];
  promoCode: string | null;
  onClose: () => void;
  onCompleteOrder: (order: Order) => void;
  onToast: (msg: string) => void;
}

const WALLET_LABELS: Record<WalletProvider, string> = {
  vodafone: 'فودافون كاش',
  orange: 'أورانج كاش',
  etisalat: 'e& Cash',
  we: 'WE Pay',
};

export function CheckoutModal({
  open,
  items,
  products,
  promoCode,
  onClose,
  onCompleteOrder,
  onToast,
}: CheckoutModalProps) {
  const [step, setStep] = useState<'shipping' | 'payment' | 'done'>('shipping');
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);

  const [customer, setCustomer] = useState<CustomerInfo>({
    fullName: '',
    phone: '',
    governorateId: 'cairo',
    city: '',
    address: '',
    notes: '',
  });
  const [shippingError, setShippingError] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [instapayRef, setInstapayRef] = useState('');
  const [walletProvider, setWalletProvider] =
    useState<WalletProvider>('vodafone');
  const [walletPhone, setWalletPhone] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [installmentMonths, setInstallmentMonths] = useState<4 | 6>(4);
  const [paymentError, setPaymentError] = useState('');

  useEffect(() => {
    if (open) {
      setStep('shipping');
      setCreatedOrder(null);
      setShippingError('');
      setPaymentError('');
    }
  }, [open]);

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

  const enriched = useMemo(
    () =>
      items
        .map((ci) => {
          const product = products.find((p) => p.id === ci.productId);
          return product ? {...ci, product} : null;
        })
        .filter((x): x is CartItem & {product: Product} => x !== null),
    [items, products]
  );

  const subtotal = enriched.reduce(
    (s, i) => s + i.product.priceEGP * i.quantity,
    0
  );
  const discountRate = promoCode ? PROMO_CODES[promoCode]?.rate ?? 0 : 0;
  const discount = Math.round(subtotal * discountRate);
  const afterDiscount = Math.max(0, subtotal - discount);
  const gov =
    GOVERNORATES.find((g) => g.id === customer.governorateId) ??
    GOVERNORATES[0];
  const shippingFee =
    afterDiscount >= FREE_SHIPPING_THRESHOLD_EGP ? 0 : gov.shippingFee;
  const total = afterDiscount + shippingFee;

  if (!open) return null;

  function handleCopyHandle(text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    onToast(`تم نسخ ${text}`);
  }

  function handleShippingNext(e: React.FormEvent) {
    e.preventDefault();
    const cleanedPhone = customer.phone.replace(/\s+/g, '');
    if (customer.fullName.trim().length < 3) {
      setShippingError('من فضلك أدخل الاسم بالكامل.');
      return;
    }
    if (!/^01[0-2,5][0-9]{8}$/.test(cleanedPhone)) {
      setShippingError(
        'من فضلك أدخل رقم موبايل مصري صحيح مكون من 11 رقماً (يبدأ بـ 01).'
      );
      return;
    }
    if (customer.city.trim().length < 2 || customer.address.trim().length < 5) {
      setShippingError('من فضلك أكمل بيانات المنطقة والعنوان بالتفصيل.');
      return;
    }
    setShippingError('');
    setStep('payment');
  }

  function formatCardNum(val: string) {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  }

  function formatExpiry(val: string) {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  }

  function handleConfirmOrder() {
    setPaymentError('');
    let detail = '';

    if (paymentMethod === 'cod') {
      detail = 'الدفع نقداً عند الاستلام (مع إمكانية المعاينة)';
    } else if (paymentMethod === 'instapay') {
      if (instapayRef.trim().length < 3) {
        setPaymentError(
          'من فضلك أدخل اسم الحساب المحوّل منه أو رقم المرجع لتأكيد تحويل إنستاباي.'
        );
        return;
      }
      detail = `إنستاباي — مرجع التحويل: ${instapayRef.trim()}`;
    } else if (paymentMethod === 'wallet') {
      const cleaned = walletPhone.replace(/\s+/g, '');
      if (!/^01[0-2,5][0-9]{8}$/.test(cleaned)) {
        setPaymentError('من فضلك أدخل رقم المحفظة المصرية الصحيح (11 رقماً).');
        return;
      }
      detail = `${WALLET_LABELS[walletProvider]} — ${cleaned}`;
    } else if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 16 || cardExpiry.length < 5 || cardCvv.length < 3) {
        setPaymentError('من فضلك أكمل بيانات البطاقة البنكية أو بطاقة ميزة.');
        return;
      }
      detail = `بطاقة تنتهي بـ ${digits.slice(-4)} (${
        cardHolder.trim() || 'حامل البطاقة'
      })`;
    } else if (paymentMethod === 'installments') {
      detail = `تقسيط بدون فوائد على ${installmentMonths} أشهر × ${formatEGP(
        total / installmentMonths
      )}`;
    }

    const orderNum = `RVL-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const newOrder: Order = {
      id: orderNum,
      createdAt: new Date().toLocaleDateString('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      items: enriched.map(({product, size, quantity}) => ({
        productId: product.id,
        name: product.name,
        image: product.image,
        size,
        quantity,
        unitPrice: product.priceEGP,
      })),
      customer: {...customer},
      paymentMethod,
      paymentDetail: detail,
      subtotal,
      discount,
      shippingFee,
      total,
      status: 'confirmed',
      estimatedDelivery: gov.deliveryDays,
    };

    setCreatedOrder(newOrder);
    setStep('done');
    onCompleteOrder(newOrder);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-[#100d0c]/65 backdrop-blur-sm animate-fade"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="إتمام الطلب"
    >
      <div
        className="relative w-full max-w-4xl max-h-[94vh] overflow-y-auto drawer-scroll bg-[#f4ebe4] text-[#100d0c] rounded-3xl shadow-2xl animate-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 md:px-8 py-5 bg-[#f4ebe4]/95 backdrop-blur border-b border-[#100d0c]/10">
          <div>
            <h2 className="text-[32px] md:text-[38px] leading-none">
              {step === 'done' ? 'تم استلام طلبك بنجاح!' : 'إتمام الطلب'}
            </h2>
            {step !== 'done' && (
              <div className="mt-1.5 flex items-center gap-3 font-sans-ar text-xs font-bold">
                <span
                  className={
                    step === 'shipping' ? 'text-[#c8101a]' : 'text-[#6a5b53]'
                  }
                >
                  1. بيانات الشحن
                </span>
                <span aria-hidden="true">/</span>
                <span
                  className={
                    step === 'payment' ? 'text-[#c8101a]' : 'text-[#6a5b53]'
                  }
                >
                  2. طريقة الدفع المحلية
                </span>
              </div>
            )}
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

        {/* Step 3: Confirmation */}
        {step === 'done' && createdOrder ? (
          <div className="p-8 md:p-12 text-center max-w-2xl mx-auto">
            <div className="w-16 h-16 rounded-full bg-[#1b6b3a] text-white flex items-center justify-center mx-auto">
              <Check className="w-8 h-8" />
            </div>
            <h3 className="mt-5 text-[42px] text-[#100d0c]">
              شكراً لاختيارك راڤل
            </h3>
            <p className="mt-2 font-sans-ar text-base text-[#4a3f3a]">
              رقم الطلب:{' '}
              <strong className="text-[#100d0c] tabular-nums">
                {createdOrder.id}
              </strong>{' '}
              — سنتواصل معك عبر واتساب أو الهاتف لتأكيد الموعد.
            </p>

            <div className="mt-7 bg-[#ece0d8] rounded-2xl p-6 text-right space-y-3 font-sans-ar text-sm">
              <div className="flex justify-between">
                <span className="text-[#5f524b]">المستلم</span>
                <span className="font-bold">
                  {createdOrder.customer.fullName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5f524b]">التوصيل المتوقع</span>
                <span className="font-bold text-[#1b6b3a]">
                  {createdOrder.estimatedDelivery}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5f524b]">العنوان</span>
                <span className="font-bold text-left max-w-[60%]">
                  {gov.name}، {createdOrder.customer.city} —{' '}
                  {createdOrder.customer.address}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5f524b]">طريقة الدفع</span>
                <span className="font-bold text-left max-w-[60%]">
                  {createdOrder.paymentDetail}
                </span>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#100d0c]/10 text-base font-extrabold">
                <span>الإجمالي النهائي</span>
                <span className="tabular-nums text-[#c8101a]">
                  {formatEGP(createdOrder.total)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="btn-ravel mt-8"
            >
              العودة للمتجر
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Main Form Column */}
            <div className="lg:col-span-7 p-6 md:p-8">
              {step === 'shipping' ? (
                <form onSubmit={handleShippingNext} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-sans-ar text-sm font-bold mb-1.5">
                        الاسم بالكامل *
                      </label>
                      <input
                        type="text"
                        required
                        value={customer.fullName}
                        onChange={(e) =>
                          setCustomer({...customer, fullName: e.target.value})
                        }
                        placeholder="أحمد محمود"
                        className="w-full h-11 px-3.5 rounded-xl bg-[#ece0d8] border border-[#100d0c]/15 font-sans-ar text-sm"
                      />
                    </div>
                    <div>
                      <label className="block font-sans-ar text-sm font-bold mb-1.5">
                        رقم الموبايل المصري *
                      </label>
                      <input
                        type="tel"
                        required
                        value={customer.phone}
                        onChange={(e) =>
                          setCustomer({...customer, phone: e.target.value})
                        }
                        placeholder="01012345678"
                        dir="ltr"
                        className="w-full h-11 px-3.5 rounded-xl bg-[#ece0d8] border border-[#100d0c]/15 font-sans-ar text-sm text-right"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-sans-ar text-sm font-bold mb-1.5">
                        المحافظة *
                      </label>
                      <select
                        value={customer.governorateId}
                        onChange={(e) =>
                          setCustomer({
                            ...customer,
                            governorateId: e.target.value,
                          })
                        }
                        className="w-full h-11 px-3 rounded-xl bg-[#ece0d8] border border-[#100d0c]/15 font-sans-ar text-sm font-bold"
                      >
                        {GOVERNORATES.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name} — {formatEGP(g.shippingFee)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-sans-ar text-sm font-bold mb-1.5">
                        المنطقة / الحي *
                      </label>
                      <input
                        type="text"
                        required
                        value={customer.city}
                        onChange={(e) =>
                          setCustomer({...customer, city: e.target.value})
                        }
                        placeholder="المعادي / سموحة / التجمع الخامس"
                        className="w-full h-11 px-3.5 rounded-xl bg-[#ece0d8] border border-[#100d0c]/15 font-sans-ar text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-sans-ar text-sm font-bold mb-1.5">
                      العنوان بالتفصيل *
                    </label>
                    <input
                      type="text"
                      required
                      value={customer.address}
                      onChange={(e) =>
                        setCustomer({...customer, address: e.target.value})
                      }
                      placeholder="اسم الشارع، رقم العمارة، الدور، الشقة أو علامة مميزة"
                      className="w-full h-11 px-3.5 rounded-xl bg-[#ece0d8] border border-[#100d0c]/15 font-sans-ar text-sm"
                    />
                  </div>

                  <div>
                    <label className="block font-sans-ar text-sm font-bold mb-1.5">
                      ملاحظات للمندوب (اختياري)
                    </label>
                    <input
                      type="text"
                      value={customer.notes}
                      onChange={(e) =>
                        setCustomer({...customer, notes: e.target.value})
                      }
                      placeholder="مثال: التواصل قبل الوصول بنصف ساعة"
                      className="w-full h-11 px-3.5 rounded-xl bg-[#ece0d8] border border-[#100d0c]/15 font-sans-ar text-sm"
                    />
                  </div>

                  {shippingError && (
                    <p className="font-sans-ar text-sm font-bold text-[#c8101a]">
                      {shippingError}
                    </p>
                  )}

                  <div className="pt-2">
                    <button type="submit" className="btn-ravel w-full">
                      <span>الانتقال لخيارات الدفع</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setStep('shipping')}
                    className="inline-flex items-center gap-1.5 font-sans-ar text-sm font-bold text-[#5f524b] hover:text-[#100d0c] bg-transparent border-none p-0 cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4" />
                    <span>تعديل بيانات الشحن</span>
                  </button>

                  {/* 5 Egyptian Payment Options */}
                  <div className="space-y-2.5">
                    {(
                      [
                        {
                          id: 'cod',
                          title: 'الدفع عند الاستلام (كاش)',
                          desc: 'ادفع عند استلام ومعاينة الطلب أمام باب منزلك',
                          icon: Banknote,
                        },
                        {
                          id: 'instapay',
                          title: 'إنستاباي (InstaPay)',
                          desc: 'تحويل لحظي مباشر بالجنيه المصري بدون رسوم',
                          icon: Zap,
                        },
                        {
                          id: 'wallet',
                          title: 'محفظة إلكترونية (فودافون / أورانج / e& / WE)',
                          desc: 'دفع فوري من محفظتك المحلية',
                          icon: Smartphone,
                        },
                        {
                          id: 'card',
                          title: 'بطاقة بنكية أو ميزة (Visa / Mastercard / Meeza)',
                          desc: 'دفع إلكتروني مؤمّن بالبطاقات المصرية',
                          icon: CreditCard,
                        },
                        {
                          id: 'installments',
                          title: 'تقسيط بدون فوائد (valU / Sympl / Souhoola)',
                          desc: `قسّط الإجمالي على 4 أو 6 أشهر ابتداءً من ${formatEGP(
                            total / 6
                          )} / شهرياً`,
                          icon: CalendarClock,
                        },
                      ] as const
                    ).map((opt) => {
                      const Icon = opt.icon;
                      const active = paymentMethod === opt.id;
                      return (
                        <div
                          key={opt.id}
                          className={`rounded-2xl border transition-colors ${
                            active
                              ? 'border-[#c8101a] bg-[#ece0d8]'
                              : 'border-[#100d0c]/12 bg-transparent hover:bg-[#ece0d8]/60'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setPaymentMethod(opt.id);
                              setPaymentError('');
                            }}
                            className="w-full flex items-center gap-3.5 p-4 text-right bg-transparent border-none cursor-pointer"
                          >
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                active
                                  ? 'bg-[#c8101a] text-white'
                                  : 'bg-[#e2d3c8] text-[#100d0c]'
                              }`}
                            >
                              <Icon className="w-5 h-5" />
                            </div>
                            <div className="flex-1">
                              <div className="font-sans-ar text-sm font-extrabold text-[#100d0c]">
                                {opt.title}
                              </div>
                              <div className="font-sans-ar text-xs text-[#5f524b] mt-0.5">
                                {opt.desc}
                              </div>
                            </div>
                            <span
                              className={`w-5 h-5 rounded-full border-2 shrink-0 flex items-center justify-center ${
                                active
                                  ? 'border-[#c8101a]'
                                  : 'border-[#100d0c]/30'
                              }`}
                            >
                              {active && (
                                <span className="w-2.5 h-2.5 rounded-full bg-[#c8101a]" />
                              )}
                            </span>
                          </button>

                          {/* Dynamic sub-form per Egyptian payment method */}
                          {active && opt.id === 'instapay' && (
                            <div className="px-4 pb-4 space-y-3 border-t border-[#100d0c]/8 pt-3 font-sans-ar text-sm">
                              <div className="flex items-center justify-between bg-[#f4ebe4] rounded-xl px-3.5 py-2.5">
                                <div>
                                  <div className="text-[11px] text-[#6a5b53]">
                                    حوّل المبلغ ({formatEGP(total)}) إلى حساب إنستاباي:
                                  </div>
                                  <div
                                    dir="ltr"
                                    className="font-extrabold text-[#100d0c] text-right"
                                  >
                                    ravel.eg@instapay
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopyHandle('ravel.eg@instapay')
                                  }
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#100d0c] text-white text-xs font-bold border-none cursor-pointer"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                  نسخ
                                </button>
                              </div>
                              <input
                                type="text"
                                value={instapayRef}
                                onChange={(e) => setInstapayRef(e.target.value)}
                                placeholder="اسم حسابك في إنستاباي أو رقم المرجع بعد التحويل"
                                className="w-full h-10 px-3.5 rounded-xl bg-[#f4ebe4] border border-[#100d0c]/15 text-sm"
                              />
                            </div>
                          )}

                          {active && opt.id === 'wallet' && (
                            <div className="px-4 pb-4 space-y-3 border-t border-[#100d0c]/8 pt-3 font-sans-ar text-sm">
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {(Object.keys(WALLET_LABELS) as WalletProvider[]).map(
                                  (wp) => (
                                    <button
                                      key={wp}
                                      type="button"
                                      onClick={() => setWalletProvider(wp)}
                                      className={`py-2 px-2 rounded-lg text-xs font-bold cursor-pointer border transition-colors ${
                                        walletProvider === wp
                                          ? 'bg-[#100d0c] text-white border-[#100d0c]'
                                          : 'bg-[#f4ebe4] text-[#100d0c] border-[#100d0c]/15'
                                      }`}
                                    >
                                      {WALLET_LABELS[wp]}
                                    </button>
                                  )
                                )}
                              </div>
                              <div className="flex items-center justify-between bg-[#f4ebe4] rounded-xl px-3.5 py-2 text-xs">
                                <span>رقم محفظة الاستقبال: 01098765432</span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyHandle('01098765432')}
                                  className="text-[#c8101a] font-bold bg-transparent border-none cursor-pointer"
                                >
                                  نسخ
                                </button>
                              </div>
                              <input
                                type="tel"
                                dir="ltr"
                                value={walletPhone}
                                onChange={(e) => setWalletPhone(e.target.value)}
                                placeholder="رقم المحفظة المحوّل منها (01XXXXXXXXX)"
                                className="w-full h-10 px-3.5 rounded-xl bg-[#f4ebe4] border border-[#100d0c]/15 text-sm text-right"
                              />
                            </div>
                          )}

                          {active && opt.id === 'card' && (
                            <div className="px-4 pb-4 space-y-2.5 border-t border-[#100d0c]/8 pt-3 font-sans-ar text-sm">
                              <input
                                type="text"
                                dir="ltr"
                                value={cardNumber}
                                onChange={(e) =>
                                  setCardNumber(formatCardNum(e.target.value))
                                }
                                placeholder="XXXX XXXX XXXX XXXX"
                                className="w-full h-10 px-3.5 rounded-xl bg-[#f4ebe4] border border-[#100d0c]/15 text-sm text-right tabular-nums"
                              />
                              <input
                                type="text"
                                value={cardHolder}
                                onChange={(e) => setCardHolder(e.target.value)}
                                placeholder="الاسم كما يظهر على البطاقة"
                                className="w-full h-10 px-3.5 rounded-xl bg-[#f4ebe4] border border-[#100d0c]/15 text-sm"
                              />
                              <div className="grid grid-cols-2 gap-2.5">
                                <input
                                  type="text"
                                  dir="ltr"
                                  value={cardExpiry}
                                  onChange={(e) =>
                                    setCardExpiry(formatExpiry(e.target.value))
                                  }
                                  placeholder="MM/YY"
                                  className="w-full h-10 px-3.5 rounded-xl bg-[#f4ebe4] border border-[#100d0c]/15 text-sm text-right tabular-nums"
                                />
                                <input
                                  type="text"
                                  dir="ltr"
                                  maxLength={4}
                                  value={cardCvv}
                                  onChange={(e) =>
                                    setCardCvv(e.target.value.replace(/\D/g, ''))
                                  }
                                  placeholder="CVV"
                                  className="w-full h-10 px-3.5 rounded-xl bg-[#f4ebe4] border border-[#100d0c]/15 text-sm text-right tabular-nums"
                                />
                              </div>
                            </div>
                          )}

                          {active && opt.id === 'installments' && (
                            <div className="px-4 pb-4 space-y-2.5 border-t border-[#100d0c]/8 pt-3 font-sans-ar text-sm">
                              <div className="grid grid-cols-2 gap-2.5">
                                {([4, 6] as const).map((m) => (
                                  <button
                                    key={m}
                                    type="button"
                                    onClick={() => setInstallmentMonths(m)}
                                    className={`p-3 rounded-xl text-right cursor-pointer border transition-colors ${
                                      installmentMonths === m
                                        ? 'bg-[#100d0c] text-white border-[#100d0c]'
                                        : 'bg-[#f4ebe4] text-[#100d0c] border-[#100d0c]/15'
                                    }`}
                                  >
                                    <div className="font-bold text-xs">
                                      {m} أشهر بدون فوائد
                                    </div>
                                    <div className="text-base font-extrabold tabular-nums mt-0.5">
                                      {formatEGP(total / m)} / شهر
                                    </div>
                                  </button>
                                ))}
                              </div>
                              <p className="text-[11px] text-[#5f524b]">
                                نموذج محاكاة للعرض: سيتم تأكيد التعاقد عبر رسالة
                                نصية من شريك التقسيط المفضّل لديك.
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {paymentError && (
                    <p className="font-sans-ar text-sm font-bold text-[#c8101a]">
                      {paymentError}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={handleConfirmOrder}
                    className="btn-ravel w-full mt-2"
                  >
                    <span>تأكيد الطلب · {formatEGP(total)}</span>
                  </button>

                  <div className="flex items-center justify-center gap-1.5 font-sans-ar text-xs text-[#6a5b53]">
                    <ShieldCheck className="w-4 h-4 text-[#1b6b3a]" />
                    <span>بياناتك محفوظة بأمان وتتم مراجعة الطلب فوراً.</span>
                  </div>
                </div>
              )}
            </div>

            {/* Order Summary Column */}
            <div className="lg:col-span-5 bg-[#ece0d8] p-6 md:p-8 border-t lg:border-t-0 lg:border-r border-[#100d0c]/10">
              <h3 className="text-[28px] text-[#100d0c] mb-5">ملخص الطلب</h3>
              <div className="space-y-3.5 max-h-[280px] overflow-y-auto drawer-scroll pl-1">
                {enriched.map(({product, size, quantity}) => (
                  <div
                    key={`${product.id}-${size}`}
                    className="flex items-center gap-3 font-sans-ar text-sm"
                  >
                    <div
                      className={`w-14 h-14 rounded-lg overflow-hidden shrink-0 ${
                        product.isTransparentPng
                          ? 'bg-[#e3d4c7] p-1'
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
                      <div className="font-bold text-[#100d0c] truncate">
                        {product.name}
                      </div>
                      <div className="text-xs text-[#6a5b53]">
                        المقاس {size} × {quantity}
                      </div>
                    </div>
                    <span className="font-bold tabular-nums shrink-0">
                      {formatEGP(product.priceEGP * quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-6 pt-4 border-t border-[#100d0c]/12 space-y-2 font-sans-ar text-sm">
                <div className="flex justify-between text-[#4a3f3a]">
                  <span>المجموع الفرعي</span>
                  <span className="font-bold tabular-nums">
                    {formatEGP(subtotal)}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-[#1b6b3a] font-bold">
                    <span>خصم ({promoCode})</span>
                    <span className="tabular-nums">-{formatEGP(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#4a3f3a]">
                  <span>الشحن ({gov.name})</span>
                  <span className="font-bold tabular-nums">
                    {shippingFee === 0 ? 'مجاني' : formatEGP(shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-[#6a5b53]">
                  <span>المدة المتوقعة</span>
                  <span>{gov.deliveryDays}</span>
                </div>
                <div className="flex justify-between text-lg font-extrabold text-[#100d0c] pt-3 border-t border-[#100d0c]/12">
                  <span>الإجمالي</span>
                  <span className="tabular-nums text-[#c8101a]">
                    {formatEGP(total)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
