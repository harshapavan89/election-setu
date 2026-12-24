"use client";

import { AuthProvider } from "@/context/AuthProvider";
import { LocaleProvider } from "@/context/LocaleProvider";
import { QueryProvider } from "@/context/QueryProvider";
import { ToastProvider } from "@/context/ToastProvider";
import { NativeBridge } from "@/components/native/NativeBridge";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      <LocaleProvider initialLocale="hi">
        <AuthProvider>
          <ToastProvider>
            <NativeBridge />
            {children}
          </ToastProvider>
        </AuthProvider>
      </LocaleProvider>
    </QueryProvider>
  );
}
