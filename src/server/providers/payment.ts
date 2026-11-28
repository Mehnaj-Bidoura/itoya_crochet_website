import crypto from 'node:crypto';

export interface InitiatePaymentInput {
  orderNumber: string;
  amountBdt: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  paymentMethod: 'bkash' | 'nagad' | 'card';
  callbackBaseUrl: string;
  idempotencyKey: string;
}

export interface InitiatePaymentResult {
  provider: string;
  mode: 'live' | 'sandbox';
  gatewayUrl: string;
  sessionToken: string;
  transactionId: string;
  rawPayload: Record<string, unknown>;
}

export interface ValidationResult {
  valid: boolean;
  status: 'VALID' | 'FAILED' | 'CANCELLED';
  transactionId: string;
  amountBdt: number;
  rawPayload: Record<string, unknown>;
}

export interface PaymentProvider {
  readonly name: string;
  initiatePayment(input: InitiatePaymentInput): Promise<InitiatePaymentResult>;
  verifySignature(payload: Record<string, string>, signature?: string): boolean;
  validateTransaction(
    transactionId: string,
    expectedAmountBdt: number,
    payload: Record<string, unknown>,
  ): Promise<ValidationResult>;
}

// Ephemeral fallback secret for local preview if PAYMENT_WEBHOOK_SECRET is unset
const EPHEMERAL_WEBHOOK_SECRET = crypto.randomBytes(32).toString('hex');

function getWebhookSecret(): string {
  return process.env.PAYMENT_WEBHOOK_SECRET || EPHEMERAL_WEBHOOK_SECRET;
}

export function signGatewayPayload(data: string): string {
  return crypto
    .createHmac('sha256', getWebhookSecret())
    .update(data)
    .digest('hex');
}

export function verifyHmacSignature(data: string, signature: string): boolean {
  const expected = signGatewayPayload(data);
  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(signature, 'utf8');
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export class SSLCommerzProvider implements PaymentProvider {
  readonly name = 'sslcommerz';

  private get credentials() {
    const storeId = process.env.SSLCOMMERZ_STORE_ID?.trim();
    const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD?.trim();
    const isSandbox = process.env.SSLCOMMERZ_IS_SANDBOX !== 'false';
    return { storeId, storePassword, isSandbox };
  }

  async initiatePayment(input: InitiatePaymentInput): Promise<InitiatePaymentResult> {
    const { storeId, storePassword, isSandbox } = this.credentials;
    const transactionId = `SSLC-${input.orderNumber}-${Date.now().toString(36).toUpperCase()}`;

    if (storeId && storePassword) {
      const endpoint = isSandbox
        ? 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php'
        : 'https://securepay.sslcommerz.com/gwprocess/v4/api.php';

      const form = new URLSearchParams({
        store_id: storeId,
        store_passwd: storePassword,
        total_amount: String(input.amountBdt),
        currency: 'BDT',
        tran_id: transactionId,
        success_url: `${input.callbackBaseUrl}/api/payments/callback/success`,
        fail_url: `${input.callbackBaseUrl}/api/payments/callback/fail`,
        cancel_url: `${input.callbackBaseUrl}/api/payments/callback/cancel`,
        ipn_url: `${input.callbackBaseUrl}/api/payments/ipn`,
        cus_name: input.customerName,
        cus_email: input.customerEmail || 'guest@itoya.studio',
        cus_phone: input.customerPhone,
        cus_add1: 'Bangladesh',
        cus_city: 'Dhaka',
        cus_country: 'Bangladesh',
        shipping_method: 'Courier',
        product_name: `itoya order ${input.orderNumber}`,
        product_category: 'Handmade Crafts',
        product_profile: 'general',
      });

      const response = await fetch(endpoint, {
        method: 'POST',
        body: form,
      });
      const json = (await response.json()) as Record<string, unknown>;
      if (json.status === 'SUCCESS' && typeof json.GatewayPageURL === 'string') {
        return {
          provider: this.name,
          mode: isSandbox ? 'sandbox' : 'live',
          gatewayUrl: json.GatewayPageURL,
          sessionToken: String(json.sessionkey || transactionId),
          transactionId,
          rawPayload: json,
        };
      }
      throw new Error(
        `Payment gateway error: ${String(json.failedreason || 'Could not initiate session')}`,
      );
    }

    // Signed sandbox gateway simulation when merchant keys are not yet configured in .env
    const payloadString = `${input.orderNumber}|${transactionId}|${input.amountBdt}|${input.paymentMethod}`;
    const signature = signGatewayPayload(payloadString);
    const params = new URLSearchParams({
      orderNumber: input.orderNumber,
      tranId: transactionId,
      amount: String(input.amountBdt),
      method: input.paymentMethod,
      sig: signature,
    });

    return {
      provider: this.name,
      mode: 'sandbox',
      gatewayUrl: `/gateway-sandbox?${params.toString()}`,
      sessionToken: signature,
      transactionId,
      rawPayload: {
        mode: 'sandbox-gateway',
        tran_id: transactionId,
        amount: input.amountBdt,
        currency: 'BDT',
        method: input.paymentMethod,
      },
    };
  }

  verifySignature(payload: Record<string, string>, signature?: string): boolean {
    if (!signature) return false;
    const data = `${payload.orderNumber || ''}|${payload.tranId || ''}|${payload.amount || ''}|${payload.method || ''}`;
    return verifyHmacSignature(data, signature);
  }

  async validateTransaction(
    transactionId: string,
    expectedAmountBdt: number,
    payload: Record<string, unknown>,
  ): Promise<ValidationResult> {
    const { storeId, storePassword, isSandbox } = this.credentials;
    const valId = typeof payload.val_id === 'string' ? payload.val_id : '';

    if (storeId && storePassword && valId) {
      const validationUrl = isSandbox
        ? 'https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php'
        : 'https://securepay.sslcommerz.com/validator/api/validationserverAPI.php';
      const url = `${validationUrl}?val_id=${encodeURIComponent(valId)}&store_id=${encodeURIComponent(storeId)}&store_passwd=${encodeURIComponent(storePassword)}&format=json`;
      const res = await fetch(url);
      const data = (await res.json()) as Record<string, unknown>;
      const paidAmount = Number(data.amount || 0);
      const isValid =
        (data.status === 'VALID' || data.status === 'VALIDATED') &&
        Math.round(paidAmount) >= expectedAmountBdt;
      return {
        valid: isValid,
        status: isValid ? 'VALID' : 'FAILED',
        transactionId,
        amountBdt: Math.round(paidAmount),
        rawPayload: data,
      };
    }

    const sig = typeof payload.sig === 'string' ? payload.sig : '';
    const orderNumber = typeof payload.orderNumber === 'string' ? payload.orderNumber : '';
    const method = typeof payload.method === 'string' ? payload.method : '';
    const amount = Number(payload.amount || 0);

    const sigOk = this.verifySignature(
      {
        orderNumber,
        tranId: transactionId,
        amount: String(amount),
        method,
      },
      sig,
    );

    const outcome = typeof payload.outcome === 'string' ? payload.outcome : 'success';
    if (!sigOk || outcome !== 'success' || amount < expectedAmountBdt) {
      return {
        valid: false,
        status: outcome === 'cancel' ? 'CANCELLED' : 'FAILED',
        transactionId,
        amountBdt: amount,
        rawPayload: payload,
      };
    }

    return {
      valid: true,
      status: 'VALID',
      transactionId,
      amountBdt: amount,
      rawPayload: payload,
    };
  }
}

export function getPaymentProvider(): PaymentProvider {
  return new SSLCommerzProvider();
}
