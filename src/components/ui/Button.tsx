import type { ButtonHTMLAttributes, ReactNode } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  children: ReactNode
}

const variants = {
  primary:   'bg-amber-400 hover:bg-amber-300 text-slate-900',
  secondary: 'bg-slate-700 hover:bg-slate-600 text-white border border-slate-600',
  danger:    'bg-red-600 hover:bg-red-500 text-white',
  ghost:     'bg-transparent hover:bg-slate-700 text-slate-400 hover:text-white',
}
const sizes = {
  sm: 'px-3 py-1.5 text-sm rounded-lg',
  md: 'px-4 py-2 text-base rounded-xl',
  lg: 'px-6 py-3 text-lg rounded-xl',
}

export default function Button({
  variant = 'primary', size = 'md', className = '', children, ...props
}: ButtonProps) {
  return (
    <button
      className={`${variants[variant]} ${sizes[size]} font-semibold transition-colors
        disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
