'use client';

import { useEffect, useState, type FormEvent } from 'react';

import { Modal } from '@/src/shared/ui/modal';
import { useCommission } from '../hooks/use-commission';
import { formatNegotiationPrice } from './negotiation-state';

const PRICE_DEBOUNCE_MS = 500;
const MAX_COUNTER_PRICE = 999_999_999;
const MAX_COUNTER_REASON_LENGTH = 2000;

interface CounterOfferModalProps {
  clientId: number;
  ragPrice: number | null;
  isPending: boolean;
  hasError: boolean;
  onClose: () => void;
  onSubmit: (price: number, reason: string) => void;
}

export function CounterOfferModal({
  clientId,
  ragPrice,
  isPending,
  hasError,
  onClose,
  onSubmit,
}: CounterOfferModalProps): React.JSX.Element {
  const [rawPrice, setRawPrice] = useState('');
  const [rawReason, setRawReason] = useState('');
  const [debouncedPrice, setDebouncedPrice] = useState<number | null>(null);
  const price = Number(rawPrice);
  const reason = rawReason.trim();
  const validPrice =
    Number.isFinite(price) &&
    price > 0 &&
    price <= MAX_COUNTER_PRICE &&
    Number(price.toFixed(2)) === price
      ? price
      : null;
  const isReasonValid = reason.length > 0 && reason.length <= MAX_COUNTER_REASON_LENGTH;

  useEffect(() => {
    if (validPrice === null) return;
    const timeout = setTimeout(() => setDebouncedPrice(validPrice), PRICE_DEBOUNCE_MS);
    return () => clearTimeout(timeout);
  }, [validPrice]);

  const showPreview = validPrice !== null && validPrice === debouncedPrice;
  const preview = useCommission(debouncedPrice ?? 0, clientId, showPreview);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (validPrice === null || !isReasonValid || isPending) return;
    onSubmit(validPrice, reason);
  }

  return (
    <Modal open label="Renegociar" onClose={onClose}>
      <form className="space-y-4" noValidate onSubmit={handleSubmit}>
        <h2 className="text-center text-xl font-semibold text-neutral-900">Renegociar</h2>
        <p className="rounded-xl bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
          Esta es tu única contrapropuesta
        </p>
        <p className="text-sm text-neutral-600">
          Oferta de RAG:{' '}
          <strong className="text-neutral-900">{formatNegotiationPrice(ragPrice)}</strong>
        </p>
        <label className="block text-sm font-medium text-neutral-900">
          Precio propuesto
          <input
            type="number"
            inputMode="decimal"
            min={0.01}
            max={MAX_COUNTER_PRICE}
            step={0.01}
            value={rawPrice}
            onChange={(event) => setRawPrice(event.target.value)}
            aria-invalid={rawPrice !== '' && validPrice === null}
            aria-describedby="counter-price-hint"
            disabled={isPending}
            className="focus:border-brand mt-2 w-full rounded-xl border border-neutral-300 px-4 py-3"
          />
        </label>
        <p id="counter-price-hint" className="text-xs text-neutral-600">
          Ingresa un precio mayor a $0 y de hasta $999,999,999, con máximo dos decimales.
        </p>
        <label className="block text-sm font-medium text-neutral-900">
          Motivo de la contrapropuesta
          <textarea
            value={rawReason}
            onChange={(event) => setRawReason(event.target.value)}
            aria-invalid={rawReason !== '' && !isReasonValid}
            aria-describedby="counter-reason-hint"
            rows={3}
            disabled={isPending}
            className="focus:border-brand mt-2 w-full rounded-xl border border-neutral-300 px-4 py-3"
          />
        </label>
        <p id="counter-reason-hint" className="text-xs text-neutral-600">
          Escribe entre 1 y 2,000 caracteres.
        </p>
        <p
          aria-live="polite"
          className="rounded-xl bg-neutral-50 px-3 py-2.5 text-sm text-neutral-700"
        >
          Ganancia estimada:{' '}
          <strong className="text-neutral-900">
            {showPreview && preview.isError
              ? 'No disponible'
              : showPreview && preview.data
                ? formatNegotiationPrice(preview.data.sellerNet)
                : validPrice !== null
                  ? 'Calculando…'
                  : '—'}
          </strong>
        </p>
        {hasError ? (
          <p role="alert" className="text-sm text-red-700">
            No se pudo enviar la contrapropuesta. Intenta de nuevo.
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="rounded-full bg-neutral-200 px-4 py-3 text-sm font-medium text-neutral-900 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={validPrice === null || !isReasonValid || isPending}
            className="bg-brand rounded-full px-4 py-3 text-sm font-medium text-white disabled:opacity-50"
          >
            {isPending ? 'Enviando…' : 'Enviar contrapropuesta'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
