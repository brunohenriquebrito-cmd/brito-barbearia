interface HeaderProps {
  shopName: string;
}

export function Header({ shopName }: HeaderProps) {
  return (
    <header className="border-b border-white/10 bg-[#111110]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-6 py-4">
        <a
          href="#inicio"
          className="font-display text-xl font-semibold tracking-tight text-[#F5F3EE] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C98A3A]"
        >
          {shopName}
        </a>

        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A8A29E]"
        >
          <a
            href="#servicos"
            className="hover:text-[#F5F3EE] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C98A3A]"
          >
            Serviços
          </a>
          <a
            href="#agendar"
            className="hover:text-[#F5F3EE] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C98A3A]"
          >
            Agendar
          </a>
          <a
            href="#contato"
            className="hover:text-[#F5F3EE] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C98A3A]"
          >
            Contato
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <a
            href="#agendar"
            className="inline-flex items-center justify-center rounded-lg bg-[#C98A3A] px-4 py-2.5 text-sm font-semibold text-[#111110] hover:bg-[#D99B4A] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5F3EE]"
          >
            Agendar Horário
          </a>
        </div>
      </div>
    </header>
  );
}
