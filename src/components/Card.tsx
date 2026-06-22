import { ReactNode } from 'react';
import { cn } from '../utils/cn';

interface CardProps {
  children: ReactNode;
  className?: string;
  title?: string;
  icon?: ReactNode;
  footer?: ReactNode;
}

export function Card({ children, className, title, icon, footer }: CardProps) {
  return (
    <div
      className={cn(
        'bg-white dark:bg-[#111d35] rounded-xl shadow-lg',
        'border border-[#c0d4e8] dark:border-[#1e3a5f]',
        className
      )}
    >
      {title && (
        <div className="px-6 py-4 border-b border-[#c0d4e8] dark:border-[#1e3a5f] border-b-2 border-b-[#c5a550]">
          <h2 className="text-sm font-bold text-[#111d35] dark:text-[#c0d4e8] flex items-center gap-2 uppercase tracking-wider">
            {icon}
            {title}
          </h2>
        </div>
      )}
      <div className="p-6">{children}</div>
      {footer && (
        <div className="px-6 py-4 border-t border-[#c0d4e8] dark:border-[#1e3a5f] bg-[#f0f5fa] dark:bg-[#0a1628] rounded-b-xl">
          {footer}
        </div>
      )}
    </div>
  );
}
