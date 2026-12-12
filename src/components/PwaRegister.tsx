"use client";

import { useEffect } from "react";
import { toast } from "react-toastify";

const UPDATE_INTERVAL_MS = 60 * 60 * 1000;

const PwaRegister = () => {
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }

    let disposed = false;
    let updateAccepted = false;

    const promptUpdate = (registration: ServiceWorkerRegistration) => {
      if (toast.isActive("sw-update")) return;
      toast.info(
        <div>
          <p className="font-semibold">Hay una nueva versión disponible.</p>
          <button
            type="button"
            className="mt-2 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-tonel"
            onClick={() => {
              updateAccepted = true;
              registration.waiting?.postMessage({ type: "SKIP_WAITING" });
              toast.dismiss("sw-update");
            }}
          >
            Actualizar ahora
          </button>
        </div>,
        { toastId: "sw-update", autoClose: false }
      );
    };

    const trackRegistration = (registration: ServiceWorkerRegistration) => {
      if (disposed) return;

      // Check for updates now and hourly while the app stays open.
      registration.update().catch(() => undefined);
      const interval = window.setInterval(() => {
        registration.update().catch(() => undefined);
      }, UPDATE_INTERVAL_MS);

      registration.addEventListener("updatefound", () => {
        const installing = registration.installing;
        if (!installing) return;
        installing.addEventListener("statechange", () => {
          if (installing.state !== "installed" || disposed) return;
          if (navigator.serviceWorker.controller) {
            // An older worker is controlling: let the user choose when.
            promptUpdate(registration);
          } else {
            // First install: nothing to disrupt, activate immediately.
            installing.postMessage({ type: "SKIP_WAITING" });
          }
        });
      });

      const onControllerChange = () => {
        if (updateAccepted) {
          window.location.reload();
        }
      };
      navigator.serviceWorker.addEventListener(
        "controllerchange",
        onControllerChange
      );

      return () => {
        window.clearInterval(interval);
        navigator.serviceWorker.removeEventListener(
          "controllerchange",
          onControllerChange
        );
      };
    };

    let cleanup: (() => void) | undefined;

    const register = async () => {
      try {
        const registration =
          await navigator.serviceWorker.register("/sw.js");
        cleanup = trackRegistration(registration);
      } catch (error) {
        console.error("No se pudo registrar el service worker.", error);
      }
    };

    if (document.readyState === "complete") {
      void register();
    } else {
      window.addEventListener("load", register, { once: true });
    }

    return () => {
      disposed = true;
      window.removeEventListener("load", register);
      cleanup?.();
    };
  }, []);

  return null;
};

export default PwaRegister;
