"use client";

import { Check, ChevronDown, CircleAlert } from "lucide-react";
import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import styles from "./Field.module.css";

interface FieldOwnProps {
  label: ReactNode;
  /** Short guidance under the label. */
  hint?: ReactNode;
  /** Error text; also sets aria-invalid on the control. Keep the user's value — only show the message. */
  error?: ReactNode;
  required?: boolean;
  className?: string;
}

export interface FieldControlProps {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
  required?: boolean;
}

export interface FieldProps extends FieldOwnProps {
  /** Optional id for the control; generated otherwise. */
  id?: string;
  /** Receives the props to spread on a custom control so label/hint/error stay wired. */
  children: (control: FieldControlProps) => ReactNode;
}

/** Label + hint + error wrapper. Input, Textarea and Select use it; use it directly for custom controls. */
export function Field({ id, label, hint, error, required, className, children }: FieldProps) {
  const autoId = useId();
  const controlId = id ?? autoId;
  const hintId = hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={[styles.field, className].filter(Boolean).join(" ")}>
      <label className={styles.label} htmlFor={controlId}>
        {label}
        {required && (
          <span className={styles.required} aria-hidden="true">
            *
          </span>
        )}
      </label>
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {children({
        id: controlId,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
        required,
      })}
      {error && (
        <p id={errorId} className={styles.error}>
          <CircleAlert aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "children">, FieldOwnProps {
  /** Element inside the right edge of the input, e.g. a show/hide password IconButton (size="sm"). */
  suffix?: ReactNode;
  ref?: Ref<HTMLInputElement>;
}

export function Input({ label, hint, error, required, className, suffix, id, ref, ...rest }: InputProps) {
  return (
    <Field id={id} label={label} hint={hint} error={error} required={required} className={className}>
      {(control) => (
        <div className={[styles.control, suffix && styles.hasSuffix].filter(Boolean).join(" ")}>
          <input ref={ref} {...rest} {...control} className={styles.input} />
          {suffix && <span className={styles.suffix}>{suffix}</span>}
        </div>
      )}
    </Field>
  );
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement>, FieldOwnProps {
  ref?: Ref<HTMLTextAreaElement>;
}

export function Textarea({ label, hint, error, required, className, id, ref, ...rest }: TextareaProps) {
  return (
    <Field id={id} label={label} hint={hint} error={error} required={required} className={className}>
      {(control) => <textarea ref={ref} {...rest} {...control} className={styles.textarea} />}
    </Field>
  );
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement>, FieldOwnProps {
  ref?: Ref<HTMLSelectElement>;
}

/** Native <select>; pass <option> children. */
export function Select({ label, hint, error, required, className, id, ref, children, ...rest }: SelectProps) {
  return (
    <Field id={id} label={label} hint={hint} error={error} required={required} className={className}>
      {(control) => (
        <div className={styles.control}>
          <select ref={ref} {...rest} {...control} className={styles.select}>
            {children}
          </select>
          <ChevronDown className={styles.chevron} aria-hidden="true" />
        </div>
      )}
    </Field>
  );
}

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "children"> {
  label: ReactNode;
  hint?: ReactNode;
  /** Keep the label for screen readers only (e.g. a task row that shows the title elsewhere). */
  hideLabel?: boolean;
  /** Strike the label through when checked (done tasks). */
  strikeWhenChecked?: boolean;
  ref?: Ref<HTMLInputElement>;
}

export function Checkbox({
  label,
  hint,
  hideLabel,
  strikeWhenChecked,
  className,
  id,
  ref,
  ...rest
}: CheckboxProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  return (
    <div className={[styles.checkbox, hideLabel && styles.iconOnly, className].filter(Boolean).join(" ")}>
      <span className={styles.checkboxBox}>
        <input
          ref={ref}
          {...rest}
          id={inputId}
          type="checkbox"
          aria-describedby={hintId}
          className={styles.checkboxInput}
        />
        <Check className={styles.check} strokeWidth={3} aria-hidden="true" />
      </span>
      <span className={[styles.checkboxText, hideLabel && "visually-hidden"].filter(Boolean).join(" ")}>
        <label htmlFor={inputId} className={[styles.checkboxLabel, strikeWhenChecked && styles.strike].filter(Boolean).join(" ")}>
          {label}
        </label>
        {hint && (
          <span id={hintId} className={styles.hint}>
            {hint}
          </span>
        )}
      </span>
    </div>
  );
}
