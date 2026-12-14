import { BarbershopConfig, ServiceItem } from '../types/barbershop';

export const HERO_IMAGE_URL = '/src/assets/images/hero_barbershop_1797248180639.jpg';
export const CRAFT_IMAGE_URL = '/src/assets/images/barber_tools_craft_1797248180716.jpg';

export const DEFAULT_CONFIG: BarbershopConfig = {
  shopName: 'Britos Barbearia',
  whatsappNumber: '11999999999',
  address: 'Av. Doutor Luiz de Almeida, 330',
  neighborhood: 'Vila Guilhermina, Montes Claros – MG, 39400-466',
  hoursLabel: 'Seg e Qua 09h–19h · Qui e Sex 09h–20h · Sáb 08h–18h',
  openHour: 9,
  closeHour: 19,
  slotIntervalMin: 30,
};

export const WEEKLY_SCHEDULE: Array<{ day: string; hours: string; isOpen: boolean }> = [
  { day: 'Segunda-feira', hours: '09h às 19h', isOpen: true },
  { day: 'Terça-feira', hours: 'Fechado', isOpen: false },
  { day: 'Quarta-feira', hours: '09h às 19h', isOpen: true },
  { day: 'Quinta-feira', hours: '09h às 20h', isOpen: true },
  { day: 'Sexta-feira', hours: '09h às 20h', isOpen: true },
  { day: 'Sábado', hours: '08h às 18h', isOpen: true },
  { day: 'Domingo', hours: 'Fechado', isOpen: false },
];

export const AMENITIES: Array<{ title: string; detail: string }> = [
  {
    title: 'Pagamentos facilitados',
    detail: 'Aceitamos cartão de crédito, cartão de débito e pagamento por aproximação (NFC).',
  },
  {
    title: 'Acessibilidade e estrutura',
    detail: 'Entrada acessível para todos os clientes e banheiro disponível no local.',
  },
  {
    title: 'Atendimento infantil',
    detail: 'Cuidado especial para cortes infantis em ambiente tranquilo e familiar.',
  },
  {
    title: 'Horário marcado',
    detail: 'Recomenda-se agendar seu horário pelo Web Zap para evitar espera na bancada.',
  },
];

export const SERVICES: ServiceItem[] = [
  {
    id: 'corte-classico',
    order: '01',
    name: 'Corte Clássico',
    description: 'Corte tradicional na tesoura ou máquina com acabamento alinhado e finalização.',
    durationMin: 40,
    priceCents: 3500,
    category: 'Cabelo',
  },
  {
    id: 'barba',
    order: '02',
    name: 'Barba',
    description: 'Modelagem e alinhamento completo da barba com acabamento preciso na navalha.',
    durationMin: 25,
    priceCents: 2000,
    category: 'Barba',
  },
  {
    id: 'pezinho-barba',
    order: '03',
    name: 'Pezinho e Barba',
    description: 'Manutenção dos contornos do cabelo, nuca, costeletas e alinhamento da barba.',
    durationMin: 30,
    priceCents: 2500,
    category: 'Acabamento',
  },
  {
    id: 'combo-completo',
    order: '04',
    name: 'Corte + Barba',
    description: 'Pacote completo para sair alinhado: corte clássico e modelagem completa da barba.',
    durationMin: 50,
    priceCents: 4000,
    category: 'Combo',
  },
  {
    id: 'combo-sobrancelha',
    order: '05',
    name: 'Corte + Barba + Sobrancelha na Navalha',
    description: 'Atendimento completo com corte, barba alinhada e limpeza da sobrancelha na navalha.',
    durationMin: 60,
    priceCents: 4500,
    category: 'Combo',
  },
];
