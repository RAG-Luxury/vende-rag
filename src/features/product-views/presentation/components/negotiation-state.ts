import type { ProductDetail } from '@/src/features/product-views/domain/product-view-repository';

const NEGOTIATION_CODE = 2;
const RENEGOTIATION_CODE = 5;

interface NegotiationState {
  kind: 'inactive' | 'initial' | 'waiting' | 'final';
  price: number | null;
  canAccept: boolean;
  canCounter: boolean;
}

export function resolveNegotiationState(product: ProductDetail | undefined): NegotiationState {
  if (product?.statusCode === NEGOTIATION_CODE) {
    const hasOffer = product.negotiationPrice !== null && product.negotiationPrice > 0;
    const hasCounter = product.counterOfferPrice !== null || product.wasRenegotiated;
    return {
      kind: 'initial',
      price: product.negotiationPrice ?? product.salePrice,
      canAccept: hasOffer,
      canCounter: hasOffer && !hasCounter,
    };
  }

  if (product?.statusCode === RENEGOTIATION_CODE) {
    const finalPrice = product.finalOfferPrice;
    if (finalPrice !== null && finalPrice > 0) {
      return { kind: 'final', price: finalPrice, canAccept: true, canCounter: false };
    }
    return {
      kind: 'waiting',
      price: product.counterOfferPrice,
      canAccept: false,
      canCounter: false,
    };
  }

  return { kind: 'inactive', price: null, canAccept: false, canCounter: false };
}

const negotiationCurrency = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
});

export function formatNegotiationPrice(value: number | null): string {
  return value === null ? '—' : negotiationCurrency.format(value);
}
