import {
  VehicleType,
  AlternativeTransport,
  CalculateTransportEmissionsRequest,
  CalculateEnergyEmissionsRequest,
} from '../schemas/impact.schema.js';

export interface VehicleEmissionFactor {
  co2eGramsPerKm: number;
  pm25MilligramsPerKm: number;
  noxMilligramsPerKm: number;
  label: string;
}

export interface TransitEmissionFactor {
  co2eGramsPerPassengerKm: number;
  pm25MilligramsPerPassengerKm: number;
  label: string;
}

export interface TransportCalculationResult {
  distanceKm: number;
  baselineVehicle: VehicleType;
  alternativeTransport: AlternativeTransport;
  baselineCo2eGrams: number;
  alternativeCo2eGrams: number;
  avoidedCo2eKg: number;
  avoidedPm25Grams: number;
  avoidedNoxGrams: number;
  percentCo2eReduction: number;
  percentPm25Reduction: number;
  assumptions: string[];
  emissionFactorSources: {
    dataset: string;
    version: string;
    publishedYear: number;
    authority: string;
  };
  methodologyDistinction: string;
}

export interface EnergyCalculationResult {
  kwhSaved: number;
  deviceType: string;
  gridFactorKgCo2ePerKwh: number;
  avoidedCo2eKg: number;
  coalPoundsEquivalent: number;
  assumptions: string[];
  emissionFactorSources: {
    dataset: string;
    version: string;
    publishedYear: number;
    authority: string;
  };
}

export class EmissionsCalculatorService {
  // Documented Baseline Vehicle Emission Factors (DEFRA 2024 / EPA AP-42 / ARAI India)
  private readonly VEHICLE_FACTORS: Record<VehicleType, VehicleEmissionFactor> = {
    petrol_car: {
      co2eGramsPerKm: 170.5,
      pm25MilligramsPerKm: 3.5,
      noxMilligramsPerKm: 42.0,
      label: 'Average Petrol Sedan (1.2L–1.6L)',
    },
    diesel_car: {
      co2eGramsPerKm: 192.0,
      pm25MilligramsPerKm: 5.2,
      noxMilligramsPerKm: 82.0,
      label: 'Average Diesel Sedan (1.5L–2.0L)',
    },
    suv_petrol: {
      co2eGramsPerKm: 232.0,
      pm25MilligramsPerKm: 5.8,
      noxMilligramsPerKm: 55.0,
      label: 'Mid-size Petrol SUV',
    },
    suv_diesel: {
      co2eGramsPerKm: 248.0,
      pm25MilligramsPerKm: 7.1,
      noxMilligramsPerKm: 98.0,
      label: 'Mid-to-Full Diesel SUV',
    },
    hybrid_car: {
      co2eGramsPerKm: 104.0,
      pm25MilligramsPerKm: 2.1,
      noxMilligramsPerKm: 22.0,
      label: 'Strong Hybrid Electric Vehicle',
    },
    two_wheeler: {
      co2eGramsPerKm: 82.0,
      pm25MilligramsPerKm: 4.0,
      noxMilligramsPerKm: 28.0,
      label: 'Motorcycle / Scooter (100cc–150cc)',
    },
    auto_rickshaw: {
      co2eGramsPerKm: 95.0,
      pm25MilligramsPerKm: 2.8,
      noxMilligramsPerKm: 34.0,
      label: 'CNG / LPG 3-Wheeler Auto-Rickshaw',
    },
  };

  // Documented Alternative Transit Emission Factors (Per passenger-km)
  private readonly TRANSIT_FACTORS: Record<AlternativeTransport, TransitEmissionFactor> = {
    metro_rail: {
      co2eGramsPerPassengerKm: 28.2,
      pm25MilligramsPerPassengerKm: 0.05, // Zero street-level tailpipe; slight rail/brake dust
      label: 'Urban Electric Metro / Rapid Transit',
    },
    electric_bus: {
      co2eGramsPerPassengerKm: 38.5,
      pm25MilligramsPerPassengerKm: 0.1, // Zero tailpipe emissions
      label: 'Municipal Electric Bus Transit',
    },
    cng_bus: {
      co2eGramsPerPassengerKm: 64.0,
      pm25MilligramsPerPassengerKm: 0.8,
      label: 'CNG Public Transit Bus',
    },
    carpool: {
      co2eGramsPerPassengerKm: 0, // Computed dynamically based on occupancy
      pm25MilligramsPerPassengerKm: 0,
      label: 'Shared Carpool (Shared Occupancy)',
    },
    cycling: {
      co2eGramsPerPassengerKm: 0.0,
      pm25MilligramsPerPassengerKm: 0.0,
      label: 'Human-powered Bicycle',
    },
    walking: {
      co2eGramsPerPassengerKm: 0.0,
      pm25MilligramsPerPassengerKm: 0.0,
      label: 'Pedestrian Walking',
    },
    trip_avoided_wfh: {
      co2eGramsPerPassengerKm: 0.0,
      pm25MilligramsPerPassengerKm: 0.0,
      label: 'Trip Avoided (Remote Work / Telecommuting)',
    },
  };

  // Grid Electricity Carbon Intensity (CEA India Baseline v19 / EPA eGRID 2024)
  private readonly GRID_FACTOR_KG_CO2E_PER_KWH = 0.716;

  /**
   * Calculates estimated transportation emissions avoided using documented factors
   */
  public calculateTransportEmissions(req: CalculateTransportEmissionsRequest): TransportCalculationResult {
    const distance = req.distanceKm;
    const baseFactor = this.VEHICLE_FACTORS[req.baselineVehicle] || this.VEHICLE_FACTORS.petrol_car;
    const altType = req.alternativeTransport;

    // 1. Calculate Baseline Single-Occupancy Vehicle Emissions
    const baselineCo2eGrams = Math.round(distance * baseFactor.co2eGramsPerKm);
    const baselinePm25Mg = distance * baseFactor.pm25MilligramsPerKm;
    const baselineNoxMg = distance * baseFactor.noxMilligramsPerKm;

    // 2. Calculate Alternative Mode Emissions
    let altCo2eGrams = 0;
    let altPm25Mg = 0;
    let altNoxMg = 0;

    if (altType === 'carpool') {
      const occupants = Math.max(req.carpoolPassengers || 3, 2);
      // Carpool allocates total vehicle emissions per occupant
      altCo2eGrams = Math.round(baselineCo2eGrams / occupants);
      altPm25Mg = baselinePm25Mg / occupants;
      altNoxMg = baselineNoxMg / occupants;
    } else if (altType === 'cycling' || altType === 'walking' || altType === 'trip_avoided_wfh') {
      altCo2eGrams = 0;
      altPm25Mg = 0;
      altNoxMg = 0;
    } else {
      const altFactor = this.TRANSIT_FACTORS[altType] || this.TRANSIT_FACTORS.metro_rail;
      altCo2eGrams = Math.round(distance * altFactor.co2eGramsPerPassengerKm);
      altPm25Mg = distance * altFactor.pm25MilligramsPerPassengerKm;
      altNoxMg = distance * 4.5; // Average public transit NOx per passenger-km
    }

    // 3. Compute Savings
    const avoidedCo2eGrams = Math.max(0, baselineCo2eGrams - altCo2eGrams);
    const avoidedCo2eKg = Number((avoidedCo2eGrams / 1000).toFixed(2));
    const avoidedPm25Grams = Number((Math.max(0, baselinePm25Mg - altPm25Mg) / 1000).toFixed(3));
    const avoidedNoxGrams = Number((Math.max(0, baselineNoxMg - altNoxMg) / 1000).toFixed(2));

    const percentCo2eReduction = baselineCo2eGrams > 0 ? Math.round((avoidedCo2eGrams / baselineCo2eGrams) * 100) : 0;
    const percentPm25Reduction = baselinePm25Mg > 0 ? Math.round(((baselinePm25Mg - altPm25Mg) / baselinePm25Mg) * 100) : 0;

    const assumptions: string[] = [
      `Baseline vehicle: ${baseFactor.label} emitting ${baseFactor.co2eGramsPerKm} g CO2e/km and ${baseFactor.pm25MilligramsPerKm} mg tailpipe PM2.5/km.`,
      altType === 'carpool'
        ? `Carpool assumption: ${req.carpoolPassengers || 3} passengers per vehicle, reducing individual emission allocation by ${Math.round((1 - 1 / (req.carpoolPassengers || 3)) * 100)}%.`
        : `Alternative mode: ${this.TRANSIT_FACTORS[altType].label} emitting ${this.TRANSIT_FACTORS[altType].co2eGramsPerPassengerKm} g CO2e/passenger-km.`,
      `Trip distance: ${distance} km (one-way recorded displacement).`,
      `Zero direct street-level tailpipe particulate emissions modeled for electric metro and non-motorized active transit.`,
    ];

    return {
      distanceKm: distance,
      baselineVehicle: req.baselineVehicle,
      alternativeTransport: req.alternativeTransport,
      baselineCo2eGrams,
      alternativeCo2eGrams: altCo2eGrams,
      avoidedCo2eKg,
      avoidedPm25Grams,
      avoidedNoxGrams,
      percentCo2eReduction,
      percentPm25Reduction,
      assumptions,
      emissionFactorSources: {
        dataset: 'DEFRA Conversion Factors for Company Reporting & EPA Emission Factors for Transport',
        version: 'v2024.1',
        publishedYear: 2024,
        authority: 'UK Department for Environment, Food & Rural Affairs / US EPA AP-42',
      },
      methodologyDistinction:
        'IMPORTANT METRIC DISTINCTION: Avoided CO2e (kg) represents macro-level greenhouse gas climate mitigation. Avoided PM2.5 (g) represents direct neighborhood toxic particulate soot abatement. Personal respiratory exposure depends on local air quality and mask usage, and is not conflated with tailpipe emissions abated.',
    };
  }

  /**
   * Calculates household electricity consumption emissions avoided
   */
  public calculateEnergyEmissions(req: CalculateEnergyEmissionsRequest): EnergyCalculationResult {
    const kwh = req.kwhSaved;
    const avoidedKg = Number((kwh * this.GRID_FACTOR_KG_CO2E_PER_KWH).toFixed(2));
    // 1 kWh saved in typical thermal grid equates to ~0.85 lbs coal unburned
    const coalLbs = Number((kwh * 0.85).toFixed(2));

    const device = req.deviceType || 'general_appliances';
    const assumptions: string[] = [
      `Grid emission factor: ${this.GRID_FACTOR_KG_CO2E_PER_KWH} kg CO2e per kWh (combined margin thermal grid baseline).`,
      `Measured electricity reduction: ${kwh} kWh.`,
      `Target appliance / efficiency intervention: ${device.replace(/_/g, ' ')}.`,
      `Does not claim reductions in localized indoor particulate matter unless combined with indoor filtration practices.`,
    ];

    return {
      kwhSaved: kwh,
      deviceType: device,
      gridFactorKgCo2ePerKwh: this.GRID_FACTOR_KG_CO2E_PER_KWH,
      avoidedCo2eKg: avoidedKg,
      coalPoundsEquivalent: coalLbs,
      assumptions,
      emissionFactorSources: {
        dataset: 'Central Electricity Authority (CEA) CO2 Baseline Database & US EPA eGRID',
        version: 'v19.0',
        publishedYear: 2024,
        authority: 'Government of India CEA / US EPA Clean Energy Registry',
      },
    };
  }

  public getVehicleFactors(): Record<VehicleType, VehicleEmissionFactor> {
    return this.VEHICLE_FACTORS;
  }

  public getTransitFactors(): Record<AlternativeTransport, TransitEmissionFactor> {
    return this.TRANSIT_FACTORS;
  }
}

export const emissionsCalculatorService = new EmissionsCalculatorService();
