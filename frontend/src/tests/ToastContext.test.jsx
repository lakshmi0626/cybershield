import React from 'react';
import { describe, expect, it, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ToastProvider, useToast } from '../context/ToastContext';

function ToastHarness() {
  const { toast } = useToast();
  return <button onClick={() => toast('Suspicious login detected', 'warning', 10000)}>Show toast</button>;
}

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('Toast notification context', () => {
  it('renders a toast message requested by a consumer', () => {
    render(<ToastProvider><ToastHarness /></ToastProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Show toast' }));
    expect(screen.getByText('Suspicious login detected')).toBeTruthy();
  });

  it('allows a user to dismiss a visible toast', () => {
    render(<ToastProvider><ToastHarness /></ToastProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Show toast' }));
    fireEvent.click(screen.getByRole('button', { name: 'Close notification' }));
    expect(screen.queryByText('Suspicious login detected')).toBeNull();
  });

  it('provides a safe fallback when a consumer requests an unknown toast type', () => {
    function UnknownTypeHarness() {
      const { toast } = useToast();
      return <button onClick={() => toast('Background job finished', 'custom', 10000)}>Show custom</button>;
    }
    render(<ToastProvider><UnknownTypeHarness /></ToastProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Show custom' }));
    expect(screen.getByText('Background job finished')).toBeTruthy();
  });
});
