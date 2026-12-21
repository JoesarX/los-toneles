const HONDURAS_BILLS = [1, 5, 10, 20, 50, 100, 500];

type TenderPanelProps = {
  cashGiven: string;
  onCashInput: (raw: string) => void;
  billCounts: Record<number, number>;
  onAddBill: (bill: number) => void;
  onRemoveBill: (bill: number) => void;
  onClearCash: () => void;
  onSetExactCash: () => void;
  totalCents: number;
};

export const TenderPanel = ({
  cashGiven,
  onCashInput,
  billCounts,
  onAddBill,
  onRemoveBill,
  onClearCash,
  onSetExactCash,
  totalCents,
}: TenderPanelProps) => (
  <div className="mt-2 shrink-0">
    <div className="flex items-center justify-between gap-2">
      <label
        htmlFor="cash-given"
        className="text-[10px] font-semibold text-espresso/65"
      >
        Efectivo recibido
      </label>
      {cashGiven.trim() !== "" && (
        <button
          type="button"
          onClick={onClearCash}
          className="inline-flex min-h-10 items-center px-2 text-[9px] font-semibold text-terracotta-deep transition-colors hover:underline"
        >
          Limpiar
        </button>
      )}
    </div>
    <div className="mt-1 flex items-center gap-2 rounded-lg border border-sand bg-white px-2.5 py-2 focus-within:border-terracotta">
      <span className="text-xs font-semibold text-espresso/65">L.</span>
      <input
        id="cash-given"
        type="text"
        inputMode="decimal"
        value={cashGiven}
        onChange={(event) => onCashInput(event.target.value)}
        placeholder="0.00"
        className="w-full bg-transparent text-base font-semibold text-tonel outline-none placeholder:text-espresso/25"
      />
    </div>
    <div className="mt-1.5 grid grid-cols-4 gap-1.5">
      {HONDURAS_BILLS.map((bill) => {
        const count = billCounts[bill] ?? 0;

        return (
          <div
            key={bill}
            className={`flex h-10 overflow-hidden rounded-md border transition-colors ${
              count > 0
                ? "border-terracotta/40 bg-terracotta/10"
                : "border-tonel/15 bg-white"
            }`}
          >
            <button
              type="button"
              onClick={() => onAddBill(bill)}
              className={`flex min-w-0 flex-1 items-center justify-center gap-0.5 whitespace-nowrap px-1 text-[10px] font-semibold transition-colors hover:bg-sand/70 ${
                count > 0 ? "text-terracotta-deep" : "text-tonel"
              }`}
              aria-label={`Sumar billete de ${bill} lempiras`}
            >
              <span>L.{bill}</span>
              {count > 0 && (
                <span className="rounded-lg bg-terracotta-deep px-1 text-[8px] text-white">
                  ×{count}
                </span>
              )}
            </button>
            {count > 0 && (
              <button
                type="button"
                onClick={() => onRemoveBill(bill)}
                className="w-6 shrink-0 border-l border-terracotta/20 text-[11px] font-semibold text-terracotta-deep transition-colors hover:bg-terracotta/15"
                aria-label={`Quitar billete de ${bill} lempiras`}
              >
                −
              </button>
            )}
          </div>
        );
      })}
      <button
        type="button"
        onClick={onSetExactCash}
        disabled={totalCents <= 0}
        className="flex h-10 items-center justify-center rounded-md border border-olive/30 bg-white text-[10px] font-semibold text-olive transition-colors hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40"
      >
        Exacto
      </button>
    </div>
  </div>
);
