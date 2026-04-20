import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Shadcn-style Input.
 *
 * Also accepts the legacy {label, error, icon} props used by older pages
 * and wraps the input with a label + error message.
 */
const Input = React.forwardRef(
  ({ className, type = 'text', label, error, icon, ...props }, ref) => {
    const input = (
      <input
        type={type}
        ref={ref}
        className={cn(
          'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors',
          'file:border-0 file:bg-transparent file:text-sm file:font-medium',
          'placeholder:text-muted-foreground',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
          'disabled:cursor-not-allowed disabled:opacity-50',
          icon && 'pl-10',
          error && 'border-destructive focus-visible:ring-destructive',
          !label && className
        )}
        {...props}
      />
    );

    if (!label && !error && !icon) return input;

    return (
      <div className={cn(label ? className : '')}>
        {label && (
          <label className="mb-1.5 block text-sm font-medium text-foreground">{label}</label>
        )}
        <div className="relative">
          {icon && (
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
              {icon}
            </div>
          )}
          {input}
        </div>
        {error && <p className="mt-1 text-sm text-destructive">{error}</p>}
      </div>
    );
  }
);
Input.displayName = 'Input';

export { Input };
export default Input;
