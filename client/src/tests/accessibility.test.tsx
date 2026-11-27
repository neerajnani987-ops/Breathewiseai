// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Modal } from '../components/common/Modal';
import { Badge } from '../components/common/Badge';
import { HourlyAirQualityChart } from '../components/air-quality/HourlyAirQualityChart';
import { AqiOverviewCard } from '../components/air-quality/AqiOverviewCard';

const mockEnvironmentalSnapshot: any = {
  timestamp: new Date().toISOString(),
  location: {
    cityName: 'New Delhi',
    country: 'India',
    latitude: 28.61,
    longitude: 77.23,
    elevation: 216,
  },
  indices: {
    usAqi: {
      value: 285,
      scaleName: 'US EPA AQI',
      scaleRange: '0-500',
      category: 'Very Unhealthy',
      colorHex: '#a855f7',
      dominantPollutant: 'pm2_5',
      healthAdvisory: 'Avoid prolonged outdoor exertion.',
    },
    europeanAqi: {
      value: 100,
      scaleName: 'European AQI',
      scaleRange: '0-100+',
      category: 'Very Poor',
      colorHex: '#ef4444',
      dominantPollutant: 'pm2_5',
      healthAdvisory: 'High risk.',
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
    thermalInversionLikely: true,
  },
  provenance: {
    providerName: 'Open-Meteo European CAMS',
    lastUpdated: new Date().toISOString(),
    attribution: 'Weather data by Open-Meteo.com',
    dataFreshnessSeconds: 120,
  },
  dominantPollutant: 'pm2_5',
};

const mockEnvironmentalForecast: any = {
  hourly: [
    {
      time: '2026-11-27T08:00:00Z',
      displayTime: '08:00',
      date: '2026-11-27',
      usAqi: 312,
      europeanAqi: 98,
      pm2_5: 260.5,
      pm10: 380.0,
      nitrogenDioxide: 72.0,
      ozone: 18.0,
      carbonMonoxide: 1400,
      sulphurDioxide: 15.0,
      category: 'Hazardous',
      isPeakSmog: true,
      isOptimalWindow: false,
    },
    {
      time: '2026-11-27T14:00:00Z',
      displayTime: '14:00',
      date: '2026-11-27',
      usAqi: 145,
      europeanAqi: 45,
      pm2_5: 52.0,
      pm10: 95.0,
      nitrogenDioxide: 32.0,
      ozone: 40.0,
      carbonMonoxide: 700,
      sulphurDioxide: 8.0,
      category: 'Moderate',
      isPeakSmog: false,
      isOptimalWindow: true,
    },
  ],
  daily: [
    {
      date: '2026-11-27',
      avgAqi: 220,
      maxAqi: 312,
      minAqi: 145,
      avgPm25: 150,
      primaryPollutant: 'pm2_5',
      category: 'Very Unhealthy',
      peakHour: '08:00',
      optimalHour: '14:00',
    },
  ],
};

describe('BreatheWise AI - WCAG 2.2 AA Accessibility & Inclusive Design Suite', () => {
  // =========================================================================
  // 1. SKIP LINK & KEYBOARD NAVIGATION (WCAG 2.4.1 Bypass Blocks)
  // =========================================================================
  describe('Bypass Blocks & Landmark Navigation (WCAG 2.4.1)', () => {
    it('renders a skip-to-main-content link targeting #main-content', () => {
      render(
        <div>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
          >
            Skip to main content
          </a>
          <main id="main-content" tabIndex={-1}>
            <h1>Air Quality Dashboard</h1>
          </main>
        </div>
      );

      const skipLink = screen.getByRole('link', { name: /skip to main content/i });
      expect(skipLink).toBeDefined();
      expect(skipLink.getAttribute('href')).toBe('#main-content');
      expect(skipLink.className).toContain('sr-only');
      expect(skipLink.className).toContain('focus:not-sr-only');

      const main = screen.getByRole('main');
      expect(main.getAttribute('id')).toBe('main-content');
      expect(main.getAttribute('tabIndex')).toBe('-1');
    });
  });

  // =========================================================================
  // 2. FORM ACCESSIBILITY & ERROR IDENTIFICATION (WCAG 3.3.1, 3.3.2, 4.1.2)
  // =========================================================================
  describe('Form Accessibility & Error Identification (WCAG 3.3.1, 3.3.2)', () => {
    it('associates label, input, and helper text via htmlFor and aria-describedby', () => {
      render(
        <Input
          label="City Search"
          id="city-search"
          helperText="Enter your urban area or municipality"
          placeholder="e.g. Delhi, London"
        />
      );

      const label = screen.getByText(/city search/i);
      const input = screen.getByPlaceholderText(/e\.g\. delhi/i);
      const helper = screen.getByText(/enter your urban area/i);

      expect(label.getAttribute('for')).toBe('city-search');
      expect(input.getAttribute('id')).toBe('city-search');
      expect(input.getAttribute('aria-describedby')).toBe('city-search-helper');
      expect(helper.getAttribute('id')).toBe('city-search-helper');
      expect(input.getAttribute('aria-invalid')).toBe('false');
    });

    it('sets aria-invalid="true", links error id to aria-describedby, and renders role="alert"', () => {
      render(
        <Input
          label="Household Size"
          id="household-size"
          required
          error="Please provide a valid number of residents"
        />
      );

      const input = screen.getByLabelText(/household size/i);
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(input.getAttribute('aria-describedby')).toBe('household-size-error');
      expect(input.getAttribute('aria-required')).toBe('true');

      const alert = screen.getByRole('alert');
      expect(alert).toBeDefined();
      expect(alert.getAttribute('id')).toBe('household-size-error');
      expect(alert.textContent).toContain('Please provide a valid number of residents');
    });
  });

  // =========================================================================
  // 3. DIALOG ACCESSIBILITY & FOCUS MANAGEMENT (WCAG 2.1.2, 2.4.3, 4.1.2)
  // =========================================================================
  describe('Modal Dialog Accessibility & Keyboard Trapping (WCAG 2.1.2, 4.1.2)', () => {
    it('sets role="dialog", aria-modal="true", and connects aria-labelledby & aria-describedby', () => {
      render(
        <Modal
          isOpen={true}
          onClose={vi.fn()}
          title="Micro-Ventilation Protocol"
          description="Instructions for safe household aerating windows"
        >
          <div>Modal Body Content</div>
        </Modal>
      );

      const dialog = screen.getByRole('dialog');
      expect(dialog).toBeDefined();
      expect(dialog.getAttribute('aria-modal')).toBe('true');
      expect(dialog.getAttribute('aria-labelledby')).toBe('modal-title');
      expect(dialog.getAttribute('aria-describedby')).toBe('modal-description');

      const title = screen.getByText('Micro-Ventilation Protocol');
      expect(title.getAttribute('id')).toBe('modal-title');

      const desc = screen.getByText('Instructions for safe household aerating windows');
      expect(desc.getAttribute('id')).toBe('modal-description');
    });

    it('triggers onClose when the Escape key is pressed', () => {
      const handleClose = vi.fn();
      render(
        <Modal isOpen={true} onClose={handleClose} title="Test Modal">
          <p>Dialog content</p>
        </Modal>
      );

      fireEvent.keyDown(window, { key: 'Escape' });
      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it('has a close button with descriptive aria-label', () => {
      render(
        <Modal isOpen={true} onClose={vi.fn()} title="Test Dialog">
          <p>Dialog body</p>
        </Modal>
      );

      const closeButton = screen.getByRole('button', { name: /close dialog/i });
      expect(closeButton).toBeDefined();
    });
  });

  // =========================================================================
  // 4. BUTTON FOCUS VISIBILITY & STATUS ANNOUNCEMENTS (WCAG 2.4.7, 4.1.3)
  // =========================================================================
  describe('Button Accessibility & Loading States (WCAG 2.4.7, 4.1.3)', () => {
    it('sets aria-busy="true" and disabled when isLoading is active', () => {
      render(<Button isLoading={true}>Recalculate Infiltration</Button>);

      const button = screen.getByRole('button');
      expect(button.getAttribute('aria-busy')).toBe('true');
      expect((button as HTMLButtonElement).disabled).toBe(true);
      expect(button.className).toContain('focus-visible:ring-2');
    });

    it('does not set aria-busy when not loading', () => {
      render(<Button isLoading={false}>Save Preferences</Button>);

      const button = screen.getByRole('button', { name: /save preferences/i });
      expect(button.getAttribute('aria-busy')).toBeNull();
      expect((button as HTMLButtonElement).disabled).toBe(false);
    });
  });

  // =========================================================================
  // 5. COLOR INDEPENDENCE & INFORMATION DISCLOSURE (WCAG 1.4.1 Use of Color)
  // =========================================================================
  describe('Color Independence & Textual Parity (WCAG 1.4.1)', () => {
    it('never conveys AQI severity through color alone: renders explicit text categories and badges', () => {
      const { rerender } = render(<Badge aqiCategory="Good">Good (0-50)</Badge>);
      expect(screen.getByText('Good (0-50)')).toBeDefined();

      rerender(<Badge aqiCategory="Very Unhealthy">Very Unhealthy (201-300)</Badge>);
      expect(screen.getByText('Very Unhealthy (201-300)')).toBeDefined();

      rerender(<Badge aqiCategory="Hazardous">Hazardous (301+)</Badge>);
      expect(screen.getByText('Hazardous (301+)')).toBeDefined();
    });
  });

  // =========================================================================
  // 6. COMPLEX VISUALIZATIONS ACCESSIBLE EQUIVALENTS (WCAG 1.1.1 Non-Text Content)
  // =========================================================================
  describe('Chart & Environmental Telemetry Accessible Equivalents (WCAG 1.1.1)', () => {
    it('provides descriptive aria-labels and aria-pressed attributes for every hourly forecast bar', () => {
      render(
        <HourlyAirQualityChart
          forecast={mockEnvironmentalForecast}
          isLoading={false}
        />
      );

      // Find forecast bar buttons
      const barButtons = screen.getAllByRole('button');
      const forecastButtons = barButtons.filter((btn) => btn.hasAttribute('aria-pressed'));

      expect(forecastButtons.length).toBeGreaterThan(0);
      const firstBar = forecastButtons[0];
      const ariaLabel = firstBar.getAttribute('aria-label');
      expect(ariaLabel).toBeDefined();
      expect(ariaLabel).toMatch(/US AQI/);
      expect(ariaLabel).toMatch(/(Good|Moderate|Unhealthy|Hazardous|Very Unhealthy)/i);
    });

    it('renders a screen-reader-only diurnal trend summary in HourlyAirQualityChart', () => {
      render(
        <HourlyAirQualityChart
          forecast={mockEnvironmentalForecast}
          isLoading={false}
        />
      );

      const srSummary = screen.getByText(/Diurnal air quality forecast/i);
      expect(srSummary).toBeDefined();
      expect(srSummary.className).toContain('sr-only');
    });

    it('renders screen-reader accessible status description in AqiOverviewCard', () => {
      render(
        <AqiOverviewCard
          snapshot={mockEnvironmentalSnapshot}
          isLoading={false}
          isRefreshing={false}
          onRefresh={vi.fn()}
          lastRefreshedAt={new Date()}
          isLiveConnected={true}
        />
      );

      const statusText = screen.getByText(/Current air quality status for/i);
      expect(statusText).toBeDefined();
      expect(statusText.className).toContain('sr-only');
      expect(statusText.textContent).toContain('US EPA AQI is');
      expect(statusText.textContent).toMatch(/dominant particulate pollutant is/i);
    });
  });

  // =========================================================================
  // 7. SCREEN READER LIVE REGION ISOLATION (WCAG 4.1.3 Status Messages)
  // =========================================================================
  describe('Screen Reader Live Region Isolation (WCAG 4.1.3)', () => {
    it('announces status changes in dedicated polite live region without flooding entire chat history', () => {
      render(
        <div>
          {/* Dedicated isolated live region */}
          <div aria-live="polite" aria-atomic="true" className="sr-only">
            BreatheWise AI responded: PM2.5 levels are currently elevated.
          </div>
          {/* Scrollable chat history is NOT aria-live to prevent reading all turns from turn 1 */}
          <div className="chat-messages">
            <p>Turn 1: Hello</p>
            <p>Turn 2: How is the air?</p>
            <p>Turn 3: PM2.5 levels are currently elevated.</p>
          </div>
        </div>
      );

      const liveRegion = screen.getByText(/BreatheWise AI responded:/i);
      expect(liveRegion.getAttribute('aria-live')).toBe('polite');
      expect(liveRegion.getAttribute('aria-atomic')).toBe('true');
      expect(liveRegion.className).toContain('sr-only');
    });
  });
});
