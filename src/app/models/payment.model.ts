export interface Payment {
  id: number;
  orderId: number;
  amount: number;
  method: 'Edahabia' | 'CCP' | 'CashOnDelivery';
  status: 'Pending' | 'Paid' | 'Failed';
  transactionRef?: string;
  createdAt: string;
  paidAt?: string;
}

export interface CreatePaymentRequest {
  method: 'Edahabia' | 'CCP' | 'CashOnDelivery';
}