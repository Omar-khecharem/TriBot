import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'danger'
  | 'success'
  | 'accent'
  | 'dark';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
  trailingIcon?: ReactNode;
  fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'border-forest bg-forest text-white shadow-[0_1px_2px_rgba(8,23,36,0.15)] hover:border-navy-800 hover:bg-navy-800',
  secondary:
    'border-line bg-surface text-graphite hover:border-forest/30 hover:bg-paper hover:text-forest',
  ghost: 'border-transparent bg-transparent text-muted hover:bg-forest/[0.05] hover:text-forest',
  danger:
    'border-danger/25 bg-danger/[0.06] text-danger hover:border-danger/40 hover:bg-danger/[0.1]',
  success:
    'border-success-600 bg-success-600 text-white hover:border-success-700 hover:bg-success-700',
  accent:
    'border-lime bg-lime text-navy-950 shadow-[0_1px_2px_rgba(8,23,36,0.2)] hover:border-success-500 hover:bg-success-500',
  dark: 'border-white/15 bg-white/10 text-white hover:border-white/25 hover:bg-white/15',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 rounded-md px-2.5 text-[12px]',
  md: 'h-10 gap-2 rounded-md px-3.5 text-[13px]',
  lg: 'h-11 gap-2 rounded-md px-5 text-sm',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  trailingIcon,
  fullWidth = false,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center border font-semibold transition duration-150 disabled:cursor-not-allowed disabled:opacity-50',
        variantClasses[variant],
        sizeClasses[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : icon}
      <span>{children}</span>
      {!loading && trailingIcon}
    </button>
  );
}
