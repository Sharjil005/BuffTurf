import { type ButtonHTMLAttributes } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'relative overflow-hidden bg-gradient-to-r from-emerald-500 to-green-500 text-black font-bold shadow-[0_0_20px_-3px_rgba(34,197,94,0.4)] hover:shadow-[0_0_30px_-2px_rgba(34,197,94,0.65)] hover:from-emerald-400 hover:to-green-400 active:scale-[0.97] before:absolute before:inset-0 before:bg-white/0 hover:before:bg-white/10 before:transition-all before:duration-200',
  secondary:
    'bg-[#121E19]/80 border border-emerald-500/25 text-slate-200 hover:bg-[#1A2B24] hover:border-emerald-500/50 hover:text-white active:scale-[0.97] hover:shadow-[0_0_15px_-5px_rgba(34,197,94,0.3)]',
  accent:
    'relative overflow-hidden bg-gradient-to-r from-amber-500 to-orange-500 text-black font-bold shadow-[0_0_20px_-3px_rgba(245,158,11,0.35)] hover:from-amber-400 hover:to-orange-400 active:scale-[0.97] hover:shadow-[0_0_25px_-3px_rgba(245,158,11,0.5)]',
  ghost:
    'bg-transparent text-slate-300 hover:text-white hover:bg-white/8 active:scale-[0.97] border border-transparent hover:border-white/10',
  danger:
    'bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 hover:border-red-500/50 hover:text-red-300 active:scale-[0.97]',
};

const sizeStyles = {
  sm: 'px-3.5 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'px-5 py-2.5 text-sm rounded-xl gap-2',
  lg: 'px-7 py-3.5 text-base rounded-xl font-bold tracking-wide gap-2',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center font-display transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed cursor-pointer ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}