import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Shadcn-style Textarea.
 * Also accepts legacy {label, error, maxLength} props for backward compat.
 */
const Textarea = React.forwardRef(
  ({ className, label, error, maxLength, value, ...props }, ref) => {
    const charCount = typeof value === 'string' ? value.length : 0;

    const textarea = (
      <textarea
        ref={ref}
        value={value}
        maxLength={maxLength}
        className={cn(
          'flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm',
          'placeholder:text-muted-foreground',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
          'disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-destructive focus-visible:ring-destructive',
          !label && className
        )}
        {...props}
      />
    );

    if (!label && !error && maxLength == null) return textarea;

    return (
      <div className={label ? className : ''}>
        {label && (
          <label className="mb-1.5 block text-sm font-medium text-foreground">{label}</label>
        )}
        {textarea}
        <div className="mt-1 flex justify-between">
          {error && <p className="text-sm text-destructive">{error}</p>}
          {maxLength != null && (
            <p className="ml-auto text-xs text-muted-foreground">
              {charCount}/{maxLength}
            </p>
          )}
        </div>
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';

export { Textarea };
export default Textarea;
