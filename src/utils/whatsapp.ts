import { DayOption, ServiceItem } from '../types/barbershop';

export function formatBRL(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function formatPhoneDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}

export function normalizeBrazilianWhatsApp(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('55') && digits.length >= 12) {
    return digits;
  }
  return `55${digits}`;
}

export function toLocalDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateBR(dateISO: string): string {
  const parts = dateISO.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateISO;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  const weekday = date.toLocaleDateString('pt-BR', { weekday: 'long' });
  const capitalized = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  const dd = String(parts[2]).padStart(2, '0');
  const mm = String(parts[1]).padStart(2, '0');
  return `${capitalized}, ${dd}/${mm}/${parts[0]}`;
}

export function getHoursForDateISO(
  dateISO: string
): { openHour: number; closeHour: number; label: string } | null {
  const parts = dateISO.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  const dow = date.getDay();
  if (dow === 1 || dow === 3) {
    return { openHour: 9, closeHour: 19, label: '09h às 19h' };
  }
  if (dow === 4 || dow === 5) {
    return { openHour: 9, closeHour: 20, label: '09h às 20h' };
  }
  if (dow === 6) {
    return { openHour: 8, closeHour: 18, label: '08h às 18h' };
  }
  return null;
}

export function isClosedDayISO(dateISO: string): boolean {
  return getHoursForDateISO(dateISO) === null;
}

export function getUpcomingOpenDays(count = 7): DayOption[] {
  const days: DayOption[] = [];
  const cursor = new Date();
  const todayISO = toLocalDateISO(cursor);

  const weekdayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  let safety = 0;
  while (days.length < count && safety < 28) {
    const dateISO = toLocalDateISO(cursor);
    const dayHours = getHoursForDateISO(dateISO);
    if (dayHours !== null) {
      const dayOfWeek = cursor.getDay();
      const dd = String(cursor.getDate()).padStart(2, '0');
      const mm = String(cursor.getMonth() + 1).padStart(2, '0');
      const isToday = dateISO === todayISO;
      days.push({
        dateISO,
        weekdayShort: isToday ? 'Hoje' : weekdayNames[dayOfWeek],
        dayMonth: `${dd}/${mm}`,
        fullLabel: formatDateBR(dateISO),
        isToday,
      });
    }
    cursor.setDate(cursor.getDate() + 1);
    safety += 1;
  }

  return days;
}

export function generateTimeSlots(openHour: number, closeHour: number, intervalMin: number): string[] {
  const slots: string[] = [];
  const startMinutes = openHour * 60;
  const endMinutes = closeHour * 60 - intervalMin;

  for (let mins = startMinutes; mins <= endMinutes; mins += intervalMin) {
    const hh = String(Math.floor(mins / 60)).padStart(2, '0');
    const mm = String(mins % 60).padStart(2, '0');
    slots.push(`${hh}:${mm}`);
  }
  return slots;
}

export function isPastTimeSlot(dateISO: string, timeSlot: string): boolean {
  const now = new Date();
  const todayISO = toLocalDateISO(now);
  if (dateISO !== todayISO) {
    return dateISO < todayISO;
  }
  const [h, m] = timeSlot.split(':').map(Number);
  const slotMinutes = h * 60 + m;
  const currentMinutes = now.getHours() * 60 + now.getMinutes() + 15;
  return slotMinutes <= currentMinutes;
}

interface MessageParams {
  shopName: string;
  clientName: string;
  clientPhone: string;
  services: ServiceItem[];
  dateISO: string;
  timeSlot: string;
  totalCents: number;
  totalDurationMin: number;
  notes: string;
}

export function buildBookingMessage(params: MessageParams): string {
  const serviceList =
    params.services.length > 0
      ? params.services.map((s) => s.name).join(' + ')
      : 'A definir';

  const lines = [
    `Olá, equipe da ${params.shopName}! Gostaria de confirmar um agendamento:`,
    '',
    `Cliente: ${params.clientName.trim() || 'Não informado'}`,
  ];

  if (params.clientPhone.trim()) {
    lines.push(`Contato: ${params.clientPhone.trim()}`);
  }

  lines.push(
    `Serviço: ${serviceList}`,
    `Data: ${formatDateBR(params.dateISO)}`,
    `Horário: ${params.timeSlot}`,
    `Duração estimada: ${params.totalDurationMin} min`,
    `Valor estimado: ${formatBRL(params.totalCents)}`
  );

  if (params.notes.trim()) {
    lines.push(`Observação: ${params.notes.trim()}`);
  }

  lines.push('', 'Aguardo confirmação do horário. Obrigado!');
  return lines.join('\n');
}

export function buildWebZapUrl(whatsappNumber: string, message: string): string {
  const cleanPhone = normalizeBrazilianWhatsApp(whatsappNumber);
  return `https://web.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(message)}`;
}

export function buildWaMeUrl(whatsappNumber: string, message: string): string {
  const cleanPhone = normalizeBrazilianWhatsApp(whatsappNumber);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}
