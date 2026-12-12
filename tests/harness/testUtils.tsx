import {
  type RenderOptions,
  type RenderResult,
  render,
} from "@testing-library/react";
import type React from "react";
import type { ReactElement } from "react";
import { MemoryRouter } from "react-router-dom";

import { ConfirmationProvider } from "@/context/ConfirmationContext";
import { MovesProvider } from "@/context/MovesContext";
import { PokedexProvider } from "@/context/PokedexContext";
import { ToastProvider } from "@/context/ToastContext";

const AllTheProviders = ({ children }: { children: React.ReactNode }) => {
  return (
    <MemoryRouter>
      <PokedexProvider>
        <MovesProvider>
          <ConfirmationProvider>
            <ToastProvider>{children}</ToastProvider>
          </ConfirmationProvider>
        </MovesProvider>
      </PokedexProvider>
    </MemoryRouter>
  );
};

const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, "wrapper">
): RenderResult => render(ui, { wrapper: AllTheProviders, ...options });

export * from "@testing-library/react";
export { customRender as render };
