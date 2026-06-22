import { ReactNode } from 'react';
import { cn } from '../utils/cn';

interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  className?: string;
  title?: string;
  icon?: ReactNode;
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  disabled = false,
  className,
  title,
  icon,
}: ButtonProps) {
  const baseStyles =
    'inline-flex items-center justify-center gap-2 font-semibold rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-wider text-xs';

  const variantStyles = {
    primary:
      'bg-[#1e3a5f] hover:bg-[#2a4a72] text-white focus:ring-[#1e3a5f] border border-[#2a4a72]',
    secondary:
      'bg-[#e8f0f8] hover:bg-[#c0d4e8] dark:bg-[#1a2d4d] dark:hover:bg-[#2a4a72] text-[#111d35] dark:text-[#c0d4e8] focus:ring-[#1e3a5f] border border-[#c0d4e8] dark:border-[#1e3a5f]',
    danger:
      'bg-[#b91c1c] hover:bg-[#991b1b] text-white focus:ring-[#b91c1c] border border-[#dc2626]',
    ghost:
      'hover:bg-[#e8f0f8] dark:hover:bg-[#1a2d4d] text-[#1e3a5f] dark:text-[#8aa8cc] focus:ring-[#1e3a5f]',
  };

  const sizeStyles = {
    sm: 'px-3 py-1.5',
    md: 'px-4 py-2',
    lg: 'px-6 py-3',
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cn(
        baseStyles,
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
    >
      {icon}
      {children}
    </button>
  );
}
