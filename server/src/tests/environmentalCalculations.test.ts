import { describe, it, expect } from 'vitest';
import { emissionsCalculatorService } from '../services/emissionsCalculator.service.js';
import { indoorAirService } from '../services/indoorAir.service.js';

describe('BreatheWise AI - Deterministic Environmental Calculations & Science Engine', () => {
  // =========================================================================
  // 1. DEFRA 2024 / ARAI EMISSION FACTOR ACCURACY
  // =========================================================================
  describe('1. Vehicle Emission Factors & Transit Displacements', () => {
    it('accurately computes baseline and avoided footprint for petrol sedan to metro modal shift', () => {
      const result = emissionsCalculatorService.calculateTransportEmissions({
        distanceKm: 20,
        baselineVehicle: 'petrol_car',
        alternativeTransport: 'metro_rail',
      });

      // 20 km * 170.5 g/km = 3410 g CO2e
      expect(result.baselineCo2eGrams).toBe(3410);
      // 20 km * 28.2 g/passenger-km = 564 g CO2e
      expect(result.alternativeCo2eGrams).toBe(564);
      // Net avoided: (3410 - 564) / 1000 = 2.85 kg CO2e
      expect(result.avoidedCo2eKg).toBe(2.85);
      // Percent reduction: ~83%
      expect(result.percentCo2eReduction).toBe(83);

      // Tailpipe PM2.5: 20 * 3.5 mg = 70 mg baseline; 20 * 0.05 mg = 1 mg metro -> 69 mg avoided = 0.069 g
      expect(result.avoidedPm25Grams).toBe(0.069);
      expect(result.percentPm25Reduction).toBe(99);

      // Provenance attribution citations
      expect(result.emissionFactorSources.authority).toContain('UK Department for Environment');
      expect(result.emissionFactorSources.dataset).toContain('DEFRA');
      expect(result.emissionFactorSources.publishedYear).toBe(2024);
    });

    it('accurately computes zero-emission modal shift for active transit (cycling and walking)', () => {
      const cycleResult = emissionsCalculatorService.calculateTransportEmissions({
        distanceKm: 8,
        baselineVehicle: 'two_wheeler',
        alternativeTransport: 'cycling',
      });

      // 8 km * 82 g/km = 656 g baseline
      expect(cycleResult.baselineCo2eGrams).toBe(656);
      expect(cycleResult.alternativeCo2eGrams).toBe(0);
      expect(cycleResult.avoidedCo2eKg).toBe(0.66);
      expect(cycleResult.percentCo2eReduction).toBe(100);
      expect(cycleResult.percentPm25Reduction).toBe(100);
    });

    it('accurately divides vehicle footprint according to carpool passenger occupancy', () => {
      const carpoolResult = emissionsCalculatorService.calculateTransportEmissions({
        distanceKm: 30,
        baselineVehicle: 'suv_petrol',
        alternativeTransport: 'carpool',
        carpoolPassengers: 4,
      });

      // 30 km * 232 g/km = 6960 g baseline
      expect(carpoolResult.baselineCo2eGrams).toBe(6960);
      // 4 passengers -> 6960 / 4 = 1740 g per passenger
      expect(carpoolResult.alternativeCo2eGrams).toBe(1740);
      // Avoided: (6960 - 1740) / 1000 = 5.22 kg
      expect(carpoolResult.avoidedCo2eKg).toBe(5.22);
      expect(carpoolResult.percentCo2eReduction).toBe(75);
    });

    it('maintains strict distinction between global CO2e warming and local PM2.5 exposure', () => {
      const result = emissionsCalculatorService.calculateTransportEmissions({
        distanceKm: 15,
        baselineVehicle: 'diesel_car',
        alternativeTransport: 'electric_bus',
      });

      expect(result.methodologyDistinction).toContain('IMPORTANT METRIC DISTINCTION');
      expect(result.methodologyDistinction).toContain('CO2e');
      expect(result.methodologyDistinction).toContain('PM2.5');
    });
  });

  // =========================================================================
  // 2. GRID ELECTRICITY & HOUSEHOLD ENERGY CALCULATIONS
  // =========================================================================
  describe('2. Grid Electricity Carbon Factors (CEA / EPA eGRID)', () => {
    it('accurately computes avoided CO2e using 0.716 kg/kWh emission intensity factor', () => {
      const result = emissionsCalculatorService.calculateEnergyEmissions({
        kwhSaved: 10,
        deviceType: 'air_purifier_eco_mode',
      });

      // 10 kWh * 0.716 kg CO2e/kWh = 7.16 kg
      expect(result.avoidedCo2eKg).toBe(7.16);
      expect(result.gridFactorKgCo2ePerKwh).toBe(0.716);
      // 10 kWh * 0.85 = 8.5 lbs of coal avoided
      expect(result.coalPoundsEquivalent).toBe(8.5);
      expect(result.emissionFactorSources.dataset).toContain('Central Electricity Authority');
    });
  });

  // =========================================================================
  // 3. AIR PURIFIER CADR & AIR CHANGES PER HOUR (ACH) PHYSICS
  // =========================================================================
  describe('3. Clean Air Delivery Rate (CADR) & Room Sizing Physics', () => {
    it('calculates required CADR in m³/h and CFM based on EPA 4.8 ACH standard', () => {
      const cadrResult = indoorAirService.calculateCadrRequirements({
        roomType: 'bedroom',
        areaSqM: 20,
        ceilingHeightMeters: 2.8,
        hasAirPurifier: true,
        currentPurifierCadr: 350,
        filterCondition: 'new',
        roomNotes: 'Master bedroom with sealed double-glazed windows',
      });

      // Volume = 20 * 2.8 = 56 m³
      expect(cadrResult.roomVolumeM3).toBe(56);
      // Recommended ACH = 4.8
      expect(cadrResult.recommendedAch).toBe(4.8);
      // Required CADR = 56 * 4.8 = 269 m³/h
      expect(cadrResult.requiredCadrM3h).toBe(269);
      // Required CFM = 269 / 1.699 = 158 CFM
      expect(cadrResult.requiredCadrCfm).toBe(158);

      // Existing purifier evaluation (new condition multiplier = 1.0)
      expect(cadrResult.existingPurifierEvaluation?.effectiveCadrM3h).toBe(350);
      expect(cadrResult.existingPurifierEvaluation?.isAdequate).toBe(true);
      expect(cadrResult.existingPurifierEvaluation?.achDelivered).toBe(6.3); // 350 / 56
    });

    it('accounts for HEPA filter loading degradation when filter is expired or needs replacement', () => {
      const degradedResult = indoorAirService.calculateCadrRequirements({
        roomType: 'living_room',
        areaSqM: 35,
        ceilingHeightMeters: 3.0,
        hasAirPurifier: true,
        currentPurifierCadr: 400,
        filterCondition: 'replace_soon', // multiplier 0.55
      });

      // Volume = 35 * 3 = 105 m³
      // Required CADR = 105 * 4.8 = 504 m³/h
      expect(degradedResult.requiredCadrM3h).toBe(504);

      // Declared = 400, effective with 0.55 multiplier = 220 m³/h
      expect(degradedResult.existingPurifierEvaluation?.effectiveCadrM3h).toBe(220);
      expect(degradedResult.existingPurifierEvaluation?.isAdequate).toBe(false);
      expect(degradedResult.existingPurifierEvaluation?.deficitOrSurplusM3h).toBeLessThan(0);
    });

    it('includes scientific plant myth disclaimer to prevent pseudoscientific reliance', () => {
      const result = indoorAirService.calculateCadrRequirements({
        roomType: 'home_office',
        areaSqM: 15,
        ceilingHeightMeters: 2.5,
        hasAirPurifier: false,
        filterCondition: 'new',
      });

      expect(result.plantMythDisclaimer).toContain('houseplants cannot replace mechanical air purifiers');
      expect(result.plantMythDisclaimer).toContain('NASA chamber study');
    });
  });

  // =========================================================================
  // 4. BOUNDARY CONDITIONS & RESILIENCE
  // =========================================================================
  describe('4. Mathematical Boundaries & Resilience Testing', () => {
    it('gracefully handles 0 km distance without division by zero or NaN', () => {
      const zeroResult = emissionsCalculatorService.calculateTransportEmissions({
        distanceKm: 0,
        baselineVehicle: 'petrol_car',
        alternativeTransport: 'metro_rail',
      });

      expect(zeroResult.baselineCo2eGrams).toBe(0);
      expect(zeroResult.alternativeCo2eGrams).toBe(0);
      expect(zeroResult.avoidedCo2eKg).toBe(0);
      expect(zeroResult.percentCo2eReduction).toBe(0);
      expect(zeroResult.percentPm25Reduction).toBe(0);
      expect(Number.isNaN(zeroResult.avoidedCo2eKg)).toBe(false);
    });

    it('safely handles 0 kWh energy savings without NaN', () => {
      const zeroEnergy = emissionsCalculatorService.calculateEnergyEmissions({
        kwhSaved: 0,
      });

      expect(zeroEnergy.avoidedCo2eKg).toBe(0);
      expect(zeroEnergy.coalPoundsEquivalent).toBe(0);
      expect(Number.isNaN(zeroEnergy.avoidedCo2eKg)).toBe(false);
    });

    it('handles compact room areas accurately without crashing', () => {
      const compactRoom = indoorAirService.calculateCadrRequirements({
        roomType: 'nursery',
        areaSqM: 6,
        ceilingHeightMeters: 2.2,
        hasAirPurifier: false,
        filterCondition: 'new',
      });

      expect(compactRoom.roomVolumeM3).toBe(13.2);
      expect(compactRoom.requiredCadrM3h).toBe(63); // 13.2 * 4.8 = 63.36 -> 63
      expect(compactRoom.requiredCadrCfm).toBe(37); // 63 / 1.699 = 37.08 -> 37
      expect(Number.isFinite(compactRoom.requiredCadrCfm)).toBe(true);
    });
  });
});
