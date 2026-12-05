import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dark';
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
    'border-forest bg-forest text-paper shadow-[0_12px_30px_-18px_rgba(23,63,53,0.9)] hover:border-forest/90 hover:bg-[#1D4C40]',
  secondary:
    'border-line bg-surface text-graphite hover:border-forest/25 hover:bg-white hover:text-forest',
  ghost: 'border-transparent bg-transparent text-muted hover:bg-forest/[0.06] hover:text-forest',
  danger:
    'border-danger/20 bg-danger/[0.08] text-danger hover:border-danger/35 hover:bg-danger/[0.13]',
  dark: 'border-white/10 bg-white/10 text-paper hover:border-lime/30 hover:bg-white/[0.16]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 gap-2 rounded-lg px-3 text-[12px]',
  md: 'h-11 gap-2.5 rounded-xl px-4 text-[13px]',
  lg: 'h-12 gap-2.5 rounded-xl px-5 text-sm',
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
        'inline-flex items-center justify-center border font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-50',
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
