export type ProductCategory = 'all' | 'film' | 'sweaters' | 'accessories';

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  priceEGP: number;
  oldPriceEGP?: number;
  category: Exclude<ProductCategory, 'all'>;
  image: string;
  imageAlt: string;
  isTransparentPng?: boolean;
  sizes: string[];
  color: ProductColor;
  fabric: string;
  weight: string;
  care: string;
  badge?: string;
  inStock: boolean;
  featuredOrder?: number;
}

export interface CartItem {
  productId: string;
  size: string;
  quantity: number;
}

export type PaymentMethod =
  | 'cod'
  | 'instapay'
  | 'wallet'
  | 'card'
  | 'installments';

export type WalletProvider = 'vodafone' | 'orange' | 'etisalat' | 'we';

export interface Governorate {
  id: string;
  name: string;
  shippingFee: number;
  deliveryDays: string;
}

export interface CustomerInfo {
  fullName: string;
  phone: string;
  governorateId: string;
  city: string;
  address: string;
  notes?: string;
}

export interface Order {
  id: string;
  createdAt: string;
  items: Array<{
    productId: string;
    name: string;
    image: string;
    size: string;
    quantity: number;
    unitPrice: number;
  }>;
  customer: CustomerInfo;
  paymentMethod: PaymentMethod;
  paymentDetail: string;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  status: 'confirmed' | 'preparing' | 'shipped';
  estimatedDelivery: string;
}
