import { useState } from 'react';
import { X } from 'lucide-react';
import { DEFAULT_CONFIG } from '../data/barbershopData';
import { BarbershopConfig } from '../types/barbershop';
import { formatPhoneDisplay } from '../utils/whatsapp';

interface ConfigModalProps {
  isOpen: boolean;
  config: BarbershopConfig;
  onSave: (nextConfig: BarbershopConfig) => void;
  onClose: () => void;
}

export function ConfigModal({ isOpen, config, onSave, onClose }: ConfigModalProps) {
  const [shopName, setShopName] = useState(config.shopName);
  const [whatsappRaw, setWhatsappRaw] = useState(formatPhoneDisplay(config.whatsappNumber));
  const [address, setAddress] = useState(config.address);
  const [neighborhood, setNeighborhood] = useState(config.neighborhood);
  const [hoursLabel, setHoursLabel] = useState(config.hoursLabel);
  const [openHour, setOpenHour] = useState(config.openHour);
  const [closeHour, setCloseHour] = useState(config.closeHour);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const digits = whatsappRaw.replace(/\D/g, '');
    if (digits.length < 10) {
      setError('Informe um número de WhatsApp válido com DDD (ex: 11 99999-9999).');
      return;
    }
    if (closeHour <= openHour) {
      setError('O horário de fechamento deve ser maior que o de abertura.');
      return;
    }

    onSave({
      ...config,
      shopName: shopName.trim() || DEFAULT_CONFIG.shopName,
      whatsappNumber: digits,
      address: address.trim() || DEFAULT_CONFIG.address,
      neighborhood: neighborhood.trim() || DEFAULT_CONFIG.neighborhood,
      hoursLabel: hoursLabel.trim() || DEFAULT_CONFIG.hoursLabel,
      openHour,
      closeHour,
    });
    onClose();
  }

  function handleReset() {
    setShopName(DEFAULT_CONFIG.shopName);
    setWhatsappRaw(formatPhoneDisplay(DEFAULT_CONFIG.whatsappNumber));
    setAddress(DEFAULT_CONFIG.address);
    setNeighborhood(DEFAULT_CONFIG.neighborhood);
    setHoursLabel(DEFAULT_CONFIG.hoursLabel);
    setOpenHour(DEFAULT_CONFIG.openHour);
    setCloseHour(DEFAULT_CONFIG.closeHour);
    setError('');
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="config-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-lg rounded-xl border border-white/15 bg-[#181715] p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
          <h2 id="config-modal-title" className="font-display text-xl font-semibold text-[#F5F3EE]">
            Configurar WhatsApp da Barbearia
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="rounded-lg p-2 text-[#A8A29E] hover:bg-white/10 hover:text-[#F5F3EE] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="cfg-shop-name" className="block text-xs font-medium text-[#D6D3CD]">
              Nome da barbearia
            </label>
            <input
              id="cfg-shop-name"
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#111110] px-3.5 py-2.5 text-sm text-[#F5F3EE] focus:border-[#C98A3A] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cfg-whatsapp" className="block text-xs font-medium text-[#D6D3CD]">
              Número do WhatsApp / Web Zap (com DDD)
            </label>
            <input
              id="cfg-whatsapp"
              type="tel"
              inputMode="numeric"
              placeholder="(11) 99999-9999"
              value={whatsappRaw}
              onChange={(e) => {
                setWhatsappRaw(formatPhoneDisplay(e.target.value));
                setError('');
              }}
              className="w-full rounded-lg border border-white/15 bg-[#111110] px-3.5 py-2.5 font-mono text-sm text-[#F5F3EE] tabular-nums focus:border-[#C98A3A] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="cfg-address" className="block text-xs font-medium text-[#D6D3CD]">
                Endereço
              </label>
              <input
                id="cfg-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#111110] px-3.5 py-2.5 text-sm text-[#F5F3EE] focus:border-[#C98A3A] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="cfg-neighborhood"
                className="block text-xs font-medium text-[#D6D3CD]"
              >
                Bairro
              </label>
              <input
                id="cfg-neighborhood"
                type="text"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#111110] px-3.5 py-2.5 text-sm text-[#F5F3EE] focus:border-[#C98A3A] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5 sm:col-span-1">
              <label htmlFor="cfg-open" className="block text-xs font-medium text-[#D6D3CD]">
                Abre às
              </label>
              <select
                id="cfg-open"
                value={openHour}
                onChange={(e) => setOpenHour(Number(e.target.value))}
                className="w-full rounded-lg border border-white/15 bg-[#111110] px-3 py-2.5 font-mono text-sm text-[#F5F3EE] focus:border-[#C98A3A] focus:outline-none"
              >
                {[7, 8, 9, 10, 11, 12].map((h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-1">
              <label htmlFor="cfg-close" className="block text-xs font-medium text-[#D6D3CD]">
                Fecha às
              </label>
              <select
                id="cfg-close"
                value={closeHour}
                onChange={(e) => setCloseHour(Number(e.target.value))}
                className="w-full rounded-lg border border-white/15 bg-[#111110] px-3 py-2.5 font-mono text-sm text-[#F5F3EE] focus:border-[#C98A3A] focus:outline-none"
              >
                {[17, 18, 19, 20, 21, 22].map((h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-1">
              <label htmlFor="cfg-hours-label" className="block text-xs font-medium text-[#D6D3CD]">
                Texto de horário
              </label>
              <input
                id="cfg-hours-label"
                type="text"
                value={hoursLabel}
                onChange={(e) => setHoursLabel(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#111110] px-3 py-2.5 text-sm text-[#F5F3EE] focus:border-[#C98A3A] focus:outline-none"
              />
            </div>
          </div>

          {error ? (
            <p className="text-xs font-medium text-amber-300" role="alert">
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-medium text-[#A8A29E] hover:text-[#F5F3EE] transition-colors"
            >
              Restaurar padrão
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#D6D3CD] hover:border-white/30"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#C98A3A] px-4 py-2 text-xs font-semibold text-[#111110] hover:bg-[#D99B4A]"
              >
                Salvar alterações
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
