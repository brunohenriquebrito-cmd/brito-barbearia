import { ArrowDownRight } from 'lucide-react';
import { AMENITIES, HERO_IMAGE_URL } from '../data/barbershopData';
import { BarbershopConfig } from '../types/barbershop';
import { formatPhoneDisplay } from '../utils/whatsapp';
import { SafeImage } from './SafeImage';

interface HeroSectionProps {
  config: BarbershopConfig;
}

export function HeroSection({ config }: HeroSectionProps) {
  return (
    <section id="inicio" className="border-b border-white/10">
      <div className="mx-auto max-w-[1200px] px-6 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between gap-8 py-2">
            <div className="space-y-5">
              <p className="text-xs font-medium text-[#C98A3A] tracking-wide">
                Vila Guilhermina, Montes Claros – MG · Recomenda-se agendar horário
              </p>

              <h1
                className="font-display font-semibold tracking-tight text-[#F5F3EE] leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.65rem)', textWrap: 'balance' }}
              >
                Corte bem feito, barba no capricho e horário garantido pelo Zap.
              </h1>

              <p className="max-w-[56ch] text-base leading-relaxed text-[#A8A29E]">
                Na Britos Barbearia, você escolhe o serviço, garante sua vaga na agenda e envia o
                pedido pronto direto para o nosso Zap — rápido, sem fila e sem complicação.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="#agendar"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1FA855] px-6 py-3 text-sm font-semibold text-white hover:bg-[#23BC5F] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5F3EE]"
              >
                <span>Agendar pelo Zap</span>
                <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
              </a>

              <a
                href="#servicos"
                className="inline-flex items-center justify-center rounded-lg border border-white/15 bg-[#1A1917] px-5 py-3 text-sm font-medium text-[#F5F3EE] hover:border-white/30 hover:bg-[#23211E] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C98A3A]"
              >
                Ver Tabela de Serviços
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="relative w-full overflow-hidden rounded-xl border border-white/10 bg-[#1A1917] min-h-[280px] lg:min-h-[420px]">
              <SafeImage
                src={HERO_IMAGE_URL}
                alt={`Interior da barbearia ${config.shopName} com cadeira clássica e bancada de madeira`}
                fallbackTitle={config.shopName}
                className="h-full w-full object-cover lg:h-full"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111110]/70 via-transparent to-transparent"
              />
            </div>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-white/10 pt-8 gap-6">
          <div>
            <p className="text-xs text-[#A8A29E]">Funcionamento</p>
            <p className="mt-1 text-sm font-semibold text-[#F5F3EE] tabular-nums">
              {config.hoursLabel}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#A8A29E]">Pagamentos e Estrutura</p>
            <p className="mt-1 text-sm font-semibold text-[#F5F3EE]">
              Crédito, Débito, NFC · Acessível
            </p>
          </div>
          <div>
            <p className="text-xs text-[#A8A29E]">WhatsApp da Bancada</p>
            <p className="mt-1 font-mono text-sm font-medium text-[#F5F3EE] tabular-nums">
              {formatPhoneDisplay(config.whatsappNumber)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#A8A29E]">Endereço</p>
            <p className="mt-1 text-sm font-semibold text-[#F5F3EE]">
              {config.address} · {config.neighborhood}
            </p>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-white/10 pt-6 gap-6">
          {AMENITIES.map((item) => (
            <div key={item.title} className="space-y-1">
              <p className="text-xs font-semibold text-[#C98A3A]">{item.title}</p>
              <p className="text-xs leading-relaxed text-[#A8A29E]">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
