import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'brand' | 'brand-blue' | 'secondary' | 'outline' | 'outline-danger' | 'danger';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /** `pill`: bordes totalmente redondeados (acciones compactas y de tarjetas). */
  shape?: 'rounded' | 'pill';
  isLoading?: boolean;
  ref?: React.Ref<HTMLButtonElement>;
}

const variantClasses: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'bg-brand-blue text-white hover:bg-brand-blue-dark focus:ring-brand-blue',
  brand: 'bg-brand-green text-white hover:bg-brand-green-dark focus:ring-brand-green',
  'brand-blue': 'bg-brand-blue text-white hover:bg-brand-blue-dark focus:ring-brand-blue',
  secondary: 'bg-brand-night text-white hover:bg-brand-night/90 focus:ring-brand-ink',
  outline: 'border border-brand-line text-brand-ink hover:bg-brand-ice focus:ring-brand-line',
  'outline-danger':
    'border border-brand-line bg-white text-brand-red hover:bg-brand-red-tint focus:ring-brand-red',
  danger: 'bg-brand-red text-white hover:bg-brand-red/90 focus:ring-brand-red',
};

const sizeClasses: Record<NonNullable<ButtonProps['size']>, string> = {
  xs: 'px-4 py-1.5 text-xs',
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-3 text-base',
};

const shapeClasses: Record<NonNullable<ButtonProps['shape']>, string> = {
  rounded: 'rounded-lg',
  pill: 'rounded-full',
};

export function Button({
  variant = 'primary',
  size = 'md',
  shape = 'rounded',
  isLoading = false,
  className = '',
  disabled,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 ${shapeClasses[shape]} font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      disabled={disabled || isLoading}
      {...rest}
    >
      {isLoading && (
        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
        </svg>
      )}
      {children}
    </button>
  );
}
