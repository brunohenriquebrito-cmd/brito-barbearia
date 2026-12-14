import { Check } from 'lucide-react';
import { CRAFT_IMAGE_URL, SERVICES } from '../data/barbershopData';
import { formatBRL } from '../utils/whatsapp';
import { SafeImage } from './SafeImage';

interface ServicesAndBarbersProps {
  selectedServiceIds: string[];
  onToggleService: (serviceId: string) => void;
}

export function ServicesAndBarbers({
  selectedServiceIds,
  onToggleService,
}: ServicesAndBarbersProps) {
  return (
    <section id="servicos" className="border-b border-white/10">
      <div className="mx-auto max-w-[1200px] px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-4 space-y-6">
            <div className="space-y-3">
              <h2
                className="font-display text-3xl font-semibold tracking-tight text-[#F5F3EE]"
                style={{ textWrap: 'balance' }}
              >
                01. Serviços e valores
              </h2>
              <p className="text-sm leading-relaxed text-[#A8A29E]">
                Toque em um ou mais serviços para adicioná-los automaticamente ao seu agendamento no
                Web Zap.
              </p>
            </div>

            <div className="overflow-hidden rounded-xl border border-white/10 bg-[#1A1917] aspect-[4/3]">
              <SafeImage
                src={CRAFT_IMAGE_URL}
                alt="Navalha clássica, pincel de barba e toalha quente sobre bancada escura"
                fallbackTitle="Ofício Clássico"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {SERVICES.map((service) => {
              const isSelected = selectedServiceIds.includes(service.id);
              return (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => onToggleService(service.id)}
                  aria-pressed={isSelected}
                  className={`group text-left rounded-xl border p-5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C98A3A] ${
                    isSelected
                      ? 'border-[#C98A3A] bg-[#221E18]'
                      : 'border-white/10 bg-[#181715] hover:border-white/25 hover:bg-[#1E1C19]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-xs text-[#A8A29E] tabular-nums">
                        {service.order}. {service.category} · {service.durationMin} min
                      </p>
                      <h3 className="text-base font-semibold text-[#F5F3EE]">{service.name}</h3>
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span className="font-mono text-sm font-semibold text-[#C98A3A] tabular-nums">
                        {formatBRL(service.priceCents)}
                      </span>
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-md border text-xs transition-colors duration-150 ${
                          isSelected
                            ? 'border-[#C98A3A] bg-[#C98A3A] text-[#111110]'
                            : 'border-white/15 text-transparent group-hover:border-white/30'
                        }`}
                        aria-hidden="true"
                      >
                        <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                      </span>
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[#A8A29E]">
                    {service.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
