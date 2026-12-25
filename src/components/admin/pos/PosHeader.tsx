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
  cashIsOpen: boolean;
  onToggleSound: () => void;
  onOpenHistory: () => void;
  onOpenCash: () => void;
};

export const PosHeader = ({
  soundEnabled,
  cashIsOpen,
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
        <p className="hidden text-[9px] font-bold uppercase tracking-[0.18em] text-espresso/65 min-[430px]:block">
          Los Toneles · Caja
        </p>
      </div>
    </div>
    <div className="ml-auto flex shrink-0 items-center gap-1.5">
      <span className="hidden items-center gap-1.5 rounded-full border border-olive/20 bg-olive/10 px-3 py-1.5 text-[10px] font-semibold text-olive xl:inline-flex">
        <Banknote className="h-3.5 w-3.5" />
        Solo efectivo
      </span>
      <button
        type="button"
        onClick={onToggleSound}
        className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full border px-2.5 transition sm:px-3 ${
          soundEnabled
            ? "border-olive/20 bg-olive/10 text-olive"
            : "border-tonel/15 bg-white text-espresso/65"
        }`}
        title={
          soundEnabled
            ? "Desactivar el sonido de pedidos nuevos"
            : "Activar el sonido de pedidos nuevos"
        }
        aria-label={
          soundEnabled
            ? "Desactivar el sonido de pedidos nuevos"
            : "Activar el sonido de pedidos nuevos"
        }
      >
        {soundEnabled ? (
          <Volume2 className="h-4 w-4 shrink-0" />
        ) : (
          <VolumeX className="h-4 w-4 shrink-0" />
        )}
        <span className="hidden text-[11px] font-bold min-[430px]:inline">
          {soundEnabled ? "Sonido activado" : "Sonido desactivado"}
        </span>
      </button>
      <button
        type="button"
        onClick={onOpenHistory}
        className="inline-flex items-center gap-1.5 rounded-full border border-tonel/15 bg-white px-3 py-2 text-[11px] font-bold text-tonel transition hover:bg-sand"
        title="Historial de ventas"
      >
        <History className="h-3.5 w-3.5 shrink-0" />
        <span className="hidden sm:inline">Historial de ventas</span>
      </button>
      <button
        type="button"
        onClick={onOpenCash}
        className="inline-flex items-center gap-1.5 rounded-full border border-tonel/15 bg-white px-3 py-2 text-[11px] font-bold text-tonel transition hover:bg-sand"
        title={
          cashIsOpen
            ? "Ver el cierre de la caja abierta"
            : "Abrir la caja del turno"
        }
        aria-label={
          cashIsOpen ? "Cerrar la caja del turno" : "Abrir la caja del turno"
        }
      >
        <Wallet className="h-3.5 w-3.5 shrink-0" />
        <span className="hidden sm:inline">
          {cashIsOpen ? "Cerrar caja" : "Abrir caja"}
        </span>
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${cashIsOpen ? "bg-olive" : "bg-espresso/30"}`}
          aria-hidden="true"
        />
      </button>
      <Link
        href="/admin"
        aria-label="Volver al menú de administración"
        title="Volver al menú de administración"
        className="inline-flex items-center gap-1.5 rounded-full bg-tonel px-2.5 py-2 text-[11px] font-bold text-cream transition hover:bg-tonel-deep sm:px-3"
      >
        <span className="hidden min-[430px]:inline">Administración</span>
        <ArrowUpRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  </div>
);
