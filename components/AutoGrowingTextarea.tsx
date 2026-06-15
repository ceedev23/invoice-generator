import React, { useEffect, useRef } from 'react';

interface AutoGrowingTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  className?: string;
  placeholder?: string;
}

export function AutoGrowingTextarea({ value, onChange, className, ...props }: AutoGrowingTextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const adjustHeight = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  };

  useEffect(() => {
    // Small timeout to ensure font styles are fully applied and box model is complete
    const timeoutId = setTimeout(adjustHeight, 20);
    return () => clearTimeout(timeoutId);
  }, [value]);

  return (
    <textarea
      ref={textareaRef}
      value={value}
      onChange={(e) => {
        onChange(e);
        adjustHeight();
      }}
      className={`resize-none overflow-hidden focus:outline-none ${className}`}
      rows={1}
      {...props}
    />
  );
}
