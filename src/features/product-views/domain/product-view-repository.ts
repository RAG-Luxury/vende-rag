export type ProductView = 'solicitudes' | 'publicaciones' | 'devoluciones' | 'ventas';

export interface Product {
  id: number;
  uuid: string;
  name: string;
  brand: string;
  salePrice: number;
  discountAmount: number;
  finalPrice: number;
  earning: number;
  /**
   * "Por pagar" al seller, calculado server-side con la misma función que el
   * admin (getSellerPendingPayout → total_seller_paid). Es el número exacto que
   * muestra "Pagos a Seller"; el front NO lo recalcula.
   */
  pendingPayout: number;
  status: string;
  statusCode: number;
  initialStatus: string;
  image: string;
}

export interface ProductViewQuery {
  q?: string;
}

export interface SellerPayment {
  id: number;
  amount: number;
  date: string;
  method: string;
  receiptUrl: string | null;
}

export interface ProductPrice {
  originalPrice: number;
  discountAmount: number;
  finalPrice: number;
  commissionRate: number;
  commissionAmount: number;
  sellerPrice: number;
}

export interface ProductCommission {
  rate: number;
  amount: number;
  sellerNet: number;
}

export interface ProductDetail {
  id: number;
  clientId: number;
  uuid: string;
  name: string;
  status: string;
  statusCode: number;
  initialStatus: string;
  brand: string;
  model: string;
  department: string;
  category: string;
  subcategory: string;
  color: string;
  detail: string;
  soldDate: string;
  salePrice: number;
  discountAmount: number;
  finalPrice: number;
  discountPercent: number;
  negotiationPrice: number | null;
  earning: number;
  /** "Por pagar" al seller, calculado por el API (getSellerPendingPayout). */
  pendingPayout: number;
  commission: number;
  images: readonly string[];
  hasPhotos: boolean;
  hasVideo: boolean;
  hasTag: boolean;
  isAuthenticated: boolean;
  estimatedActivationDate: string | null;
  receivedDate: string | null;
  firstNegotiablePrice: number | null;
  counterOfferPrice: number | null;
  counterOfferReason: string;
  counterOfferDate: string | null;
  counterOfferEarnings: number | null;
  finalOfferPrice: number | null;
  valuationReason: string;
  rejectionReason: string;
  valuationDate: string | null;
  rejectedDate: string | null;
  requestApprovedAt: string | null;
  wasRenegotiated: boolean;
}

export type NegotiationDecision =
  | { action: 'aprobar'; comment: string }
  | { action: 'rechazar'; comment: string }
  | { action: 'contraproponer'; counterPrice: number; counterReason: string };

export type DiscountType = 'fixed' | 'percentage';

export interface ApplyDiscountResult {
  discountedPrice: number;
  costoSeller: number;
}

export interface ProductViewRepository {
  getProducts(
    view: ProductView,
    clientId: number,
    query: ProductViewQuery,
    signal?: AbortSignal,
  ): Promise<readonly Product[]>;
  getSellerPayments(productId: number, signal?: AbortSignal): Promise<readonly SellerPayment[]>;
  getProductDetail(productId: number, signal?: AbortSignal): Promise<ProductDetail>;
  getProductIdByUuid(uuid: string, signal?: AbortSignal): Promise<number>;
  getProductPrice(productId: number, signal?: AbortSignal): Promise<ProductPrice>;
  getCommission(price: number, clientId: number, signal?: AbortSignal): Promise<ProductCommission>;
  respondNegotiation(
    productId: number,
    decision: NegotiationDecision,
    signal?: AbortSignal,
  ): Promise<void>;
  applyDiscount(
    productId: number,
    type: DiscountType,
    value: number,
    signal?: AbortSignal,
  ): Promise<ApplyDiscountResult>;
  removeDiscount(productId: number, signal?: AbortSignal): Promise<void>;
}
