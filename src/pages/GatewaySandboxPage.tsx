import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { formatBdt } from '../lib/pricing';

export function GatewaySandboxPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const orderNumber = params.get('orderNumber') || '';
  const tranId = params.get('tranId') || '';
  const amount = Number(params.get('amount') || 0);
  const method = params.get('method') || 'bkash';
  const sig = params.get('sig') || '';

  const settle = async (outcome: 'success' | 'fail' | 'cancel') => {
    setProcessing(true);
    setError(null);
    try {
      const res = await fetch('/api/payments/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber,
          tranId,
          amount,
          method,
          sig,
          outcome,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Payment verification failed');
      }
      navigate(
        `/checkout?order=${encodeURIComponent(orderNumber)}&payment=${outcome}`,
      );
    } catch (err: any) {
      setError(err?.message || 'Unable to verify payment');
      setProcessing(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-16">
      <div className="rounded-[24px] bg-[#FFF9F0] border border-[#DCC1B8] p-8 space-y-6">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-7 h-7 text-[#70886F]" />
          <div>
            <p className="text-xs font-bold text-[#70886F]">
              SSLCommerz Sandbox Checkout
            </p>
            <h1 className="font-display text-3xl font-semibold text-[#604C45]">
              Verify {method.toUpperCase()} payment
            </h1>
          </div>
        </div>

        <div className="rounded-2xl bg-[#EDE3D5]/60 border border-[#DCC1B8] p-4 space-y-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-[#6F5A52]">Order reference</span>
            <strong className="tabular-nums">{orderNumber}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6F5A52]">Transaction ID</span>
            <span className="tabular-nums text-xs">{tranId}</span>
          </div>
          <div className="flex justify-between pt-2 border-t border-dashed border-[#DCC1B8] text-base">
            <span className="font-bold">Payable amount</span>
            <strong className="tabular-nums">{formatBdt(amount, 'en')}</strong>
          </div>
        </div>

        <p className="text-xs text-[#6F5A52] leading-relaxed">
          Running in signed sandbox mode because live SSLCommerz merchant keys
          are not configured in environment variables yet. Signatures are
          verified server-side with HMAC-SHA256 and idempotency protection.
        </p>

        {error && (
          <p className="text-xs font-bold text-[#BA1A1A]">{error}</p>
        )}

        <div className="space-y-2.5">
          <button
            type="button"
            disabled={processing}
            onClick={() => settle('success')}
            className="itoya-btn-primary w-full py-3 text-sm cursor-pointer"
          >
            {processing ? 'Validating...' : 'Authorize & complete payment'}
          </button>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={processing}
              onClick={() => settle('fail')}
              className="itoya-btn-secondary py-2.5 text-xs cursor-pointer"
            >
              Simulate failure
            </button>
            <button
              type="button"
              disabled={processing}
              onClick={() => settle('cancel')}
              className="itoya-btn-secondary py-2.5 text-xs cursor-pointer"
            >
              Cancel payment
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
