export interface ServiceItem {
  id: string;
  order: string;
  name: string;
  description: string;
  durationMin: number;
  priceCents: number;
  category: 'Cabelo' | 'Barba' | 'Combo' | 'Acabamento';
}

export interface BarbershopConfig {
  shopName: string;
  whatsappNumber: string;
  address: string;
  neighborhood: string;
  hoursLabel: string;
  openHour: number;
  closeHour: number;
  slotIntervalMin: number;
}

export interface BookingRecord {
  id: string;
  clientName: string;
  clientPhone: string;
  serviceIds: string[];
  serviceNames: string[];
  dateISO: string;
  timeSlot: string;
  totalCents: number;
  totalDurationMin: number;
  notes: string;
  createdAt: string;
  whatsappUrl: string;
}

export interface DayOption {
  dateISO: string;
  weekdayShort: string;
  dayMonth: string;
  fullLabel: string;
  isToday: boolean;
}
