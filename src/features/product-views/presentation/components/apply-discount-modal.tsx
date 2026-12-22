'use client';

import { useEffect, useState } from 'react';
import { Icon } from '@iconify/react';

import { HttpError } from '@/src/shared/domain/errors';
import { Modal } from '@/src/shared/ui/modal';
import { useToast } from '@/src/shared/ui/toast';
import { calculateSellerPriceBreakdown } from '@/src/features/product-views/domain/price-breakdown';
import type { DiscountType } from '@/src/features/product-views/domain/product-view-repository';
import { useApplyDiscount } from '../hooks/use-apply-discount';
import { useCommission } from '../hooks/use-commission';

const currencyFormatter = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  maximumFractionDigits: 0,
});

const PRICE_DEBOUNCE_MS = 400;
// Espejo de la regla del API (domain/discount/minimumDiscount), que es quien manda.
const MINIMUM_DISCOUNT_PERCENT = 5;
const SUCCESS_MESSAGE = 'Descuento aplicado correctamente';
const GENERIC_ERROR_MESSAGE = 'No se pudo aplicar el descuento. Intenta de nuevo.';

interface ApplyDiscountModalProps {
  open: boolean;
  productId: number;
  clientId: number;
  currentPrice: number;
  commissionAmount: number;
  onClose: () => void;
  // Descuento activo existente (o null si no hay). El valor es el porcentaje
  // cuando es 'percentage' y el monto fijo cuando es 'fixed'.
  existingDiscountType?: DiscountType | null;
  existingDiscountValue?: number;
}

function resolveErrorMessage(error: unknown): string {
  if (error instanceof HttpError && isMessageBody(error.body)) {
    return error.body.message;
  }
  return GENERIC_ERROR_MESSAGE;
}

function isMessageBody(body: unknown): body is { message: string } {
  return (
    typeof body === 'object' &&
    body !== null &&
    'message' in body &&
    typeof (body as { message: unknown }).message === 'string'
  );
}

export function ApplyDiscountModal({
  open,
  productId,
  clientId,
  currentPrice,
  commissionAmount,
  onClose,
  existingDiscountType = null,
  existingDiscountValue = 0,
}: ApplyDiscountModalProps) {
  // Preselecciona el descuento activo. El componente se remonta al abrir
  // (via `key` en el padre), así que el inicializador corre con props frescas.
  const [discountType, setDiscountType] = useState<DiscountType>(
    existingDiscountType ?? 'percentage',
  );
  const [rawValue, setRawValue] = useState(
    existingDiscountType && existingDiscountValue > 0 ? String(existingDiscountValue) : '',
  );
  const { showToast } = useToast();
  const applyDiscount = useApplyDiscount();

  const willReplaceExisting =
    existingDiscountType !== null && discountType !== existingDiscountType;
  const existingTypeLabel = existingDiscountType === 'percentage' ? 'porcentaje' : 'monto fijo';

  const isPercentage = discountType === 'percentage';
  const numericValue = Number(rawValue);
  const hasValue = rawValue.trim() !== '' && Number.isFinite(numericValue) && numericValue > 0;
  const minimumAmount = Math.ceil((currentPrice * MINIMUM_DISCOUNT_PERCENT) / 100);
  const isBelowMinimum =
    hasValue &&
    (isPercentage
      ? numericValue < MINIMUM_DISCOUNT_PERCENT
      : Math.round(numericValue) < minimumAmount);
  const hasValidValue = hasValue && !isBelowMinimum;

  const appliedValue = hasValue ? numericValue : null;
  const { finalPrice } = calculateSellerPriceBreakdown(currentPrice, {
    fixedDiscount: isPercentage ? null : appliedValue,
    percentageDiscount: isPercentage ? appliedValue : null,
  });

  // Commission is charged on the discounted price and its rate depends on the
  // amount, so the undiscounted one cannot be reused: the preview asks the API
  // again for the final price that would be saved.
  const [debouncedFinalPrice, setDebouncedFinalPrice] = useState(finalPrice);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedFinalPrice(finalPrice), PRICE_DEBOUNCE_MS);
    return () => clearTimeout(timeout);
  }, [finalPrice]);

  const { data: previewCommission } = useCommission(
    debouncedFinalPrice,
    clientId,
    open && debouncedFinalPrice > 0,
  );
  const isPreviewStale = debouncedFinalPrice !== finalPrice;
  const estimatedProfit =
    !isPreviewStale && previewCommission
      ? previewCommission.sellerNet
      : Math.max(finalPrice - commissionAmount, 0);

  function resetAndClose() {
    setDiscountType('percentage');
    setRawValue('');
    applyDiscount.reset();
    onClose();
  }

  function handleSave() {
    if (!hasValidValue || applyDiscount.isPending) return;

    applyDiscount.mutate(
      { productId, type: discountType, value: numericValue },
      {
        onSuccess: () => {
          showToast(SUCCESS_MESSAGE);
          resetAndClose();
        },
        onError: (error) => showToast(resolveErrorMessage(error), 'error'),
      },
    );
  }

  return (
    <Modal open={open} label="Agregar descuento" onClose={resetAndClose}>
      <button
        type="button"
        aria-label="Cerrar"
        onClick={resetAndClose}
        className="absolute top-6 right-6 flex size-8 items-center justify-center rounded-full bg-neutral-100 text-neutral-500 transition-colors hover:cursor-pointer hover:text-neutral-900"
      >
        <Icon icon="ion:close-outline" className="size-5" />
      </button>

      <h2 className="text-center text-xl font-semibold text-neutral-900">Agregar descuento</h2>

      <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5">
        <Icon
          icon="ion:information-circle-outline"
          className="mt-0.5 size-4 shrink-0 text-amber-700"
        />
        <p className="text-xs leading-5 text-amber-800">
          Una vez agregado el descuento, no se puede modificar ni eliminar por este medio. Para
          realizar cualquier cambio, es necesario contactar a Atención a Sellers.
        </p>
      </div>

      <div className="mt-5 flex gap-1 rounded-full bg-neutral-100 p-1">
        <button
          type="button"
          onClick={() => setDiscountType('percentage')}
          className={`flex-1 rounded-full py-2 text-sm font-medium transition-colors ${isPercentage
              ? 'border border-neutral-200 bg-white text-neutral-900 shadow-sm'
              : 'text-neutral-400'
            }`}
        >
          %
        </button>
        <button
          type="button"
          onClick={() => setDiscountType('fixed')}
          className={`flex-1 rounded-full py-2 text-sm font-medium transition-colors ${!isPercentage
              ? 'border border-neutral-200 bg-white text-neutral-900 shadow-sm'
              : 'text-neutral-400'
            }`}
        >
          $
        </button>
      </div>

      {willReplaceExisting ? (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5">
          <Icon
            icon="ion:information-circle-outline"
            className="mt-0.5 size-4 shrink-0 text-amber-700"
          />
          <p className="text-xs text-amber-800">
            Ya tienes un descuento por {existingTypeLabel} activo. Al aplicar este se eliminará el
            anterior.
          </p>
        </div>
      ) : null}

      <label className="mt-5 block">
        <span className="text-sm font-medium text-neutral-900">Descuento</span>
        <div className="focus-within:border-brand mt-2 flex items-center gap-2 rounded-xl border border-neutral-300 px-4 py-3">
          <span className="text-sm font-medium text-neutral-500">{isPercentage ? '%' : '$'}</span>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            value={rawValue}
            onChange={(event) => setRawValue(event.target.value)}
            placeholder="0"
            className="w-full bg-transparent text-lg text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
          />
        </div>
        <span className={`mt-1 block text-xs ${isBelowMinimum ? 'text-red-600' : 'text-neutral-400'}`}>
          El descuento mínimo es del {MINIMUM_DISCOUNT_PERCENT}%
          {isPercentage ? '' : ` (${currencyFormatter.format(minimumAmount)})`}
        </span>
      </label>

      <div className="mt-5 space-y-2 rounded-xl bg-neutral-50 p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-neutral-500">Precio Actual</span>
          <span className="text-sm font-semibold text-neutral-900">
            {currencyFormatter.format(currentPrice)}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-neutral-500">Precio Final</span>
          <span className="text-sm font-semibold text-neutral-900">
            {currencyFormatter.format(finalPrice)}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-neutral-500">Tu Ganancia</span>
          <span className="text-sm font-semibold text-neutral-900">
            {currencyFormatter.format(estimatedProfit)}
          </span>
        </div>
      </div>

      <div className="mt-6 flex justify-center">
        <button
          type="button"
          onClick={handleSave}
          disabled={!hasValidValue || applyDiscount.isPending}
          className="bg-brand flex items-center justify-center gap-2 rounded-full px-10 py-3 text-sm font-medium text-white disabled:opacity-50"
        >
          {applyDiscount.isPending ? (
            <Icon icon="ion:sync-outline" className="size-4 animate-spin" />
          ) : null}
          Guardar
        </button>
      </div>
    </Modal>
  );
}
