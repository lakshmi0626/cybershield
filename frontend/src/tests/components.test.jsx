import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { KpiCard, StatusBadge, RiskBar, EmptyState } from '../components/common/ui';
import LandingPage from '../pages/LandingPage';

describe('CyberShield UI Components', () => {
  it('renders KPI card with label and value', () => {
    render(<KpiCard label="Open Alerts" value={12} hint="3 critical" />);
    expect(screen.getByText('Open Alerts')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('3 critical')).toBeInTheDocument();
  });

  it('renders StatusBadge and RiskBar accurately', () => {
    render(
      <div>
        <StatusBadge value="Investigating" />
        <RiskBar score={82} />
      </div>
    );
    expect(screen.getByText('Investigating')).toBeInTheDocument();
    expect(screen.getByText('82')).toBeInTheDocument();
  });

  it('renders EmptyState message', () => {
    render(<EmptyState title="No alerts matched" />);
    expect(screen.getByText('No alerts matched')).toBeInTheDocument();
  });

  it('renders LandingPage headline and navigation CTAs', () => {
    render(
      <BrowserRouter>
        <LandingPage />
      </BrowserRouter>
    );
    expect(screen.getByText(/Detect suspicious logins/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Launch Security Console/i })).toBeInTheDocument();
  });
});
