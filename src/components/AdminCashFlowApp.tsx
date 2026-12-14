import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { SERVICES } from '../data/barbershopData';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  CASHFLOW_CATEGORIES,
  CashFlowCategory,
  CashFlowEntry,
  CashFlowType,
  PAYMENT_METHODS,
  PaymentMethod,
} from '../types/cashflow';
import { formatBRL, toLocalDateISO } from '../utils/whatsapp';

interface AdminCashFlowAppProps {
  shopName: string;
  onExitAdmin: () => void;
}

type PeriodFilter = 'today' | '7d' | 'month' | 'all';
type TypeFilter = 'all' | CashFlowType;

function parseCurrencyToCents(raw: string): number {
  const normalized = raw.replace(/\s/g, '').replace(/\./g, '').replace(',', '.');
  const numeric = Number(normalized);
  if (!Number.isFinite(numeric) || numeric <= 0) return 0;
  return Math.round(numeric * 100);
}

function formatCentsForInput(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',');
}

function formatShortDateBR(dateISO: string): string {
  const parts = dateISO.split('-');
  if (parts.length !== 3) return dateISO;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function AdminCashFlowApp({ shopName, onExitAdmin }: AdminCashFlowAppProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>('');
  const [signingIn, setSigningIn] = useState<boolean>(false);

  const [entries, setEntries] = useState<CashFlowEntry[]>([]);
  const [loadingEntries, setLoadingEntries] = useState<boolean>(true);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  // Filters
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('month');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentMethod>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formType, setFormType] = useState<CashFlowType>('entrada');
  const [description, setDescription] = useState<string>('');
  const [amountInput, setAmountInput] = useState<string>('');
  const [category, setCategory] = useState<CashFlowCategory>('Serviço');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Pix');
  const [entryDate, setEntryDate] = useState<string>(() => toLocalDateISO(new Date()));
  const [notes, setNotes] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  // UI feedback
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  if (fatalError) {
    throw fatalError;
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const uid = user?.uid;
    if (!authReady || !uid || !user?.emailVerified) {
      setEntries([]);
      setLoadingEntries(false);
      return;
    }

    setLoadingEntries(true);
    const collectionPath = 'cashflow_entries';
    const q = query(collection(db, collectionPath), where('ownerId', '==', uid), limit(200));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const loaded: CashFlowEntry[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const createdTs = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : 0;
          return {
            id: docSnap.id,
            ownerId: String(data.ownerId ?? ''),
            type: data.type === 'saida' ? 'saida' : 'entrada',
            description: String(data.description ?? ''),
            category: (data.category as CashFlowCategory) ?? 'Outros',
            paymentMethod: (data.paymentMethod as PaymentMethod) ?? 'Dinheiro',
            amountCents: Number(data.amountCents ?? 0),
            entryDate: String(data.entryDate ?? ''),
            notes: String(data.notes ?? ''),
            createdAtMs: createdTs,
          };
        });

        loaded.sort((a, b) => {
          if (a.entryDate !== b.entryDate) {
            return b.entryDate.localeCompare(a.entryDate);
          }
          return b.createdAtMs - a.createdAtMs;
        });

        setEntries(loaded);
        setLoadingEntries(false);
      },
      (error) => {
        setLoadingEntries(false);
        try {
          handleFirestoreError(error, OperationType.LIST, collectionPath);
        } catch (err) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    );

    return unsubscribe;
  }, [authReady, user?.uid, user?.emailVerified]);

  const todayISO = toLocalDateISO(new Date());
  const currentMonthPrefix = todayISO.slice(0, 7);

  const sevenDaysAgoISO = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return toLocalDateISO(d);
  }, []);

  const periodFilteredEntries = useMemo(() => {
    return entries.filter((item) => {
      if (periodFilter === 'today') return item.entryDate === todayISO;
      if (periodFilter === '7d') return item.entryDate >= sevenDaysAgoISO && item.entryDate <= todayISO;
      if (periodFilter === 'month') return item.entryDate.startsWith(currentMonthPrefix);
      return true;
    });
  }, [entries, periodFilter, todayISO, sevenDaysAgoISO, currentMonthPrefix]);

  const visibleEntries = useMemo(() => {
    const needle = searchTerm.trim().toLowerCase();
    return periodFilteredEntries.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (paymentFilter !== 'all' && item.paymentMethod !== paymentFilter) return false;
      if (needle) {
        const hay = `${item.description} ${item.notes} ${item.category} ${item.paymentMethod}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [periodFilteredEntries, typeFilter, paymentFilter, searchTerm]);

  const totals = useMemo(() => {
    let entradas = 0;
    let saidas = 0;
    const byPayment: Record<PaymentMethod, number> = {
      Dinheiro: 0,
      Pix: 0,
      'Cartão de Crédito': 0,
      'Cartão de Débito': 0,
      'Aproximação (NFC)': 0,
    };

    for (const item of periodFilteredEntries) {
      if (item.type === 'entrada') {
        entradas += item.amountCents;
        byPayment[item.paymentMethod] += item.amountCents;
      } else {
        saidas += item.amountCents;
      }
    }

    return {
      entradas,
      saidas,
      saldo: entradas - saidas,
      byPayment,
    };
  }, [periodFilteredEntries]);

  async function handleGoogleLogin() {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Falha ao autenticar.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Não foi possível entrar com sua conta Google. Tente novamente.');
      }
    } finally {
      setSigningIn(false);
    }
  }

  async function handleLogout() {
    try {
      await signOut(auth);
      resetForm();
    } catch {
      // Ignore signout error
    }
  }

  function resetForm() {
    setEditingId(null);
    setFormType('entrada');
    setDescription('');
    setAmountInput('');
    setCategory('Serviço');
    setPaymentMethod('Pix');
    setEntryDate(toLocalDateISO(new Date()));
    setNotes('');
    setFormError('');
  }

  function startEditing(item: CashFlowEntry) {
    setEditingId(item.id);
    setFormType(item.type);
    setDescription(item.description);
    setAmountInput(formatCentsForInput(item.amountCents));
    setCategory(item.category);
    setPaymentMethod(item.paymentMethod);
    setEntryDate(item.entryDate);
    setNotes(item.notes);
    setFormError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function applyServicePreset(serviceName: string, priceCents: number) {
    setEditingId(null);
    setFormType('entrada');
    setCategory('Serviço');
    setDescription(serviceName);
    setAmountInput(formatCentsForInput(priceCents));
    setFormError('');
  }

  async function handleSubmitEntry(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;

    const cleanDesc = description.trim();
    const cleanNotes = notes.trim();
    const amountCents = parseCurrencyToCents(amountInput);

    if (cleanDesc.length < 2 || cleanDesc.length > 140) {
      setFormError('A descrição deve ter entre 2 e 140 caracteres.');
      return;
    }
    if (amountCents <= 0 || amountCents > 100000000) {
      setFormError('Informe um valor válido maior que R$ 0,00.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(entryDate)) {
      setFormError('Informe uma data válida.');
      return;
    }
    if (cleanNotes.length > 300) {
      setFormError('A observação pode ter no máximo 300 caracteres.');
      return;
    }

    setFormError('');
    setSubmitting(true);

    const collectionPath = 'cashflow_entries';
    try {
      if (editingId) {
        await updateDoc(doc(db, collectionPath, editingId), {
          type: formType,
          description: cleanDesc,
          category,
          paymentMethod,
          amountCents,
          entryDate,
          notes: cleanNotes,
          updatedAt: serverTimestamp(),
        });
      } else {
        await addDoc(collection(db, collectionPath), {
          ownerId: user.uid,
          type: formType,
          description: cleanDesc,
          category,
          paymentMethod,
          amountCents,
          entryDate,
          notes: cleanNotes,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      resetForm();
    } catch (error) {
      try {
        handleFirestoreError(
          error,
          editingId ? OperationType.UPDATE : OperationType.CREATE,
          collectionPath
        );
      } catch (err) {
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteEntry(id: string) {
    const collectionPath = 'cashflow_entries';
    try {
      await deleteDoc(doc(db, collectionPath, id));
      setConfirmDeleteId(null);
      if (editingId === id) {
        resetForm();
      }
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, `${collectionPath}/${id}`);
      } catch (err) {
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      }
    }
  }

  function handleExportCsv() {
    const headers = ['Data', 'Tipo', 'Descrição', 'Categoria', 'Pagamento', 'Valor (R$)', 'Observações'];
    const rows = visibleEntries.map((item) => [
      formatShortDateBR(item.entryDate),
      item.type === 'entrada' ? 'Entrada' : 'Saída',
      `"${item.description.replace(/"/g, '""')}"`,
      item.category,
      item.paymentMethod,
      (item.amountCents / 100).toFixed(2).replace('.', ','),
      `"${item.notes.replace(/"/g, '""')}"`,
    ]);

    const csv = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `fluxo-caixa-britos-${todayISO}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleCopyAdminLink() {
    try {
      const adminUrl = `${window.location.origin}/#admin`;
      await navigator.clipboard.writeText(adminUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <div className="min-h-screen bg-[#111110] text-[#F5F3EE]">
      <header className="border-b border-white/10 bg-[#151412]">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-6 px-6 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display text-lg font-semibold text-[#F5F3EE] whitespace-nowrap">
              {shopName}
            </span>
            <span className="text-[#57534E]" aria-hidden="true">
              /
            </span>
            <span className="text-sm font-medium text-[#C98A3A] truncate">
              Fluxo de Caixa (Administrador)
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleCopyAdminLink}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111110] px-3 py-2 text-xs font-medium text-[#D6D3CD] hover:border-white/30 hover:text-[#F5F3EE] transition-colors whitespace-nowrap"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  <span>Link copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copiar link do caixa</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center justify-center rounded-lg border border-white/15 bg-[#111110] px-3.5 py-2 text-xs font-medium text-[#F5F3EE] hover:border-white/30 transition-colors whitespace-nowrap"
            >
              Voltar ao site
            </button>

            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111110] px-3.5 py-2 text-xs font-medium text-[#A8A29E] hover:border-red-500/40 hover:text-red-300 transition-colors whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sair</span>
              </button>
            ) : null}
          </div>
        </div>
      </header>

      {!authReady ? (
        <main className="mx-auto max-w-[1360px] px-6 py-16">
          <div className="max-w-md mx-auto rounded-xl border border-white/10 bg-[#181715] p-8 space-y-3">
            <div className="h-5 w-40 rounded bg-white/10" />
            <div className="h-4 w-64 rounded bg-white/5" />
          </div>
        </main>
      ) : !user ? (
        <main className="mx-auto max-w-[1360px] px-6 py-16">
          <div className="max-w-md mx-auto rounded-xl border border-white/15 bg-[#181715] p-8 space-y-6">
            <div className="space-y-2">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#111110] text-[#C98A3A]">
                <Lock className="w-5 h-5" aria-hidden="true" />
              </div>
              <h1 className="font-display text-2xl font-semibold text-[#F5F3EE]">
                Acesso restrito ao administrador
              </h1>
              <p className="text-sm leading-relaxed text-[#A8A29E]">
                Este controle de fluxo de caixa é separado do aplicativo de agendamentos. Entre com
                sua conta Google para registrar entradas, saídas e acompanhar o saldo da{' '}
                {shopName}.
              </p>
            </div>

            {authError ? (
              <div
                role="alert"
                className="rounded-lg border border-amber-500/40 bg-amber-950/40 px-4 py-3 text-xs text-amber-200"
              >
                {authError}
              </div>
            ) : null}

            <button
              type="button"
              disabled={signingIn}
              onClick={handleGoogleLogin}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#C98A3A] px-5 py-3 text-sm font-semibold text-[#111110] hover:bg-[#D99B4A] disabled:opacity-60 transition-colors"
            >
              <span>{signingIn ? 'Conectando...' : 'Entrar com Google'}</span>
            </button>
          </div>
        </main>
      ) : !user.emailVerified ? (
        <main className="mx-auto max-w-[1360px] px-6 py-16">
          <div className="max-w-md mx-auto rounded-xl border border-white/15 bg-[#181715] p-8 space-y-4">
            <h1 className="font-display text-xl font-semibold text-[#F5F3EE]">
              E-mail não verificado
            </h1>
            <p className="text-sm text-[#A8A29E]">
              Por segurança, utilize uma conta Google com e-mail verificado para acessar o fluxo de
              caixa.
            </p>
          </div>
        </main>
      ) : (
        <main className="mx-auto max-w-[1360px] px-6 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <aside className="lg:col-span-3 space-y-6 rounded-xl border border-white/10 bg-[#181715] p-5">
              <div className="border-b border-white/10 pb-4 space-y-1">
                <p className="text-xs text-[#A8A29E]">Administrador conectado</p>
                <p className="text-sm font-semibold text-[#F5F3EE] truncate">
                  {user.displayName || user.email}
                </p>
                <p className="text-xs text-[#78716C] truncate">{user.email}</p>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-medium text-[#A8A29E]">Período</p>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ['today', 'Hoje'],
                      ['7d', '7 dias'],
                      ['month', 'Este mês'],
                      ['all', 'Tudo'],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setPeriodFilter(value)}
                      className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                        periodFilter === value
                          ? 'border-[#C98A3A] bg-[#C98A3A] text-[#111110] font-semibold'
                          : 'border-white/10 bg-[#111110] text-[#D6D3CD] hover:border-white/25'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-medium text-[#A8A29E]">Tipo de movimentação</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['all', 'Todos'],
                      ['entrada', 'Entradas'],
                      ['saida', 'Saídas'],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setTypeFilter(value)}
                      className={`rounded-lg border px-2 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                        typeFilter === value
                          ? 'border-[#C98A3A] bg-[#C98A3A] text-[#111110] font-semibold'
                          : 'border-white/10 bg-[#111110] text-[#D6D3CD] hover:border-white/25'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 border-t border-white/10 pt-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-[#A8A29E]">Entradas por pagamento</p>
                  {paymentFilter !== 'all' ? (
                    <button
                      type="button"
                      onClick={() => setPaymentFilter('all')}
                      className="text-[11px] text-[#C98A3A] hover:underline"
                    >
                      Limpar
                    </button>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  {PAYMENT_METHODS.map((method) => {
                    const active = paymentFilter === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentFilter(active ? 'all' : method)}
                        className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs transition-colors ${
                          active
                            ? 'border-[#C98A3A] bg-[#221E18] text-[#F5F3EE]'
                            : 'border-white/5 bg-[#111110] text-[#D6D3CD] hover:border-white/20'
                        }`}
                      >
                        <span className="truncate">{method}</span>
                        <span className="font-mono font-medium text-[#F5F3EE] tabular-nums shrink-0">
                          {formatBRL(totals.byPayment[method])}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-white/10 pt-4">
                <button
                  type="button"
                  disabled={visibleEntries.length === 0}
                  onClick={handleExportCsv}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#111110] px-4 py-2.5 text-xs font-medium text-[#F5F3EE] hover:border-white/30 disabled:opacity-40 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Exportar CSV</span>
                </button>
              </div>
            </aside>

            <div className="lg:col-span-9 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl border border-white/10 bg-[#181715] p-5 space-y-1">
                  <div className="flex items-center justify-between text-xs text-[#A8A29E]">
                    <span>Entradas no período</span>
                    <ArrowDownLeft className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                  </div>
                  <p className="font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
                    {formatBRL(totals.entradas)}
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#181715] p-5 space-y-1">
                  <div className="flex items-center justify-between text-xs text-[#A8A29E]">
                    <span>Saídas no período</span>
                    <ArrowUpRight className="w-4 h-4 text-rose-400" aria-hidden="true" />
                  </div>
                  <p className="font-mono text-2xl font-semibold text-rose-400 tabular-nums">
                    {formatBRL(totals.saidas)}
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#181715] p-5 space-y-1">
                  <div className="flex items-center justify-between text-xs text-[#A8A29E]">
                    <span>Saldo do caixa</span>
                    <span className="text-[11px] font-mono text-[#A8A29E] tabular-nums">
                      {periodFilteredEntries.length} mov.
                    </span>
                  </div>
                  <p
                    className={`font-mono text-2xl font-semibold tabular-nums ${
                      totals.saldo >= 0 ? 'text-[#F5F3EE]' : 'text-rose-400'
                    }`}
                  >
                    {formatBRL(totals.saldo)}
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleSubmitEntry}
                className="rounded-xl border border-white/10 bg-[#181715] p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <div>
                    <h2 className="text-base font-semibold text-[#F5F3EE]">
                      {editingId ? 'Editar lançamento' : 'Novo lançamento no caixa'}
                    </h2>
                    <p className="text-xs text-[#A8A29E] mt-0.5">
                      Registre serviços recebidos ou despesas da barbearia.
                    </p>
                  </div>

                  <div className="inline-flex rounded-lg border border-white/10 bg-[#111110] p-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setFormType('entrada');
                        if (category === 'Insumo' || category === 'Aluguel e Contas') {
                          setCategory('Serviço');
                        }
                      }}
                      className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        formType === 'entrada'
                          ? 'bg-emerald-600 text-white'
                          : 'text-[#A8A29E] hover:text-[#F5F3EE]'
                      }`}
                    >
                      Entrada (+)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFormType('saida');
                        if (category === 'Serviço') setCategory('Insumo');
                      }}
                      className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        formType === 'saida'
                          ? 'bg-rose-600 text-white'
                          : 'text-[#A8A29E] hover:text-[#F5F3EE]'
                      }`}
                    >
                      Saída (-)
                    </button>
                  </div>
                </div>

                {formType === 'entrada' && !editingId ? (
                  <div className="space-y-2">
                    <p className="text-xs text-[#A8A29E]">Atalhos de serviços:</p>
                    <div className="flex flex-wrap gap-2">
                      {SERVICES.map((svc) => (
                        <button
                          key={svc.id}
                          type="button"
                          onClick={() => applyServicePreset(svc.name, svc.priceCents)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#111110] px-3 py-1.5 text-xs text-[#D6D3CD] hover:border-[#C98A3A] hover:text-[#F5F3EE] transition-colors whitespace-nowrap"
                        >
                          <span>{svc.name}</span>
                          <span className="font-mono text-[#C98A3A] tabular-nums">
                            {formatBRL(svc.priceCents)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <div className="sm:col-span-5 space-y-1.5">
                    <label htmlFor="cf-desc" className="block text-xs font-medium text-[#D6D3CD]">
                      Descrição *
                    </label>
                    <input
                      id="cf-desc"
                      type="text"
                      required
                      maxLength={140}
                      placeholder={
                        formType === 'entrada'
                          ? 'Ex: Corte + Barba'
                          : 'Ex: Compra de lâminas e pomada'
                      }
                      value={description}
                      onChange={(e) => {
                        setDescription(e.target.value);
                        if (formError) setFormError('');
                      }}
                      className="w-full rounded-lg border border-white/15 bg-[#111110] px-3.5 py-2.5 text-sm text-[#F5F3EE] placeholder:text-[#78716C] focus:border-[#C98A3A] focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-3 space-y-1.5">
                    <label htmlFor="cf-amount" className="block text-xs font-medium text-[#D6D3CD]">
                      Valor (R$) *
                    </label>
                    <input
                      id="cf-amount"
                      type="text"
                      inputMode="decimal"
                      required
                      placeholder="35,00"
                      value={amountInput}
                      onChange={(e) => {
                        setAmountInput(e.target.value);
                        if (formError) setFormError('');
                      }}
                      className="w-full rounded-lg border border-white/15 bg-[#111110] px-3.5 py-2.5 font-mono text-sm text-[#F5F3EE] placeholder:text-[#78716C] tabular-nums focus:border-[#C98A3A] focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-4 space-y-1.5">
                    <label htmlFor="cf-date" className="block text-xs font-medium text-[#D6D3CD]">
                      Data *
                    </label>
                    <input
                      id="cf-date"
                      type="date"
                      required
                      value={entryDate}
                      onChange={(e) => setEntryDate(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#111110] px-3.5 py-2.5 font-mono text-sm text-[#F5F3EE] tabular-nums focus:border-[#C98A3A] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <div className="sm:col-span-4 space-y-1.5">
                    <label htmlFor="cf-category" className="block text-xs font-medium text-[#D6D3CD]">
                      Categoria
                    </label>
                    <select
                      id="cf-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as CashFlowCategory)}
                      className="w-full rounded-lg border border-white/15 bg-[#111110] px-3 py-2.5 text-sm text-[#F5F3EE] focus:border-[#C98A3A] focus:outline-none"
                    >
                      {CASHFLOW_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-4 space-y-1.5">
                    <label htmlFor="cf-payment" className="block text-xs font-medium text-[#D6D3CD]">
                      Forma de pagamento
                    </label>
                    <select
                      id="cf-payment"
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                      className="w-full rounded-lg border border-white/15 bg-[#111110] px-3 py-2.5 text-sm text-[#F5F3EE] focus:border-[#C98A3A] focus:outline-none"
                    >
                      {PAYMENT_METHODS.map((pm) => (
                        <option key={pm} value={pm}>
                          {pm}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-4 space-y-1.5">
                    <label htmlFor="cf-notes" className="block text-xs font-medium text-[#D6D3CD]">
                      Observação (opcional)
                    </label>
                    <input
                      id="cf-notes"
                      type="text"
                      maxLength={300}
                      placeholder="Ex: Cliente João"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#111110] px-3.5 py-2.5 text-sm text-[#F5F3EE] placeholder:text-[#78716C] focus:border-[#C98A3A] focus:outline-none"
                    />
                  </div>
                </div>

                {formError ? (
                  <p role="alert" className="text-xs font-medium text-amber-300">
                    {formError}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                  {editingId ? (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="rounded-lg border border-white/15 px-4 py-2.5 text-xs font-medium text-[#D6D3CD] hover:border-white/30"
                    >
                      Cancelar edição
                    </button>
                  ) : null}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#C98A3A] px-5 py-2.5 text-xs font-semibold text-[#111110] hover:bg-[#D99B4A] disabled:opacity-60 transition-colors"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {submitting
                        ? 'Salvando...'
                        : editingId
                          ? 'Salvar alterações'
                          : 'Registrar lançamento'}
                    </span>
                  </button>
                </div>
              </form>

              <div className="rounded-xl border border-white/10 bg-[#181715] overflow-hidden">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 px-6 py-4">
                  <h2 className="text-base font-semibold text-[#F5F3EE]">
                    Movimentações ({visibleEntries.length})
                  </h2>

                  <div className="relative w-full sm:w-64">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#78716C]"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      placeholder="Buscar lançamento..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#111110] pl-9 pr-3 py-2 text-xs text-[#F5F3EE] placeholder:text-[#78716C] focus:border-[#C98A3A] focus:outline-none"
                    />
                  </div>
                </div>

                {loadingEntries ? (
                  <div className="p-6 space-y-3">
                    {[1, 2, 3].map((row) => (
                      <div key={row} className="h-10 rounded bg-white/5" />
                    ))}
                  </div>
                ) : visibleEntries.length === 0 ? (
                  <div className="p-10 text-center space-y-2">
                    <p className="text-sm font-medium text-[#F5F3EE]">
                      Nenhum lançamento encontrado neste filtro.
                    </p>
                    <p className="text-xs text-[#A8A29E]">
                      Use os atalhos ou o formulário acima para registrar a primeira entrada ou
                      saída do caixa.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-white/10 text-[11px] font-medium text-[#A8A29E]">
                          <th className="px-6 py-3">Data</th>
                          <th className="px-4 py-3">Descrição</th>
                          <th className="px-4 py-3">Categoria</th>
                          <th className="px-4 py-3">Pagamento</th>
                          <th className="px-4 py-3 text-right">Valor</th>
                          <th className="px-6 py-3 text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10 text-xs">
                        {visibleEntries.map((item) => (
                          <tr key={item.id} className="hover:bg-white/[0.02] transition-colors">
                            <td className="px-6 py-3 font-mono text-[#A8A29E] tabular-nums whitespace-nowrap">
                              {formatShortDateBR(item.entryDate)}
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-medium text-[#F5F3EE]">{item.description}</p>
                              {item.notes ? (
                                <p className="text-[11px] text-[#78716C] mt-0.5">{item.notes}</p>
                              ) : null}
                            </td>
                            <td className="px-4 py-3 text-[#D6D3CD] whitespace-nowrap">
                              {item.category}
                            </td>
                            <td className="px-4 py-3 text-[#A8A29E] whitespace-nowrap">
                              {item.paymentMethod}
                            </td>
                            <td
                              className={`px-4 py-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                                item.type === 'entrada' ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {item.type === 'entrada' ? '+ ' : '- '}
                              {formatBRL(item.amountCents)}
                            </td>
                            <td className="px-6 py-3 text-right whitespace-nowrap">
                              {confirmDeleteId === item.id ? (
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteEntry(item.id)}
                                    className="text-xs font-semibold text-rose-400 hover:underline"
                                  >
                                    Confirmar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="text-xs text-[#A8A29E] hover:text-[#F5F3EE]"
                                  >
                                    Cancelar
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => startEditing(item)}
                                    aria-label={`Editar ${item.description}`}
                                    className="rounded p-1.5 text-[#A8A29E] hover:bg-white/10 hover:text-[#F5F3EE]"
                                  >
                                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(item.id)}
                                    aria-label={`Excluir ${item.description}`}
                                    className="rounded p-1.5 text-[#A8A29E] hover:bg-rose-500/15 hover:text-rose-300"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
