import {
  ArrowUpRight,
  Banknote,
  History,
  Store,
  Volume2,
  VolumeX,
  Wallet,
} from "lucide-react";
import Link from "next/link";

type PosHeaderProps = {
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenHistory: () => void;
  onOpenCash: () => void;
};

export const PosHeader = ({
  soundEnabled,
  onToggleSound,
  onOpenHistory,
  onOpenCash,
}: PosHeaderProps) => (
  <div className="flex flex-wrap shrink-0 items-center justify-between gap-x-3 gap-y-2">
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-tonel text-amber sm:h-9 sm:w-9">
        <Store className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="whitespace-nowrap font-display text-base font-semibold leading-tight text-tonel sm:text-lg">
          Registradora
        </p>
        <p className="hidden text-[9px] font-semibold text-espresso/65 min-[430px]:block">
          Los Toneles · Caja
        </p>
      </div>
    </div>
    <div className="ml-auto flex shrink-0 items-center gap-1.5">
      <span className="hidden items-center gap-1.5 rounded-lg border border-olive/30 bg-white px-3 py-1.5 text-[10px] font-semibold text-olive xl:inline-flex">
        <Banknote className="h-4 w-4" />
        Solo efectivo
      </span>
      <button
        type="button"
        onClick={onToggleSound}
        className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-colors ${
          soundEnabled
            ? "border-olive/40 bg-white text-olive"
            : "border-tonel/15 bg-white text-espresso/65"
        }`}
        title={soundEnabled ? "Silenciar alertas" : "Activar sonido"}
        aria-label={soundEnabled ? "Silenciar alertas" : "Activar sonido"}
      >
        {soundEnabled ? (
          <Volume2 className="h-4 w-4" />
        ) : (
          <VolumeX className="h-4 w-4" />
        )}
      </button>
      <button
        type="button"
        onClick={onOpenHistory}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-tonel/15 bg-white px-3 py-2 text-[11px] font-semibold text-tonel transition-colors hover:bg-sand"
        title="Historial de ventas"
      >
        <History className="h-4 w-4" />
        <span className="hidden sm:inline">Historial</span>
      </button>
      <button
        type="button"
        onClick={onOpenCash}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-tonel/15 bg-white px-3 py-2 text-[11px] font-semibold text-tonel transition-colors hover:bg-sand"
        title="Cierre de caja"
      >
        <Wallet className="h-4 w-4" />
        <span className="hidden sm:inline">Caja</span>
      </button>
      <Link
        href="/admin/orders"
        aria-label="Salir de la caja"
        title="Salir de la caja"
        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-tonel px-2.5 py-2 text-[11px] font-semibold text-cream transition-colors hover:bg-tonel-deep sm:px-3"
      >
        <span className="hidden min-[430px]:inline">Salir</span>
        <ArrowUpRight className="h-4 w-4" />
      </Link>
    </div>
  </div>
);
