import React, { useId } from 'react';
import type { TextareaHTMLAttributes } from 'react';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
    label?: string;
    error?: string;
    help?: string;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
    ({ label, error, help, className = '', id, ...props }, ref) => {
        const generatedId = useId();
        const textareaId = id || generatedId;

        return (
            <div className="form-group">
                {label && (
                    <label htmlFor={textareaId} className="form-label">
                        {label}
                    </label>
                )}
                <textarea
                    ref={ref}
                    id={textareaId}
                    className={`input ${error ? 'input-error' : ''} ${className}`}
                    {...props}
                />
                {help && !error && <span className="form-help">{help}</span>}
                {error && <span className="form-error">{error}</span>}
            </div>
        );
    }
);

Textarea.displayName = 'Textarea';

export default Textarea;
