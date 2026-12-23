import React from 'react';
import { classNames } from '@/utils/format';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'ember';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-emerald-600 text-ivory-50 hover:bg-emerald-700 active:bg-emerald-800 border border-emerald-700/60',
  ember:
    'bg-ember-600 text-ivory-50 hover:bg-ember-700 active:bg-ember-800 border border-ember-700/60',
  secondary:
    'bg-charcoal-900 text-ivory-50 hover:bg-charcoal-800 dark:bg-ivory-100 dark:text-charcoal-950 dark:hover:bg-ivory-200 border border-charcoal-800 dark:border-ivory-300',
  outline:
    'bg-ivory-50 text-charcoal-900 border border-ivory-300 hover:bg-ivory-200/70 dark:bg-charcoal-850 dark:text-ivory-100 dark:border-charcoal-700 dark:hover:bg-charcoal-800',
  ghost:
    'bg-transparent text-charcoal-700 hover:bg-ivory-200/80 dark:text-charcoal-300 dark:hover:bg-charcoal-800 border border-transparent',
  danger:
    'bg-brick-600 text-ivory-50 hover:bg-brick-700 border border-brick-700/60',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-9 px-3.5 text-sm gap-2',
  lg: 'h-11 px-5 text-sm gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  className,
  disabled,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={classNames(
        'inline-flex items-center justify-center rounded-md font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-55 whitespace-nowrap',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...rest}
    >
      {leftIcon}
      {children}
      {rightIcon}
    </button>
  );
}

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
  subtle?: boolean;
}

export function Card({ padded = true, subtle = false, className, children, ...rest }: CardProps) {
  return (
    <div
      className={classNames(
        'rounded-card',
        subtle ? 'cp-subtle' : 'cp-surface',
        padded && 'p-4 sm:p-5',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

interface FieldWrapperProps {
  label?: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}

export function FieldWrapper({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
}: FieldWrapperProps) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={htmlFor}
          className="block text-xs font-semibold uppercase tracking-wide text-charcoal-600 dark:text-charcoal-300"
        >
          {label}
          {required && <span className="ml-0.5 text-brick-600">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs font-medium text-brick-600 dark:text-brick-500">{error}</p>
      ) : hint ? (
        <p className="text-xs text-charcoal-500 dark:text-charcoal-400">{hint}</p>
      ) : null}
    </div>
  );
}

const INPUT_BASE =
  'w-full rounded-md border border-ivory-300 bg-ivory-50 px-3 text-sm text-charcoal-900 placeholder:text-charcoal-400 transition-colors focus:border-emerald-600 focus:outline-none dark:border-charcoal-700 dark:bg-charcoal-900 dark:text-ivory-100 dark:placeholder:text-charcoal-500 dark:focus:border-emerald-500 disabled:opacity-60';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input ref={ref} className={classNames(INPUT_BASE, 'h-9', className)} {...props} />
));
Input.displayName = 'Input';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select ref={ref} className={classNames(INPUT_BASE, 'h-9 pr-8', className)} {...props}>
    {children}
  </select>
));
Select.displayName = 'Select';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea ref={ref} className={classNames(INPUT_BASE, 'py-2 leading-relaxed', className)} {...props} />
));
Textarea.displayName = 'Textarea';
