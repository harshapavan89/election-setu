"use client";

import { forwardRef, useId } from "react";
import { cn } from "@/lib/cn";

const CONTROL =
  "w-full rounded-card border border-line bg-cream px-4 text-navy placeholder:text-muted/70 " +
  "focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15";

interface FieldWrapperProps {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: (id: string) => React.ReactNode;
}

export function Field({ label, hint, error, required, children }: FieldWrapperProps) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-semibold text-navy">
          {label}
          {required && <span className="text-red"> *</span>}
        </label>
      )}
      {children(id)}
      {error ? (
        <p className="text-sm text-red">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...rest }, ref) {
    return <input ref={ref} className={cn(CONTROL, "h-12", className)} {...rest} />;
  },
);

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...rest }, ref) {
  return <textarea ref={ref} className={cn(CONTROL, "min-h-28 py-3", className)} {...rest} />;
});

export const Select = forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(function Select({ className, children, ...rest }, ref) {
  return (
    <select ref={ref} className={cn(CONTROL, "h-12 appearance-none pr-10", className)} {...rest}>
      {children}
    </select>
  );
});
