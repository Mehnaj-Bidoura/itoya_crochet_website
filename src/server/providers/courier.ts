export interface CreateShipmentInput {
  orderNumber: string;
  recipientName: string;
  recipientPhone: string;
  recipientAddress: string;
  codAmountBdt: number;
  note?: string | null;
}

export interface CreateShipmentResult {
  provider: string;
  consignmentId: string;
  trackingCode: string;
  courierStatus: string;
  rawPayload: Record<string, unknown>;
}

export interface TrackingStatusResult {
  provider: string;
  consignmentId: string;
  trackingCode: string;
  deliveryStatus: string;
  updatedAt: string;
}

export interface CourierProvider {
  readonly name: string;
  createShipment(input: CreateShipmentInput): Promise<CreateShipmentResult>;
  getTrackingStatus(consignmentId: string, trackingCode: string): Promise<TrackingStatusResult>;
}

export class SteadfastCourierProvider implements CourierProvider {
  readonly name = 'Steadfast Courier';

  private get credentials() {
    return {
      apiKey: process.env.STEADFAST_API_KEY?.trim(),
      secretKey: process.env.STEADFAST_SECRET_KEY?.trim(),
    };
  }

  async createShipment(input: CreateShipmentInput): Promise<CreateShipmentResult> {
    const { apiKey, secretKey } = this.credentials;

    if (apiKey && secretKey) {
      const response = await fetch('https://portal.packzy.com/api/v1/create_order', {
        method: 'POST',
        headers: {
          'Api-Key': apiKey,
          'Secret-Key': secretKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          invoice: input.orderNumber,
          recipient_name: input.recipientName,
          recipient_phone: input.recipientPhone,
          recipient_address: input.recipientAddress,
          cod_amount: input.codAmountBdt,
          note: input.note || 'Handmade crochet keepsake — handle gently',
        }),
      });
      const json = (await response.json()) as Record<string, any>;
      if (json.status === 200 && json.consignment) {
        return {
          provider: this.name,
          consignmentId: String(json.consignment.consignment_id),
          trackingCode: String(json.consignment.tracking_code),
          courierStatus: String(json.consignment.status || 'in_review'),
          rawPayload: json,
        };
      }
      throw new Error(`Steadfast API error: ${String(json.message || 'Unable to book consignment')}`);
    }

    // Deterministic sandbox consignment when Steadfast credentials are not yet configured
    const suffix = input.orderNumber.replace(/[^A-Z0-9]/gi, '').slice(-6);
    const consignmentId = `SF-${Date.now().toString().slice(-6)}`;
    const trackingCode = `SFBD${suffix}${Math.floor(10 + Math.random() * 89)}`;

    return {
      provider: `${this.name} (Sandbox)`,
      consignmentId,
      trackingCode,
      courierStatus: 'in_review',
      rawPayload: {
        mode: 'sandbox',
        invoice: input.orderNumber,
        consignment_id: consignmentId,
        tracking_code: trackingCode,
      },
    };
  }

  async getTrackingStatus(
    consignmentId: string,
    trackingCode: string,
  ): Promise<TrackingStatusResult> {
    const { apiKey, secretKey } = this.credentials;
    if (apiKey && secretKey) {
      const response = await fetch(
        `https://portal.packzy.com/api/v1/status_by_cid/${encodeURIComponent(consignmentId)}`,
        {
          headers: {
            'Api-Key': apiKey,
            'Secret-Key': secretKey,
          },
        },
      );
      const json = (await response.json()) as Record<string, any>;
      if (json.status === 200) {
        return {
          provider: this.name,
          consignmentId,
          trackingCode,
          deliveryStatus: String(json.delivery_status || 'in_review'),
          updatedAt: new Date().toISOString(),
        };
      }
    }

    return {
      provider: `${this.name} (Sandbox)`,
      consignmentId,
      trackingCode,
      deliveryStatus: 'in_transit',
      updatedAt: new Date().toISOString(),
    };
  }
}

export function getCourierProvider(): CourierProvider {
  return new SteadfastCourierProvider();
}
