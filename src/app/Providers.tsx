import type { ReactNode } from "react";

import { ConfirmationProvider } from "@/context/ConfirmationContext";
import { MovesProvider } from "@/context/MovesContext";
import { PokedexProvider } from "@/context/PokedexContext";
import { ToastProvider } from "@/context/ToastContext";

interface AppProvidersProps {
  children: ReactNode;
}

export const AppProviders = ({ children }: AppProvidersProps) => (
  <PokedexProvider>
    <MovesProvider>
      <ConfirmationProvider>
        <ToastProvider>{children}</ToastProvider>
      </ConfirmationProvider>
    </MovesProvider>
  </PokedexProvider>
);
