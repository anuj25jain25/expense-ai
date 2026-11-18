"use client";

import { useId, useState } from "react";
import type { FormEvent } from "react";
import { CATEGORIES, type Receipt } from "../lib/receipt";
import {
  parseReceiptForm,
  toFormValues,
  type ReceiptFormErrors,
  type ReceiptFormField,
  type ReceiptFormValues,
} from "../lib/receipt-form";
import { FormField, inputClassName } from "./FormField";

type ReceiptEditFormProps = {
  receipt: Receipt;
  onSave: (receipt: Receipt) => void;
  onCancel: () => void;
};

const AMOUNT_FIELDS: { field: ReceiptFormField; label: string }[] = [
  { field: "subtotal", label: "Subtotal" },
  { field: "tax", label: "Tax" },
  { field: "tip", label: "Tip" },
  { field: "total", label: "Total" },
];

/** Lets the user fix anything Claude read wrong. */
export function ReceiptEditForm({ receipt, onSave, onCancel }: ReceiptEditFormProps) {
  const idPrefix = useId();
  const [values, setValues] = useState<ReceiptFormValues>(() => toFormValues(receipt));
  const [errors, setErrors] = useState<ReceiptFormErrors>({});

  function fieldProps(field: ReceiptFormField) {
    const id = `${idPrefix}-${field}`;
    return {
      id,
      value: values[field],
      "aria-invalid": errors[field] ? true : undefined,
      "aria-describedby": errors[field] ? `${id}-error` : undefined,
      onChange: (event: { target: { value: string } }) =>
        setValues((current) => ({ ...current, [field]: event.target.value })),
    };
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = parseReceiptForm(values);
    if (result.ok) {
      onSave(result.receipt);
    } else {
      setErrors(result.errors);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <FormField id={`${idPrefix}-merchant`} label="Store" error={errors.merchant}>
        <input type="text" autoFocus className={inputClassName} {...fieldProps("merchant")} />
      </FormField>

      <div className="grid grid-cols-2 gap-3">
        <FormField id={`${idPrefix}-date`} label="Date" error={errors.date}>
          <input type="date" className={inputClassName} {...fieldProps("date")} />
        </FormField>
        <FormField id={`${idPrefix}-category`} label="Category" error={errors.category}>
          <select className={inputClassName} {...fieldProps("category")}>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <FormField id={`${idPrefix}-currency`} label="Currency (as printed, e.g. USD or CAD)" error={errors.currency}>
        <input
          type="text"
          maxLength={3}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          placeholder="USD"
          className={`${inputClassName} uppercase`}
          {...fieldProps("currency")}
        />
      </FormField>

      <div className="grid grid-cols-2 gap-3">
        {AMOUNT_FIELDS.map(({ field, label }) => (
          <FormField key={field} id={`${idPrefix}-${field}`} label={label} error={errors[field]}>
            <div>
              <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                className={`${inputClassName} tabular-nums`}
                {...fieldProps(field)}
              />
            </div>
          </FormField>
        ))}
      </div>

      <div className="flex gap-3 pt-1">
        <button
          type="submit"
          className="flex min-h-11 flex-1 items-center justify-center rounded-xl bg-accent px-4 font-semibold text-navy-950 hover:bg-accent-strong"
        >
          Save changes
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="flex min-h-11 flex-1 items-center justify-center rounded-xl border border-navy-600 px-4 font-semibold text-ink hover:bg-navy-800"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
