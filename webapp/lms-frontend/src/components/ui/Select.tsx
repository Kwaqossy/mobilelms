import React, { useId } from 'react';
import type { SelectHTMLAttributes } from 'react';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
    label?: string;
    error?: string;
    help?: string;
    options?: Array<{ value: string | number; label: string }>;
}

const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
    ({ label, error, help, className = '', id, options, children, ...props }, ref) => {
        const generatedId = useId();
        const selectId = id || generatedId;

        return (
            <div className="form-group">
                {label && (
                    <label htmlFor={selectId} className="form-label">
                        {label}
                    </label>
                )}
                <select
                    ref={ref}
                    id={selectId}
                    className={`form-select ${error ? 'input-error' : ''} ${className}`}
                    {...props}
                >
                    {children}
                    {options?.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </select>
                {help && !error && <span className="form-help">{help}</span>}
                {error && <span className="form-error">{error}</span>}
            </div>
        );
    }
);

Select.displayName = 'Select';

export default Select;
