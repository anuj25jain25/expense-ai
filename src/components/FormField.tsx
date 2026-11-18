import type { ReactNode } from "react";

type FormFieldProps = {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
};

/** A label, an input (passed as children) and its error message. */
export function FormField({ id, label, error, children }: FormFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-mist">
        {label}
      </label>
      <div className="mt-1">{children}</div>
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-coral">
          {error}
        </p>
      )}
    </div>
  );
}

/** Shared look for text inputs and selects inside the form. */
export const inputClassName =
  "block min-h-11 w-full rounded-lg border border-navy-600 bg-navy-950 px-3 text-base text-ink aria-invalid:border-coral";
