import { ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '../utils/cn';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function Modal({ isOpen, onClose, title, children, size = 'lg' }: ModalProps) {
  if (!isOpen) return null;

  const sizeStyles = {
    sm: 'max-w-md',
    md: 'max-w-2xl',
    lg: 'max-w-4xl',
    xl: 'max-w-6xl',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div
        className={cn(
          'bg-white dark:bg-[#111d35] rounded-xl shadow-2xl w-full max-h-[80vh] overflow-hidden border border-[#c0d4e8] dark:border-[#1e3a5f]',
          sizeStyles[size]
        )}
      >
        <div className="p-6 border-b-2 border-b-[#c5a550] flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#111d35] dark:text-[#c0d4e8] uppercase tracking-wider">{title}</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-[#e8f0f8] dark:hover:bg-[#1a2d4d] rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-[#111d35] dark:text-[#c0d4e8]" />
          </button>
        </div>
        <div className="overflow-y-auto max-h-[60vh]">{children}</div>
      </div>
    </div>
  );
}
