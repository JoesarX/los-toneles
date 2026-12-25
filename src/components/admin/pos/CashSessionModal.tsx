import type { CashSessionSummary } from "@/types/types";
import { Banknote, Loader2, Wallet, X } from "lucide-react";

import { useModalA11y } from "@/components/admin/pos/useModalA11y";
import { formatMoney, fromCents, parseTenderInput } from "@/lib/money";

type CashSessionModalProps = {
  session: CashSessionSummary | null;
  isLoading: boolean;
  hasError: boolean;
  onRetry: () => void;
  onClose: () => void;
  startingCash: string;
  onStartingCashChange: (value: string) => void;
  countedCash: string;
  onCountedCashChange: (value: string) => void;
  notes: string;
  onNotesChange: (value: string) => void;
  isSaving: boolean;
  onSave: (action: "open" | "close") => void;
};

export const CashSessionModal = ({
  session,
  isLoading,
  hasError,
  onRetry,
  onClose,
  startingCash,
  onStartingCashChange,
  countedCash,
  onCountedCashChange,
  notes,
  onNotesChange,
  isSaving,
  onSave,
}: CashSessionModalProps) => {
  useModalA11y(onClose);

  const countedCashCents = parseTenderInput(countedCash);
  const cashDifference =
    session && countedCashCents !== null
      ? fromCents(countedCashCents) - session.expectedCash
      : null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-espresso/50 p-3 backdrop-blur-sm sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cash-session-title"
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-3xl border border-sand bg-cream p-4 shadow-lift sm:p-5"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-terracotta-deep">
              <Wallet className="h-3.5 w-3.5" />
              Control de efectivo
            </p>
            <h2
              id="cash-session-title"
              className="mt-1 font-display text-2xl font-semibold text-tonel"
            >
              {session ? "Cierre de caja" : "Abrir caja"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-espresso/65 transition hover:bg-sand hover:text-tonel"
            aria-label="Cerrar ventana"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-xs font-semibold text-espresso/65">
            <Loader2 className="h-4 w-4 animate-spin" />
            Consultando caja...
          </div>
        ) : hasError ? (
          <div className="mt-4 rounded-2xl border border-terracotta/20 bg-terracotta/5 p-4 text-center">
            <p className="text-xs font-semibold text-terracotta-deep">
              No pudimos consultar el estado de la caja.
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 rounded-full bg-tonel px-4 py-2 text-[10px] font-bold text-cream"
            >
              Reintentar
            </button>
          </div>
        ) : session ? (
          <div className="mt-4 space-y-3">
            <div className="rounded-2xl border border-sand bg-white/80 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-espresso/65">
                  Caja abierta
                </p>
                <p className="text-[10px] font-semibold text-espresso/65">
                  {new Date(session.startTime).toLocaleString("es-HN", {
                    day: "2-digit",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-cream/70 p-2.5">
                  <p className="text-[9px] font-bold uppercase text-espresso/65">
                    Fondo inicial
                  </p>
                  <p className="mt-0.5 font-bold text-tonel">
                    {formatMoney(session.startingCash)}
                  </p>
                </div>
                <div className="rounded-xl bg-cream/70 p-2.5">
                  <p className="text-[9px] font-bold uppercase text-espresso/65">
                    Ventas
                  </p>
                  <p className="mt-0.5 font-bold text-tonel">
                    {formatMoney(session.totalSales)}
                  </p>
                </div>
                <div className="rounded-xl bg-cream/70 p-2.5">
                  <p className="text-[9px] font-bold uppercase text-espresso/65">
                    Órdenes
                  </p>
                  <p className="mt-0.5 font-bold text-tonel">
                    {session.orders}
                  </p>
                </div>
                <div className="rounded-xl bg-cream/70 p-2.5">
                  <p className="text-[9px] font-bold uppercase text-espresso/65">
                    Cambio entregado
                  </p>
                  <p className="mt-0.5 font-bold text-tonel">
                    {formatMoney(session.changeGiven)}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex items-end justify-between gap-3 rounded-xl bg-tonel/5 px-3 py-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-tonel/60">
                  Efectivo esperado
                </p>
                <p className="font-display text-3xl font-semibold leading-none text-tonel">
                  {formatMoney(session.expectedCash)}
                </p>
              </div>
            </div>

            <label className="block">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-espresso/65">
                Efectivo contado
              </span>
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-sand bg-white px-3 py-2.5 focus-within:border-terracotta">
                <span className="text-xs font-bold text-espresso/65">L.</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={countedCash}
                  onChange={(event) =>
                    onCountedCashChange(
                      event.target.value.replace(/[^0-9.]/g, "")
                    )
                  }
                  placeholder="0.00"
                  className="w-full bg-transparent text-lg font-bold text-tonel outline-none placeholder:text-espresso/25"
                />
              </div>
            </label>

            {cashDifference !== null &&
              (Math.abs(cashDifference) < 0.01 ? (
                <p className="text-xs font-bold text-olive">
                  Cuadra perfecto: contaste exactamente el efectivo
                  esperado.
                </p>
              ) : cashDifference > 0 ? (
                <p className="text-xs font-bold text-tonel">
                  Te sobran {formatMoney(cashDifference)}: contaste más
                  efectivo del esperado. Puedes cerrar así; anota el
                  motivo en Observaciones si lo sabes.
                </p>
              ) : (
                <p className="text-xs font-bold text-terracotta-deep">
                  Te faltan {formatMoney(Math.abs(cashDifference))}:
                  contaste menos del efectivo esperado. Revisa el conteo
                  antes de cerrar; si falta, anótalo en Observaciones.
                </p>
              ))}

            <input
              value={notes}
              onChange={(event) => onNotesChange(event.target.value)}
              placeholder="Observaciones del cierre (opcional)"
              className="w-full rounded-xl border border-sand bg-white px-3 py-2.5 text-xs outline-none focus:border-terracotta"
            />

            <button
              type="button"
              onClick={() => onSave("close")}
              disabled={isSaving || countedCashCents === null}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-terracotta-deep px-4 py-3 text-sm font-bold text-white transition hover:bg-terracotta-deep disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wallet className="h-4 w-4" />
              )}
              Cerrar caja
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <p className="rounded-2xl border border-dashed border-sand-deep bg-white/50 p-3 text-xs leading-relaxed text-espresso/65">
              No hay una caja abierta. Registra el fondo inicial para
              comenzar a controlar el efectivo de este turno.
            </p>
            <label className="block">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-espresso/65">
                Fondo inicial
              </span>
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-sand bg-white px-3 py-2.5 focus-within:border-terracotta">
                <span className="text-xs font-bold text-espresso/65">L.</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={startingCash}
                  onChange={(event) =>
                    onStartingCashChange(
                      event.target.value.replace(/[^0-9.]/g, "")
                    )
                  }
                  placeholder="0.00"
                  className="w-full bg-transparent text-lg font-bold text-tonel outline-none placeholder:text-espresso/25"
                />
              </div>
            </label>
            <button
              type="button"
              onClick={() => onSave("open")}
              disabled={isSaving || parseTenderInput(startingCash) === null}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-tonel px-4 py-3 text-sm font-bold text-cream transition hover:bg-tonel-deep disabled:opacity-50"
            >
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Banknote className="h-4 w-4" />
              )}
              Abrir caja
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
