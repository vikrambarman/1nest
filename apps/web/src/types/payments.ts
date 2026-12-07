export interface CustomerPayment {
    id: string;
    paymentNumber: string;
    purpose: string;
    method: string;
    status: string;
    amount: string;
    currency: string;
    createdAt: string;
    paidAt: string | null;
    invoice: {
        id: string;
        invoiceNumber: string;
    } | null;
    request?: {
        reference: string;
        service: {
            name: string;
        };
    } | null;
    estimate?: {
        estimateNumber: string;
    } | null;
}

export interface CustomerPaymentDetail extends CustomerPayment {
    gatewayOrderId: string | null;
    request?: {
        reference: string;
        customerName: string;
        customerPhone: string;
        service: {
            name: string;
        };
    } | null;
}