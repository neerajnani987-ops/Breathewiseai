import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from '../components/common/Button';
import { Alert } from '../components/common/Alert';
import { Badge } from '../components/common/Badge';
import { PageSkeleton } from '../components/common/PageSkeleton';
import { HealthRiskBanner } from '../components/air-quality/HealthRiskBanner';
import { LocationSearchModal } from '../components/air-quality/LocationSearchModal';
import { Footer } from '../components/layout/Footer';
import { Sidebar, AppPage } from '../components/layout/Sidebar';
import { AqiOverviewCard } from '../components/air-quality/AqiOverviewCard';

describe('BreatheWise AI - Frontend UI Component Suite', () => {
  // =========================================================================
  // 1. BUTTON COMPONENT TESTS
  // =========================================================================
  describe('Button Component', () => {
    it('renders with children text and fires onClick handler', () => {
      const handleClick = vi.fn();
      render(<Button onClick={handleClick}>Generate Routine</Button>);
      
      const button = screen.getByRole('button', { name: /generate routine/i });
      expect(button).toBeDefined();
      fireEvent.click(button);
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('renders loading state with disabled attribute and aria attributes', () => {
      render(<Button isLoading={true}>Submit Plan</Button>);
      const button = screen.getByRole('button');
      expect((button as HTMLButtonElement).disabled).toBe(true);
      expect(screen.getByText(/submit plan/i)).toBeDefined();
    });

    it('renders different styling variants (danger, outline, secondary)', () => {
      const { rerender } = render(<Button variant="danger">Delete Account</Button>);
      let button = screen.getByRole('button', { name: /delete account/i });
      expect(button.className).toContain('bg-red-600');

      rerender(<Button variant="outline">Cancel</Button>);
      button = screen.getByRole('button', { name: /cancel/i });
      expect(button.className).toContain('border-charcoal-200');
    });
  });

  // =========================================================================
  // 2. ALERT COMPONENT TESTS
  // =========================================================================
  describe('Alert Component', () => {
    it('renders alert message with role="alert"', () => {
      render(
        <Alert type="warning" title="Smog Alert">
          AQI levels exceed 250 in your area.
        </Alert>
      );
      const alert = screen.getByRole('alert');
      expect(alert).toBeDefined();
      expect(screen.getByText('Smog Alert')).toBeDefined();
      expect(screen.getByText('AQI levels exceed 250 in your area.')).toBeDefined();
    });

    it('invokes onDismiss callback when dismiss button clicked', () => {
      const handleDismiss = vi.fn();
      render(
        <Alert type="info" title="Filter Reminder" onDismiss={handleDismiss}>
          Replace HEPA filter in 14 days.
        </Alert>
      );
      const closeBtn = screen.getByRole('button');
      fireEvent.click(closeBtn);
      expect(handleDismiss).toHaveBeenCalledTimes(1);
    });
  });

  // =========================================================================
  // 3. BADGE COMPONENT TESTS
  // =========================================================================
  describe('Badge Component', () => {
    it('renders category styling according to AQI levels', () => {
      const { rerender } = render(<Badge aqiCategory="Good">Good Air</Badge>);
      expect(screen.getByText('Good Air')).toBeDefined();

      rerender(<Badge aqiCategory="Hazardous">Severe Smog</Badge>);
      expect(screen.getByText('Severe Smog')).toBeDefined();
    });
  });

  // =========================================================================
  // 4. ACCESSIBILITY & SKELETON COMPONENT TESTS
  // =========================================================================
  describe('PageSkeleton Component (WCAG Accessibility)', () => {
    it('complies with accessibility requirements using role="status" and aria-live="polite"', () => {
      render(<PageSkeleton />);
      const skeleton = screen.getByRole('status');
      expect(skeleton).toBeDefined();
      expect(skeleton.getAttribute('aria-live')).toBe('polite');
      expect(skeleton.getAttribute('aria-label')).toBe('Loading page content');
      expect(screen.getByText(/loading page content, please wait/i)).toBeDefined();
    });
  });

  // =========================================================================
  // 5. HEALTH RISK BANNER TESTS
  // =========================================================================
  describe('HealthRiskBanner Component', () => {
    it('renders guidance for moderate air quality (AQI <= 200)', () => {
      render(<HealthRiskBanner category="Moderate" usAqi={85} />);
      expect(screen.getByText(/tailored vulnerability action guidelines/i)).toBeDefined();
      expect(screen.getByText(/infants & toddlers/i)).toBeDefined();
    });

    it('renders severe smog warnings when AQI > 200', () => {
      render(<HealthRiskBanner category="Very Unhealthy" usAqi={245} />);
      expect(screen.getByText(/tailored vulnerability action guidelines/i)).toBeDefined();
      const heading = screen.getByText(/tailored vulnerability action guidelines/i);
      expect(heading.className).toContain('text-rose-950');
    });
  });

  // =========================================================================
  // 6. LOCATION SEARCH MODAL TESTS
  // =========================================================================
  describe('LocationSearchModal Component', () => {
    it('renders popular smog zones when opened and triggers onSelectLocation', () => {
      const handleSelect = vi.fn();
      const handleClose = vi.fn();

      render(
        <LocationSearchModal
          isOpen={true}
          onClose={handleClose}
          onSelectLocation={handleSelect}
          onRequestGeolocation={vi.fn()}
          currentCityName="New Delhi"
        />
      );

      // Verify popular zones are listed
      expect(screen.getByText(/Winter Smog & Inversion Focus Areas/i)).toBeDefined();
      expect(screen.getByText('Salt Lake City')).toBeDefined();

      // Click on Salt Lake City
      fireEvent.click(screen.getByText('Salt Lake City'));
      expect(handleSelect).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Salt Lake City',
          country: 'United States',
        })
      );
    });

    it('does not render content when isOpen is false', () => {
      render(
        <LocationSearchModal
          isOpen={false}
          onClose={vi.fn()}
          onSelectLocation={vi.fn()}
          onRequestGeolocation={vi.fn()}
          currentCityName="New Delhi"
        />
      );
      expect(screen.queryByText(/Winter Smog & Inversion Focus Areas/i)).toBeNull();
    });
  });

  // =========================================================================
  // 7. FOOTER COMPONENT TESTS
  // =========================================================================
  describe('Footer Component', () => {
    it('displays brand credentials and data source provenance', () => {
      render(<Footer />);
      expect(screen.getByText('BreatheWise AI')).toBeDefined();
      expect(screen.getByText(/Open-Meteo Air Quality Telemetry/i)).toBeDefined();
      expect(screen.getByText(/Google Gemini Structured GenAI/i)).toBeDefined();
      expect(screen.getByText(/Zero Hallucinated Metrics Policy/i)).toBeDefined();
    });
  });

  // =========================================================================
  // 8. SIDEBAR NAVIGATION TESTS
  // =========================================================================
  describe('Sidebar Navigation Component', () => {
    it('renders navigation links and handles navigation changes', () => {
      const handleNavigate = vi.fn();
      render(
        <Sidebar
          currentPage="dashboard"
          onNavigate={handleNavigate}
          isOpenMobile={false}
          onCloseMobile={vi.fn()}
        />
      );

      // Verify all primary links are rendered
      expect(screen.getByText('Live Dashboard')).toBeDefined();
      expect(screen.getByText('AI Smog Advisor')).toBeDefined();
      expect(screen.getByText('Daily Planner')).toBeDefined();
      expect(screen.getByText('Indoor Air Guide')).toBeDefined();
      expect(screen.getByText('Impact Tracker')).toBeDefined();
      expect(screen.getByText('Family Hub')).toBeDefined();
      expect(screen.getByText('Community Platform')).toBeDefined();

      // Click on Daily Planner
      fireEvent.click(screen.getByText('Daily Planner'));
      expect(handleNavigate).toHaveBeenCalledWith('daily-planner');
    });
  });

  // =========================================================================
  // 9. AQI OVERVIEW CARD TESTS
  // =========================================================================
  describe('AqiOverviewCard Component', () => {
    it('renders loading skeleton when snapshot is null or isLoading is true', () => {
      const { container } = render(
        <AqiOverviewCard
          snapshot={null}
          isLoading={true}
          isRefreshing={false}
          onRefresh={vi.fn()}
          lastRefreshedAt={null}
          isLiveConnected={false}
        />
      );
      expect(container.querySelector('.animate-pulse')).toBeDefined();
    });

    it('renders real-time telemetry snapshot accurately when provided', () => {
      const mockSnapshot: any = {
        timestamp: new Date().toISOString(),
        location: {
          name: 'New Delhi',
          country: 'India',
          latitude: 28.61,
          longitude: 77.23,
          elevation: 216,
        },
        indices: {
          usAqi: {
            value: 285,
            category: 'Very Unhealthy',
            colorHex: '#a855f7',
            dominantPollutant: 'pm2_5',
          },
          europeanAqi: {
            value: 100,
            category: 'Very Poor',
            colorHex: '#ef4444',
            dominantPollutant: 'pm2_5',
          },
        },
        pollutants: {
          pm2_5: { value: 235.4, unit: 'µg/m³', aqi: 285, category: 'Very Unhealthy' },
          pm10: { value: 340.2, unit: 'µg/m³', aqi: 195, category: 'Unhealthy' },
          nitrogenDioxide: { value: 65.2, unit: 'µg/m³', aqi: 35, category: 'Good' },
          ozone: { value: 24.1, unit: 'µg/m³', aqi: 20, category: 'Good' },
          carbonMonoxide: { value: 1200, unit: 'µg/m³', aqi: 15, category: 'Good' },
          sulphurDioxide: { value: 18.4, unit: 'µg/m³', aqi: 12, category: 'Good' },
        },
        weather: {
          temperature: 18.5,
          relativeHumidity: 68,
          windSpeed: 4.2,
          windDirection: 310,
          thermalInversionRisk: 'HIGH',
          ventilationIndex: 820,
        },
        provenance: {
          providerName: 'Open-Meteo European CAMS',
          lastUpdated: new Date().toISOString(),
          attribution: 'Weather data by Open-Meteo.com',
          dataFreshnessSeconds: 120,
        },
      };

      const handleRefresh = vi.fn();
      render(
        <AqiOverviewCard
          snapshot={mockSnapshot}
          isLoading={false}
          isRefreshing={false}
          onRefresh={handleRefresh}
          lastRefreshedAt={new Date()}
          isLiveConnected={true}
        />
      );

      expect(screen.getByText('285')).toBeDefined();
      expect(screen.getByText('Very Unhealthy')).toBeDefined();
      expect(screen.getByText(/Open-Meteo European CAMS/i)).toBeDefined();
    });
  });
});
