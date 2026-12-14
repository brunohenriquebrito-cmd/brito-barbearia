import { ExternalLink } from 'lucide-react';
import { WEEKLY_SCHEDULE } from '../data/barbershopData';
import { BarbershopConfig } from '../types/barbershop';
import { buildWebZapUrl, formatPhoneDisplay } from '../utils/whatsapp';

interface FooterProps {
  config: BarbershopConfig;
  onOpenConfig: () => void;
  onOpenAdmin: () => void;
}

export function Footer({ config, onOpenConfig, onOpenAdmin }: FooterProps) {
  const quickMessage = `Olá, equipe da ${config.shopName}! Gostaria de tirar uma dúvida sobre horários.`;
  const quickWebZapUrl = buildWebZapUrl(config.whatsappNumber, quickMessage);

  return (
    <footer id="contato" className="bg-[#111110]">
      <div className="mx-auto max-w-[1200px] px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-b border-white/10 pb-10">
          <div className="space-y-2.5">
            <p className="font-display text-lg font-semibold text-[#F5F3EE]">{config.shopName}</p>
            <p className="text-sm text-[#D6D3CD]">
              {config.address} – {config.neighborhood}
            </p>
            <p className="text-xs leading-relaxed text-[#A8A29E]">
              Aceita cartão de crédito, débito e aproximação (NFC) · Entrada acessível · Banheiro ·
              Atendimento infantil.
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-[#A8A29E]">Horário de funcionamento</p>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs tabular-nums">
              {WEEKLY_SCHEDULE.map((item) => (
                <div key={item.day} className="contents">
                  <dt className="text-[#A8A29E]">{item.day}</dt>
                  <dd className={item.isOpen ? 'text-[#F5F3EE] font-medium' : 'text-[#78716C]'}>
                    {item.hours}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="space-y-3 md:text-right">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#A8A29E]">Agendamento pelo Web Zap</p>
              <p className="font-mono text-sm font-medium text-[#F5F3EE] tabular-nums">
                {formatPhoneDisplay(config.whatsappNumber)}
              </p>
              <a
                href={quickWebZapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1FA855] hover:underline"
              >
                <span>Conversar pelo Web Zap</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>

            <div className="flex flex-wrap md:justify-end gap-4 text-xs text-[#D6D3CD] pt-1">
              <a href="#servicos" className="hover:text-[#F5F3EE]">
                Serviços
              </a>
              <a href="#agendar" className="hover:text-[#F5F3EE]">
                Agendar
              </a>
              <button
                type="button"
                onClick={onOpenConfig}
                className="text-[#C98A3A] hover:underline"
              >
                Configurar Loja
              </button>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="text-[#A8A29E] hover:text-[#F5F3EE] hover:underline"
              >
                Fluxo de Caixa (Admin)
              </button>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#78716C]">
          <p>
            © {new Date().getFullYear()} {config.shopName}. Montes Claros – MG.
          </p>
          <p>Recomenda-se agendar horário via WhatsApp Web.</p>
        </div>
      </div>
    </footer>
  );
}
