export type CashFlowType = 'entrada' | 'saida';

export type CashFlowCategory =
  | 'Serviço'
  | 'Produto'
  | 'Insumo'
  | 'Aluguel e Contas'
  | 'Manutenção'
  | 'Retirada'
  | 'Outros';

export type PaymentMethod =
  | 'Dinheiro'
  | 'Pix'
  | 'Cartão de Crédito'
  | 'Cartão de Débito'
  | 'Aproximação (NFC)';

export interface CashFlowEntry {
  id: string;
  ownerId: string;
  type: CashFlowType;
  description: string;
  category: CashFlowCategory;
  paymentMethod: PaymentMethod;
  amountCents: number;
  entryDate: string;
  notes: string;
  createdAtMs: number;
}

export const CASHFLOW_CATEGORIES: CashFlowCategory[] = [
  'Serviço',
  'Produto',
  'Insumo',
  'Aluguel e Contas',
  'Manutenção',
  'Retirada',
  'Outros',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Dinheiro',
  'Pix',
  'Cartão de Crédito',
  'Cartão de Débito',
  'Aproximação (NFC)',
];
