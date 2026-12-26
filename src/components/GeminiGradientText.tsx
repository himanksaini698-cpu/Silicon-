import React from 'react';

interface GeminiGradientTextProps {
  children: React.ReactNode;
  as?: 'h1' | 'h2' | 'span' | 'div';
  className?: string;
}

/**
 * Displays bold typography filled with a continuously flowing Gemini-inspired
 * multi-color gradient (blue -> cyan -> lime -> violet -> pink).
 */
export const GeminiGradientText: React.FC<GeminiGradientTextProps> = ({
  children,
  as: Tag = 'span',
  className = '',
}) => {
  return <Tag className={`gemini-gradient-text ${className}`}>{children}</Tag>;
};
