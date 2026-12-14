import { useMemo, useState } from 'react';
import { Calendar, Check, Copy, ExternalLink, MessageSquare, Settings, Trash2 } from 'lucide-react';
import { SERVICES } from '../data/barbershopData';
import { BarbershopConfig, BookingRecord } from '../types/barbershop';
import {
  buildBookingMessage,
  buildWaMeUrl,
  buildWebZapUrl,
  formatBRL,
  formatDateBR,
  formatPhoneDisplay,
  generateTimeSlots,
  getHoursForDateISO,
  getUpcomingOpenDays,
  isClosedDayISO,
  isPastTimeSlot,
  toLocalDateISO,
} from '../utils/whatsapp';

interface BookingSchedulerProps {
  config: BarbershopConfig;
  selectedServiceIds: string[];
  onToggleService: (serviceId: string) => void;
  bookings: BookingRecord[];
  onAddBooking: (booking: BookingRecord) => void;
  onRemoveBooking: (bookingId: string) => void;
  onOpenConfig: () => void;
}

export function BookingScheduler({
  config,
  selectedServiceIds,
  onToggleService,
  bookings,
  onAddBooking,
  onRemoveBooking,
  onOpenConfig,
}: BookingSchedulerProps) {
  const openDays = useMemo(() => getUpcomingOpenDays(7), []);

  const initialDate = useMemo(() => {
    const firstDay = openDays[0];
    if (!firstDay) return toLocalDateISO(new Date());
    const dayHours = getHoursForDateISO(firstDay.dateISO);
    const daySlots = dayHours
      ? generateTimeSlots(dayHours.openHour, dayHours.closeHour, config.slotIntervalMin)
      : [];
    const hasAvailableToday = daySlots.some((slot) => !isPastTimeSlot(firstDay.dateISO, slot));
    if (hasAvailableToday) return firstDay.dateISO;
    return openDays[1]?.dateISO ?? firstDay.dateISO;
  }, [openDays, config.slotIntervalMin]);

  const [selectedDateISO, setSelectedDateISO] = useState<string>(initialDate);

  const selectedDayHours = useMemo(() => getHoursForDateISO(selectedDateISO), [selectedDateISO]);

  const allSlots = useMemo(() => {
    if (!selectedDayHours) return [];
    return generateTimeSlots(
      selectedDayHours.openHour,
      selectedDayHours.closeHour,
      config.slotIntervalMin
    );
  }, [selectedDayHours, config.slotIntervalMin]);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('');
  const [clientName, setClientName] = useState<string>('');
  const [clientPhone, setClientPhone] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [validationError, setValidationError] = useState<string>('');
  const [copiedMessage, setCopiedMessage] = useState<boolean>(false);
  const [lastCreatedId, setLastCreatedId] = useState<string | null>(null);

  const selectedServices = useMemo(
    () => SERVICES.filter((s) => selectedServiceIds.includes(s.id)),
    [selectedServiceIds]
  );

  const totalCents = useMemo(
    () => selectedServices.reduce((acc, s) => acc + s.priceCents, 0),
    [selectedServices]
  );

  const totalDurationMin = useMemo(
    () => selectedServices.reduce((acc, s) => acc + s.durationMin, 0),
    [selectedServices]
  );

  const bookedSlotsForSelection = useMemo(() => {
    const occupied = new Set<string>();
    for (const b of bookings) {
      if (b.dateISO === selectedDateISO) {
        occupied.add(b.timeSlot);
      }
    }
    return occupied;
  }, [bookings, selectedDateISO]);

  const isSelectedClosed = isClosedDayISO(selectedDateISO);

  const availableSlotCount = useMemo(() => {
    if (isSelectedClosed) return 0;
    return allSlots.filter(
      (slot) => !isPastTimeSlot(selectedDateISO, slot) && !bookedSlotsForSelection.has(slot)
    ).length;
  }, [allSlots, selectedDateISO, bookedSlotsForSelection, isSelectedClosed]);

  const previewMessage = useMemo(
    () =>
      buildBookingMessage({
        shopName: config.shopName,
        clientName,
        clientPhone,
        services: selectedServices,
        dateISO: selectedDateISO,
        timeSlot: selectedTimeSlot || 'A definir',
        totalCents,
        totalDurationMin,
        notes,
      }),
    [
      config.shopName,
      clientName,
      clientPhone,
      selectedServices,
      selectedDateISO,
      selectedTimeSlot,
      totalCents,
      totalDurationMin,
      notes,
    ]
  );

  const webZapUrl = useMemo(
    () => buildWebZapUrl(config.whatsappNumber, previewMessage),
    [config.whatsappNumber, previewMessage]
  );

  const waMeUrl = useMemo(
    () => buildWaMeUrl(config.whatsappNumber, previewMessage),
    [config.whatsappNumber, previewMessage]
  );

  const isFormReady =
    selectedServices.length > 0 &&
    Boolean(selectedDateISO) &&
    !isSelectedClosed &&
    Boolean(selectedTimeSlot) &&
    clientName.trim().length >= 2;

  function validateBooking(): string | null {
    if (selectedServices.length === 0) {
      return 'Selecione pelo menos um serviço antes de enviar.';
    }
    if (!selectedDateISO || isSelectedClosed) {
      return 'Escolha uma data em que a barbearia esteja aberta (seg, qua, qui, sex ou sáb).';
    }
    if (!selectedTimeSlot) {
      return 'Escolha um horário disponível na grade.';
    }
    if (bookedSlotsForSelection.has(selectedTimeSlot)) {
      return 'Este horário acabou de ser reservado. Selecione outro horário.';
    }
    if (clientName.trim().length < 2) {
      return 'Informe seu nome para o barbeiro identificar seu horário.';
    }
    return null;
  }

  function handleSendWebZap(event: React.MouseEvent<HTMLAnchorElement>) {
    const error = validateBooking();
    if (error) {
      event.preventDefault();
      setValidationError(error);
      return;
    }

    setValidationError('');
    const newId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const record: BookingRecord = {
      id: newId,
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      serviceIds: selectedServices.map((s) => s.id),
      serviceNames: selectedServices.map((s) => s.name),
      dateISO: selectedDateISO,
      timeSlot: selectedTimeSlot,
      totalCents,
      totalDurationMin,
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
      whatsappUrl: webZapUrl,
    };
    onAddBooking(record);
    setLastCreatedId(newId);
  }

  async function handleCopyMessage() {
    const error = validateBooking();
    if (error) {
      setValidationError(error);
      return;
    }
    setValidationError('');
    try {
      await navigator.clipboard.writeText(previewMessage);
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 2200);
    } catch {
      setValidationError('Não foi possível copiar automaticamente. Selecione o texto da prévia.');
    }
  }

  const todayISO = toLocalDateISO(new Date());

  return (
    <section id="agendar" className="border-b border-white/10">
      <div className="mx-auto max-w-[1200px] px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="space-y-2 max-w-xl">
            <h2
              className="font-display text-3xl font-semibold tracking-tight text-[#F5F3EE]"
              style={{ textWrap: 'balance' }}
            >
              02. Agendar horário pelo Web Zap
            </h2>
            <p className="text-sm leading-relaxed text-[#A8A29E]">
              Monte seu atendimento abaixo. Ao finalizar, o WhatsApp Web abre com todos os detalhes
              preenchidos para confirmação imediata com a barbearia.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenConfig}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#1A1917] px-4 py-2.5 text-xs font-medium text-[#D6D3CD] hover:border-white/30 hover:text-[#F5F3EE] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C98A3A]"
          >
            <Settings className="w-3.5 h-3.5 text-[#C98A3A]" aria-hidden="true" />
            <span>Configurar WhatsApp da Loja</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-8">
            <div className="rounded-xl border border-white/10 bg-[#181715] p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-base font-semibold text-[#F5F3EE]">
                  1. Serviços selecionados
                </h3>
                <span className="text-xs text-[#A8A29E] tabular-nums">
                  {selectedServices.length} selecionado(s)
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {SERVICES.map((service) => {
                  const active = selectedServiceIds.includes(service.id);
                  return (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => {
                        onToggleService(service.id);
                        setValidationError('');
                      }}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C98A3A] ${
                        active
                          ? 'border-[#C98A3A] bg-[#C98A3A] text-[#111110] font-semibold'
                          : 'border-white/15 bg-[#111110] text-[#D6D3CD] hover:border-white/30'
                      }`}
                    >
                      <span>{service.name}</span>
                      <span className="font-mono tabular-nums opacity-85">
                        {formatBRL(service.priceCents)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#181715] p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-[#F5F3EE]">2. Data e horário</h3>
                  {selectedDayHours ? (
                    <p className="text-xs text-[#A8A29E] mt-0.5 tabular-nums">
                      Horário neste dia: {selectedDayHours.label}
                    </p>
                  ) : null}
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-[#A8A29E]">
                  <Calendar className="w-3.5 h-3.5 text-[#C98A3A]" aria-hidden="true" />
                  <span>Outra data:</span>
                  <input
                    type="date"
                    min={todayISO}
                    value={selectedDateISO}
                    onChange={(e) => {
                      if (e.target.value) {
                        setSelectedDateISO(e.target.value);
                        setSelectedTimeSlot('');
                        setValidationError('');
                      }
                    }}
                    className="rounded-md border border-white/15 bg-[#111110] px-2.5 py-1.5 font-mono text-xs text-[#F5F3EE] tabular-nums focus:border-[#C98A3A] focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-7 gap-2">
                {openDays.map((day) => {
                  const active = selectedDateISO === day.dateISO;
                  return (
                    <button
                      key={day.dateISO}
                      type="button"
                      onClick={() => {
                        setSelectedDateISO(day.dateISO);
                        setSelectedTimeSlot('');
                        setValidationError('');
                      }}
                      aria-pressed={active}
                      className={`flex flex-col items-center justify-center rounded-lg border py-2.5 px-2 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C98A3A] ${
                        active
                          ? 'border-[#C98A3A] bg-[#C98A3A] text-[#111110]'
                          : 'border-white/15 bg-[#111110] text-[#D6D3CD] hover:border-white/30'
                      }`}
                    >
                      <span className="text-[11px] font-medium">{day.weekdayShort}</span>
                      <span className="font-mono text-xs font-semibold tabular-nums mt-0.5">
                        {day.dayMonth}
                      </span>
                    </button>
                  );
                })}
              </div>

              {isSelectedClosed ? (
                <div className="rounded-lg border border-white/10 bg-[#111110] p-4 text-sm text-[#D6D3CD]">
                  A barbearia não funciona às terças-feiras e domingos. Selecione segunda, quarta,
                  quinta, sexta ou sábado.
                </div>
              ) : availableSlotCount === 0 ? (
                <div className="rounded-lg border border-white/10 bg-[#111110] p-4 text-sm text-[#D6D3CD]">
                  Não há mais horários livres nesta data. Escolha outro dia na barra acima.
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {allSlots.map((slot) => {
                    const isPast = isPastTimeSlot(selectedDateISO, slot);
                    const isOccupied = bookedSlotsForSelection.has(slot);
                    const disabled = isPast || isOccupied;
                    const active = selectedTimeSlot === slot && !disabled;

                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          setSelectedTimeSlot(slot);
                          setValidationError('');
                        }}
                        aria-pressed={active}
                        title={
                          isOccupied
                            ? 'Horário reservado'
                            : isPast
                              ? 'Horário já encerrado'
                              : `Selecionar ${slot}`
                        }
                        className={`rounded-lg border py-2.5 px-2 font-mono text-xs font-medium tabular-nums transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C98A3A] ${
                          disabled
                            ? 'border-white/5 bg-[#141312] text-[#57534E] line-through cursor-not-allowed'
                            : active
                              ? 'border-[#C98A3A] bg-[#C98A3A] text-[#111110] font-semibold'
                              : 'border-white/15 bg-[#111110] text-[#F5F3EE] hover:border-[#C98A3A]/70'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-white/10 bg-[#181715] p-6 space-y-4">
              <h3 className="text-base font-semibold text-[#F5F3EE]">3. Seus dados</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="client-name" className="block text-xs font-medium text-[#D6D3CD]">
                    Seu nome *
                  </label>
                  <input
                    id="client-name"
                    type="text"
                    required
                    placeholder="Ex: Marcos Oliveira"
                    value={clientName}
                    onChange={(e) => {
                      setClientName(e.target.value);
                      if (validationError) setValidationError('');
                    }}
                    className="w-full rounded-lg border border-white/15 bg-[#111110] px-3.5 py-2.5 text-sm text-[#F5F3EE] placeholder:text-[#78716C] focus:border-[#C98A3A] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="client-phone" className="block text-xs font-medium text-[#D6D3CD]">
                    Seu WhatsApp (opcional)
                  </label>
                  <input
                    id="client-phone"
                    type="tel"
                    inputMode="numeric"
                    placeholder="(11) 99999-9999"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(formatPhoneDisplay(e.target.value))}
                    className="w-full rounded-lg border border-white/15 bg-[#111110] px-3.5 py-2.5 font-mono text-sm text-[#F5F3EE] placeholder:text-[#78716C] tabular-nums focus:border-[#C98A3A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="client-notes" className="block text-xs font-medium text-[#D6D3CD]">
                  Observação para o barbeiro (opcional)
                </label>
                <input
                  id="client-notes"
                  type="text"
                  placeholder="Ex: Corte mais baixo nas laterais e barba alinhada"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-[#111110] px-3.5 py-2.5 text-sm text-[#F5F3EE] placeholder:text-[#78716C] focus:border-[#C98A3A] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-5">
            <div className="rounded-xl border border-white/15 bg-[#181715] p-6 space-y-6">
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#F5F3EE]">
                    Resumo para Web Zap
                  </h3>
                  <p className="text-xs text-[#A8A29E] mt-1">
                    Destino: {config.shopName} ·{' '}
                    <span className="font-mono tabular-nums">
                      {formatPhoneDisplay(config.whatsappNumber)}
                    </span>
                  </p>
                </div>
                <span className="font-mono text-lg font-semibold text-[#C98A3A] tabular-nums">
                  {formatBRL(totalCents)}
                </span>
              </div>

              <dl className="space-y-3 text-sm">
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-[#A8A29E]">Serviço(s)</dt>
                  <dd className="text-right font-medium text-[#F5F3EE]">
                    {selectedServices.length > 0
                      ? selectedServices.map((s) => s.name).join(' + ')
                      : 'Nenhum selecionado'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[#A8A29E]">Data</dt>
                  <dd className="text-right font-medium text-[#F5F3EE] tabular-nums">
                    {formatDateBR(selectedDateISO)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[#A8A29E]">Horário</dt>
                  <dd className="text-right font-mono font-semibold text-[#F5F3EE] tabular-nums">
                    {selectedTimeSlot || 'Selecione na grade'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[#A8A29E]">Duração estimada</dt>
                  <dd className="text-right font-mono text-[#D6D3CD] tabular-nums">
                    {totalDurationMin} min
                  </dd>
                </div>
              </dl>

              <div className="space-y-2 border-t border-white/10 pt-4">
                <p className="text-xs font-medium text-[#A8A29E]">
                  Prévia da mensagem que será enviada:
                </p>
                <pre className="whitespace-pre-wrap rounded-lg border border-white/10 bg-[#111110] p-3.5 font-sans text-xs leading-relaxed text-[#D6D3CD] max-h-52 overflow-y-auto">
                  {previewMessage}
                </pre>
              </div>

              {validationError ? (
                <div
                  role="alert"
                  className="rounded-lg border border-amber-500/40 bg-amber-950/40 px-4 py-3 text-xs font-medium text-amber-200"
                >
                  {validationError}
                </div>
              ) : null}

              {lastCreatedId ? (
                <div
                  role="status"
                  className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 text-xs font-medium text-emerald-200"
                >
                  Horário salvo na sua lista abaixo. Conclua o envio da mensagem na aba do Web Zap.
                </div>
              ) : null}

              <div className="space-y-3">
                <a
                  href={webZapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleSendWebZap}
                  className={`flex w-full items-center justify-center gap-2.5 rounded-lg px-5 py-3.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5F3EE] ${
                    isFormReady
                      ? 'bg-[#1FA855] text-white hover:bg-[#23BC5F]'
                      : 'bg-[#1FA855]/80 text-white hover:bg-[#1FA855]'
                  }`}
                >
                  <MessageSquare className="w-4 h-4" aria-hidden="true" />
                  <span>Agendar pelo Web Zap</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-85" aria-hidden="true" />
                </a>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#111110] px-3.5 py-2.5 text-xs font-medium text-[#D6D3CD] hover:border-white/30 hover:text-[#F5F3EE] transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C98A3A]"
                  >
                    {copiedMessage ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copiar mensagem</span>
                      </>
                    )}
                  </button>

                  <a
                    href={waMeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleSendWebZap}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#111110] px-3.5 py-2.5 text-xs font-medium text-[#D6D3CD] hover:border-white/30 hover:text-[#F5F3EE] transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C98A3A]"
                  >
                    <span>Abrir no App</span>
                    <ExternalLink className="w-3 h-3 opacity-80" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 rounded-xl border border-white/10 bg-[#181715] p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="text-base font-semibold text-[#F5F3EE]">
                Meus pedidos de horário salvos neste dispositivo
              </h3>
              <p className="text-xs text-[#A8A29E] mt-0.5">
                Horários já solicitados ficam reservados nesta grade para evitar envio duplicado.
              </p>
            </div>
            <span className="text-xs font-mono text-[#A8A29E] tabular-nums">
              {bookings.length} registro(s)
            </span>
          </div>

          {bookings.length === 0 ? (
            <p className="text-sm text-[#A8A29E] py-3">
              Nenhum agendamento registrado ainda. Preencha os passos acima e clique em Agendar pelo
              Web Zap.
            </p>
          ) : (
            <div className="divide-y divide-white/10">
              {bookings.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4 first:pt-1 last:pb-1"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#F5F3EE]">
                      <span>{item.clientName}</span>
                      <span aria-hidden="true" className="text-[#78716C]">
                        ·
                      </span>
                      <span className="font-mono text-[#C98A3A] tabular-nums">
                        {formatDateBR(item.dateISO)} às {item.timeSlot}
                      </span>
                    </div>
                    <p className="text-xs text-[#A8A29E] tabular-nums">
                      {item.serviceNames.join(' + ')} · {formatBRL(item.totalCents)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={item.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111110] px-3 py-2 text-xs font-medium text-[#F5F3EE] hover:border-[#1FA855] transition-colors duration-150 whitespace-nowrap"
                    >
                      <span>Reabrir Web Zap</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() => onRemoveBooking(item.id)}
                      aria-label={`Remover agendamento de ${item.clientName} às ${item.timeSlot}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111110] px-3 py-2 text-xs font-medium text-[#A8A29E] hover:border-red-500/50 hover:text-red-300 transition-colors duration-150 whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Liberar</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
