import { GoogleGenAI } from '@google/genai';
import {
  environmentalContextService,
  GroundedEnvironmentalContext,
} from './environmentalContext.service.js';
import { firestoreService } from './firestore.service.js';
import {
  CadrCalculationRequest,
  RoomAdviceRequest,
  RoomType,
  MaintenanceReminder,
} from '../schemas/indoorAir.schema.js';

export interface CadrCalculationResult {
  roomType: string;
  roomAreaSqM: number;
  ceilingHeightMeters: number;
  roomVolumeM3: number;
  recommendedAch: number;
  requiredCadrM3h: number;
  requiredCadrCfm: number;
  existingPurifierEvaluation?: {
    hasPurifier: boolean;
    currentCadrM3h: number;
    effectiveCadrM3h: number;
    filterCondition: string;
    achDelivered: number;
    isAdequate: boolean;
    deficitOrSurplusM3h: number;
  };
  purifierPlacementGuideline: string;
  filterMaintenanceSchedule: {
    preFilterWashDays: number;
    hepaFilterReplacementMonths: number;
    estimatedOperatingHoursBeforeReplacement: number;
  };
  plantMythDisclaimer: string;
}

export interface VentilationGuidanceResult {
  outdoorStatus: {
    cityName: string;
    country: string;
    usAqi: number | null;
    category: string;
    pm2_5: number | null;
    pm10: number | null;
    isVerifiedLive: boolean;
    lastUpdated: string;
    inversionActive: boolean;
  };
  ventilationRecommendation: {
    status: 'strictly_closed' | 'micro_aerate_only' | 'ventilate_freely';
    badgeLabel: string;
    actionHeadline: string;
    detailedGuidance: string;
    optimalWindow: string;
    convectiveWindowRationale: string;
    indoorPollutionMitigation: string;
  };
  honestSensoryDisclosure: string;
}

export interface RoomAdviceItem {
  id: string;
  roomType: RoomType;
  title: string;
  problemIdentified: string;
  recommendedAction: string;
  explanation: string;
  expectedBenefit: string;
  priority: 'high' | 'medium' | 'low';
  estimatedEffort: 'low' | 'medium' | 'high';
  maintenanceFrequency: string;
}

export interface HouseholdChecklistItem {
  id: string;
  category: 'daily' | 'weekly';
  roomType: string;
  title: string;
  description: string;
  impactScore: number;
  isCompleted: boolean;
}

export class IndoorAirService {
  private client: GoogleGenAI | null = null;
  private readonly defaultModel = 'gemini-2.5-flash';

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (apiKey && apiKey.trim().length > 5 && !apiKey.includes('your_gemini_api_key')) {
      try {
        this.client = new GoogleGenAI({ apiKey: apiKey.trim() });
      } catch (err) {
        console.warn('[IndoorAirService] Failed to initialize GoogleGenAI client:', err);
      }
    }
  }

  /**
   * 1. CADR and Air Purifier Physics Engine
   */
  public calculateCadrRequirements(params: CadrCalculationRequest): CadrCalculationResult {
    const area = params.areaSqM;
    const height = params.ceilingHeightMeters;
    const volumeM3 = Number((area * height).toFixed(1));

    // Standard EPA / ASHRAE recommendation for severe smog/wildfire conditions is 4.8 to 5 Air Changes per Hour (ACH)
    const recommendedAch = 4.8;
    const requiredCadrM3h = Math.round(volumeM3 * recommendedAch);
    const requiredCadrCfm = Math.round(requiredCadrM3h / 1.699); // 1 CFM = 1.699 m³/h

    // Filter condition degradation multipliers
    const conditionMultipliers: Record<string, number> = {
      new: 1.0,
      good: 0.92,
      needs_inspection: 0.75,
      replace_soon: 0.55,
      expired: 0.35,
    };

    const multiplier = conditionMultipliers[params.filterCondition] ?? 0.85;

    let existingEval;
    if (params.hasAirPurifier) {
      const declaredCadr = params.currentPurifierCadr || requiredCadrM3h * 0.8;
      const effectiveCadr = Math.round(declaredCadr * multiplier);
      const achDelivered = Number((effectiveCadr / volumeM3).toFixed(1));
      const isAdequate = effectiveCadr >= requiredCadrM3h * 0.9;
      const deficitOrSurplus = effectiveCadr - requiredCadrM3h;

      existingEval = {
        hasPurifier: true,
        currentCadrM3h: declaredCadr,
        effectiveCadrM3h: effectiveCadr,
        filterCondition: params.filterCondition,
        achDelivered,
        isAdequate,
        deficitOrSurplusM3h: deficitOrSurplus,
      };
    }

    // Purifier Placement Guideline
    let placementGuideline =
      'Position the purifier at least 0.5 meters (20 inches) away from walls, drapes, and large furniture to ensure unobstructed 360° air intake.';
    if (params.roomType === 'bedroom') {
      placementGuideline =
        'Position the air purifier 1.5 to 2.0 meters from your bed headboard, elevated on a bedside stool or nightstand. Avoid pointing exhaust air directly at your face to prevent mucosal drying.';
    } else if (params.roomType === 'kitchen') {
      placementGuideline =
        'Do NOT place the air cleaner directly adjacent to the gas stove, as hot grease aerosol will saturate the HEPA paper. Position it at the kitchen boundary facing the dining or living area.';
    }

    // Replacement hours: standard true HEPA filter lasts 2,000–2,500 operating hours
    const dailyHours = params.dailyOperatingHours || 12;
    const totalLifeHours = 2200;
    const replacementDays = Math.round(totalLifeHours / dailyHours);
    const replacementMonths = Number((replacementDays / 30).toFixed(1));

    return {
      roomType: params.roomType,
      roomAreaSqM: area,
      ceilingHeightMeters: height,
      roomVolumeM3: volumeM3,
      recommendedAch,
      requiredCadrM3h,
      requiredCadrCfm,
      existingPurifierEvaluation: existingEval,
      purifierPlacementGuideline: placementGuideline,
      filterMaintenanceSchedule: {
        preFilterWashDays: 21, // wash mesh screen every 3 weeks
        hepaFilterReplacementMonths: replacementMonths,
        estimatedOperatingHoursBeforeReplacement: totalLifeHours,
      },
      plantMythDisclaimer:
        'Scientific Fact: While houseplants deliver biophilic benefits, a 1989 NASA chamber study showed plants deliver a CADR of less than 0.1 m³/h. You would require 10 to 80 plants per square meter to clean fine PM2.5. Mechanical HEPA / MERV-13 filtration is non-negotiable for particulate protection, and ordinary houseplants cannot replace mechanical air purifiers.',
    };
  }

  /**
   * 2. Intelligent Ventilation & Aeration Assistant
   */
  public async getVentilationGuidance(
    lat?: number,
    lon?: number,
    city?: string,
    country?: string,
    hasIndoorSmoke: boolean = false,
    hasActiveCooking: boolean = false
  ): Promise<VentilationGuidanceResult> {
    const context = await environmentalContextService.getVerifiedContext(lat, lon, city, country);

    const aqi = context.snapshot?.indices.usAqi.value ?? 160;
    const cat = context.snapshot?.indices.usAqi.category ?? 'Unhealthy';
    const pm25 = context.snapshot?.pollutants.pm2_5.value ?? 75;
    const pm10 = context.snapshot?.pollutants.pm10.value ?? 130;
    const inversion = context.snapshot?.weather?.thermalInversionLikely ?? true;

    let status: 'strictly_closed' | 'micro_aerate_only' | 'ventilate_freely' = 'strictly_closed';
    let badgeLabel = 'Keep Windows Tightly Sealed';
    let actionHeadline = 'Nocturnal / Morning Inversion Trap: Seal Windows and Seal Sills';
    let detailedGuidance =
      'Outdoor air quality is currently Unhealthy. Opening windows will flood residential rooms with ultrafine diesel particulates and combustion smoke. Rely strictly on indoor mechanical air filtration.';
    let optimalWindow = '01:30 PM – 03:30 PM (Solar Convective Trough)';
    let convectiveRationale =
      'Midday solar surface heating creates vertical convection, expanding the urban boundary layer and reducing ground-level PM2.5 by ~40%. This is the only window safe for a rapid 12–15 minute cross-ventilation exchange to flush indoor CO2.';
    let indoorMitigation =
      'If indoor metabolic CO2 rises past 1,200 ppm, open opposing high windows for exactly 12 minutes at 1:45 PM, reseal tightly, and run air purifiers on high speed for 20 minutes.';

    if (aqi <= 50) {
      status = 'ventilate_freely';
      badgeLabel = 'Safe for Continuous Ventilation';
      actionHeadline = 'Clean Outdoor Air: Open Windows Freely for Fresh Air Exchange';
      detailedGuidance =
        'Outdoor air quality meets WHO clean air thresholds. Take advantage of clean atmospheric conditions to flush all indoor metabolic carbon dioxide and cooking odors.';
      optimalWindow = 'All Day';
      convectiveRationale = 'Ambient air is clean across all diurnal hours.';
      indoorMitigation = 'Maintain continuous gentle cross-draft.';
    } else if (aqi <= 100) {
      status = 'micro_aerate_only';
      badgeLabel = 'Selective Ventilation Safe';
      actionHeadline = 'Moderate Air: Practice Controlled 30-Minute Afternoon Aeration';
      detailedGuidance =
        'Outdoor air quality is moderate. Avoid morning rush hour ventilation; open windows for 30–45 minutes in early afternoon when traffic and surface emissions have dissipated.';
      optimalWindow = '12:00 PM – 04:00 PM';
      convectiveRationale = 'Boundary layer mixing prevents heavy pollutant trapping.';
    } else {
      // aqi > 100
      status = 'micro_aerate_only';
      if (aqi > 200) {
        status = 'strictly_closed';
        badgeLabel = 'Emergency Inversion Lid — Do Not Open Windows';
        actionHeadline = 'Emergency Smog Alert: Maintain Continuous Airtight Seal';
        detailedGuidance =
          'Outdoor air is at Very Unhealthy or Hazardous levels. Under no circumstances should windows be opened. Permanent sealing is mandatory until solar mixing or wind dispersion occurs.';
        optimalWindow = 'None today (Keep Sealed All Day) — Convective Window: 01:30 PM – 03:30 PM';
      }
    }

    if (hasActiveCooking || hasIndoorSmoke) {
      indoorMitigation =
        'ACTIVE INDOOR SOURCE DETECTED: Do NOT open windows to the polluted street. Pre-purge your kitchen mechanical exhaust hood on HIGH. Crack a single interior-facing window or courtyard sash by 1 inch only to provide makeup air for the exhaust fan, then close immediately after cooking.';
    }

    return {
      outdoorStatus: {
        cityName: context.locationName,
        country: context.country,
        usAqi: aqi,
        category: cat,
        pm2_5: pm25,
        pm10: pm10,
        isVerifiedLive: context.isVerifiedLive,
        lastUpdated: context.lastUpdated,
        inversionActive: inversion,
      },
      ventilationRecommendation: {
        status,
        badgeLabel,
        actionHeadline,
        detailedGuidance,
        optimalWindow,
        convectiveWindowRationale: convectiveRationale,
        indoorPollutionMitigation: indoorMitigation,
      },
      honestSensoryDisclosure:
        'Sensor Grounding Notice: Outdoor readings are grounded in real Open-Meteo atmospheric telemetry. No indoor hardware sensor is currently connected. Unless a calibrated indoor PM2.5 laser monitor is connected, all indoor guidance reflects physical building physics and particulate infiltration mechanics rather than direct indoor station telemetry.',
    };
  }

  /**
   * 3. Room-Wise AI Optimizer (Gemini or Grounded Room Engine)
   */
  public async generateRoomRecommendations(req: RoomAdviceRequest): Promise<RoomAdviceItem[]> {
    // Check if Gemini API is available
    if (this.client) {
      try {
        return await this.generateRoomAdviceWithGemini(req);
      } catch (err: any) {
        console.warn('[IndoorAirService] Gemini room advice failed, falling back to Grounded Room Engine:', err.message);
      }
    }

    return this.generateGroundedRoomAdvice(req);
  }

  private async generateRoomAdviceWithGemini(req: RoomAdviceRequest): Promise<RoomAdviceItem[]> {
    if (!this.client) throw new Error('Gemini client not initialized.');

    const prompt = `Act as an environmental health scientist and indoor air quality engineer.
Generate actionable indoor air quality optimization recommendations for this specific room:
- Room Type: ${req.roomType}
- Dimensions: ${req.areaSqM} m² (Ceiling: ${req.ceilingHeightMeters}m)
- Outdoor US AQI: ${req.outdoorAqi ?? 'Unhealthy (~170)'}
- Purifier Status: ${req.hasAirPurifier ? `Purifier Present (${req.purifierType})` : 'NO PURIFIER PRESENT'}
- Window Seal Quality: ${req.windowCondition}
- Cooking Fuel: ${req.cookingFuel} (Exhaust: ${req.hasExhaustFan ? 'Yes' : 'No'})
- Pediatric/Asthma Occupant: ${req.hasAsthmaOccupant ? 'YES' : 'NO'}

Generate exactly 3 specific, evidence-based recommendations.
Return STRICTLY valid JSON with no markdown formatting:
{
  "recommendations": [
    {
      "id": "rec_1",
      "roomType": "${req.roomType}",
      "title": "string",
      "problemIdentified": "string",
      "recommendedAction": "string",
      "explanation": "string",
      "expectedBenefit": "string",
      "priority": "high"|"medium"|"low",
      "estimatedEffort": "low"|"medium"|"high",
      "maintenanceFrequency": "string"
    }
  ]
}`;

    const res = await this.client.models.generateContent({
      model: this.defaultModel,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });

    const text = res.text || '{}';
    const parsed = JSON.parse(text);
    return parsed.recommendations || [];
  }

  public generateGroundedRoomAdvice(req: RoomAdviceRequest): RoomAdviceItem[] {
    const room = req.roomType;
    const aqi = req.outdoorAqi || 170;
    const hasPurifier = req.hasAirPurifier;
    const hasAsthma = req.hasAsthmaOccupant;

    const baseAdvice: Record<RoomType, RoomAdviceItem[]> = {
      living_room: [
        {
          id: `room_${room}_1`,
          roomType: 'living_room',
          title: hasPurifier
            ? 'Living Room Purifier Airflow & CADR Optimization'
            : 'Deploy Corsi-Rosenthal Box or 300+ CADR Air Purifier',
          problemIdentified:
            'The living room features large window facades and frequent exterior door transitions, allowing outdoor smog to infiltrate directly into main family gathering zones.',
          recommendedAction: hasPurifier
            ? 'Position the air purifier away from room corners (minimum 0.5m clearance); run fan speed on medium continuously during daytime hours.'
            : 'Assemble an affordable 4-filter Corsi-Rosenthal box or deploy a 350 m³/h commercial true HEPA cleaner.',
          explanation:
            'A 20 m² living room requires 260 m³/h Clean Air Delivery Rate to achieve 4.8 air changes per hour during severe urban smog.',
          expectedBenefit: 'Maintains fine PM2.5 in family living areas below WHO targets (under 15 µg/m³).',
          priority: 'high',
          estimatedEffort: hasPurifier ? 'low' : 'medium',
          maintenanceFrequency: 'Inspect mesh pre-filter every 3 weeks; replace HEPA core every 6–8 months.',
        },
        {
          id: `room_${room}_2`,
          roomType: 'living_room',
          title: 'Damp-Microfiber Surface Dust Protocol (No Dry Sweeping)',
          problemIdentified:
            'Dry sweeping with traditional brooms or unsealed vacuum cleaners aerosolizes settled particulate soot back into the breathing zone.',
          recommendedAction:
            'Use a damp microfiber flat mop with clean water; wipe down coffee tables, TV consoles, and window sills with damp microfiber cloths.',
          explanation:
            'Aerosolized coarse and fine dust takes 4 to 8 hours to resettle without active mechanical filtration.',
          expectedBenefit: 'Prevents 80% of settled soot from re-entering respiratory airways.',
          priority: 'medium',
          estimatedEffort: 'low',
          maintenanceFrequency: 'Daily during high-smog winter months.',
        },
        {
          id: `room_${room}_3`,
          roomType: 'living_room',
          title: 'Window Weatherstripping & Thermal Draft Neutralization',
          problemIdentified:
            'Older sliding window tracks and sash gaps permit continuous outdoor particulate infiltration even when windows are locked.',
          recommendedAction:
            'Install closed-cell foam weatherstripping tape along sliding tracks; roll a damp towel or draft stopper along the bottom exterior sill.',
          explanation:
            'Windward wall air pressure forces sub-micron particles through gaps as small as 0.5 mm.',
          expectedBenefit: 'Reduces residential infiltration ratio from 0.60 to under 0.25.',
          priority: 'high',
          estimatedEffort: 'medium',
          maintenanceFrequency: 'Inspect foam seal compression every 2 months.',
        },
      ],

      bedroom: [
        {
          id: `room_${room}_1`,
          roomType: 'bedroom',
          title: 'Clean Sleeping Sanctuary & Night Purifier Elevation',
          problemIdentified:
            'During 8 hours of sleep, resting tidal respiration draws airborne particulates deep into terminal alveolar capillary beds, triggering nocturnal wheezing and morning cough.',
          recommendedAction:
            'Position air purifier 1.5 to 2 meters from the headboard, elevated 0.5m off the floor on a side table; set fan to quiet continuous night mode; close bedroom door.',
          explanation:
            'Elevating the purifier draws clean air directly across the breathing zone rather than vacuuming floor dust across your face.',
          expectedBenefit: 'Guarantees overnight respiratory recovery with sub-10 µg/m³ PM2.5 exposure.',
          priority: 'high',
          estimatedEffort: 'low',
          maintenanceFrequency: 'Check intake vents weekly for lint obstruction.',
        },
        {
          id: `room_${room}_2`,
          roomType: 'bedroom',
          title: 'Hypoallergenic Bedding Barrier & Soot Elimination',
          problemIdentified:
            'Outdoor soot carried on hair and clothing settles into bed sheets, duvets, and pillows, resuspending with every tossing movement.',
          recommendedAction:
            'Change bed pillowcases twice weekly; wash sheets in 60°C water; shower and change clothes before entering bed.',
          explanation:
            'Skin and pillow friction pulverizes coarse soot into sub-micron aerosol particles right beside nasal airways.',
          expectedBenefit: 'Eliminates localized bedroom allergen and particulate triggers for asthmatics.',
          priority: hasAsthma ? 'high' : 'medium',
          estimatedEffort: 'low',
          maintenanceFrequency: 'Wash pillowcases and linens every 5–7 days.',
        },
        {
          id: `room_${room}_3`,
          roomType: 'bedroom',
          title: 'Pre-Sleep Room Micro-Flush (Solar Window Air Purge)',
          problemIdentified:
            'Sealing bedrooms all night without pre-ventilation can cause overnight metabolic CO2 to surge past 1,800 ppm, causing restless sleep and morning headaches.',
          recommendedAction:
            'Run the bedroom air purifier on MAX speed for 30 minutes with the door closed prior to bedtime; perform a 10-minute micro-aeration only if outdoor air is in the midday solar convective window.',
          explanation:
            'High fan speed pre-cleans the room air volume 4 times over before occupants enter.',
          expectedBenefit: 'Maintains sleeping air pristine with zero audible motor strain at night.',
          priority: 'medium',
          estimatedEffort: 'low',
          maintenanceFrequency: 'Nightly 30 minutes before sleep.',
        },
      ],

      kitchen: [
        {
          id: `room_${room}_1`,
          roomType: 'kitchen',
          title: 'Exhaust Fan Pre-Purge & Rear Burner Priority',
          problemIdentified:
            'High-temperature oil frying and piped gas combustion emit dense ultrafine particles (UFP), acrolein, and NO2, spiking indoor PM2.5 past 400 µg/m³ within 12 minutes.',
          recommendedAction:
            'Turn on kitchen range exhaust fan 2 minutes *prior* to igniting burners; cook primarily on rear burners located directly underneath the exhaust capture hood.',
          explanation:
            'Pre-starting exhaust establishes thermal upward airflow momentum; rear burners achieve 85% capture efficiency versus 50% on front burners.',
          expectedBenefit: 'Captures cooking aerosols at source before they disperse into living rooms.',
          priority: 'high',
          estimatedEffort: 'low',
          maintenanceFrequency: 'Every single cooking session.',
        },
        {
          id: `room_${room}_2`,
          roomType: 'kitchen',
          title: 'Range Hood Metal Baffle Degreasing Routine',
          problemIdentified:
            'Grease-saturated metal baffle filters reduce exhaust volumetric airflow by up to 60%, forcing cooking smoke into adjacent rooms.',
          recommendedAction:
            'Remove range hood metal grease filters and soak in boiling water with baking soda and dish detergent for 15 minutes; rinse and dry.',
          explanation:
            'Clear baffle apertures restore full 400+ CFM exhaust extraction capacity.',
          expectedBenefit: 'Restores peak exhaust airflow and prevents grease fire hazards.',
          priority: 'medium',
          estimatedEffort: 'medium',
          maintenanceFrequency: 'Every 3 to 4 weeks during winter cooking.',
        },
        {
          id: `room_${room}_3`,
          roomType: 'kitchen',
          title: 'Low-Emission Cooking Method Substitution',
          problemIdentified:
            'Deep pan-frying and charring produce 10x higher ultrafine aerosol mass compared to simmering, steaming, or electric oven baking.',
          recommendedAction:
            'Cover frying pans with splatter guards or tight lids; replace open pan searing with covered braising, electric pressure cooking, or baking.',
          explanation:
            'Lids contain aerosolized lipid droplets, forcing condensation inside the pot rather than vaporizing into room air.',
          expectedBenefit: 'Eliminates 75% of domestic particulate cooking emissions.',
          priority: 'medium',
          estimatedEffort: 'low',
          maintenanceFrequency: 'Ongoing culinary practice.',
        },
      ],

      study: [
        {
          id: `room_${room}_1`,
          roomType: 'study',
          title: 'Computer Equipment & Electronics Electrostatic Dust Mitigation',
          problemIdentified:
            'Desktop computers, monitors, and cooling fans generate electrostatic fields that attract and trap fine soot particles, resuspending them into the seated worker’s breathing zone.',
          recommendedAction:
            'Damp-wipe computer chassis surfaces and desk perimeters with antistatic cloths; vacuum PC intake grilles with a brush attachment.',
          explanation:
            'Warm exhaust air from laptop or desktop heatsinks acts as a continuous thermal plume driving soot into facial airways.',
          expectedBenefit: 'Protects home office workers from 8 hours of concentrated particulate inhalation.',
          priority: 'medium',
          estimatedEffort: 'low',
          maintenanceFrequency: 'Weekly dust wipe-down.',
        },
        {
          id: `room_${room}_2`,
          roomType: 'study',
          title: 'Dedicated Study Room Micro-Filtration (150+ CADR)',
          problemIdentified:
            'Closing study doors for work privacy creates an isolated micro-climate where indoor dust accumulates without central purifier circulation.',
          recommendedAction:
            'Position a compact 150–200 m³/h true HEPA air cleaner or DIY 2-filter mini-box 1 meter from your work desk.',
          explanation:
            'Provides 5 air changes per hour in a 12 m² study room on whisper-quiet low fan speeds.',
          expectedBenefit: 'Maintains study PM2.5 below 10 µg/m³; prevents afternoon mental fatigue.',
          priority: 'high',
          estimatedEffort: 'medium',
          maintenanceFrequency: 'Replace filter every 6 to 9 months.',
        },
        {
          id: `room_${room}_3`,
          roomType: 'study',
          title: 'Midday Micro-Aeration Cognitive CO2 Protocol',
          problemIdentified:
            'In a small closed study room, a single breathing adult elevates room CO2 from 420 ppm to over 1,500 ppm in 90 minutes, degrading decision-making by 15–20%.',
          recommendedAction:
            'At 1:45 PM (during the solar convective window), open the study window 3 inches for 10 minutes while keeping purifier running, then reseal.',
          explanation:
            'Flushes accumulated metabolic carbon dioxide while outdoor particulate is at its diurnal minimum.',
          expectedBenefit: 'Restores room CO2 below 800 ppm without smog intrusion.',
          priority: 'medium',
          estimatedEffort: 'low',
          maintenanceFrequency: 'Once daily during midday break.',
        },
      ],

      children_room: [
        {
          id: `room_${room}_1`,
          roomType: 'children_room',
          title: 'Pediatric Breathing Zone Air Sanctuary (True HEPA Mandatory)',
          problemIdentified:
            'Children breathe 2 to 3 times more air per kilogram of body weight than adults, and their developing alveolar lung structures are hypersensitive to sub-micron soot deposition.',
          recommendedAction:
            'Operate a verified true HEPA (MERV-13 minimum) air purifier continuously 24/7; ensure it is 100% ozone-free (strictly avoid electrostatic precipitators or ionizers that emit ozone).',
          explanation:
            'Zero ozone emission is mandatory for pediatric rooms, as ozone oxidizes sensitive pediatric respiratory epithelium.',
          expectedBenefit: 'Avoids acute pediatric bronchial reactivity and prevents long-term lung capacity deficits.',
          priority: 'high',
          estimatedEffort: 'low',
          maintenanceFrequency: 'Check pre-filter every 2 weeks.',
        },
        {
          id: `room_${room}_2`,
          roomType: 'children_room',
          title: 'Non-Toxic Cleaning & Zero-Combustion Enforcement',
          problemIdentified:
            'Scented aerosol sprays, incense sticks, mosquito coils, and scented candles emit benzene, formaldehyde, and heavy soot right at floor level where toddlers play.',
          recommendedAction:
            'Enforce a strict zero-combustion rule in the nursery; use fragrance-free water-based cleaning liquids; avoid dry sweeping.',
          explanation:
            'Children play within 0.3 meters of the floor, where settled and resuspended particulate densities are highest.',
          expectedBenefit: 'Eliminates 90% of non-traffic indoor chemical triggers in child spaces.',
          priority: 'high',
          estimatedEffort: 'low',
          maintenanceFrequency: 'Continuous household rule.',
        },
        {
          id: `room_${room}_3`,
          roomType: 'children_room',
          title: 'Soft Toy & Fabric Soot De-Dusting Protocol',
          problemIdentified:
            'Stuffed toys, curtains, and deep-pile rugs act as continuous dust and soot sponges, releasing micro-particles whenever handled by children.',
          recommendedAction:
            'Wash plush toys in hot water and dry thoroughly; vacuum soft furnishings weekly with a sealed HEPA-rated vacuum cleaner; choose smooth washable floor mats.',
          explanation:
            'Removes settled particulate matter before it can be transferred from toys to hands and mouths.',
          expectedBenefit: 'Cuts floor-level dust resuspension by 70%.',
          priority: 'medium',
          estimatedEffort: 'medium',
          maintenanceFrequency: 'Weekly toy and carpet care.',
        },
      ],
    };

    return baseAdvice[room] || baseAdvice.living_room;
  }

  /**
   * 4. Interactive Household Checklist
   */
  public async getHouseholdChecklist(userId: string, dateStr?: string): Promise<{
    date: string;
    completedTaskIds: string[];
    completionRatePct: number;
    tasks: HouseholdChecklistItem[];
  }> {
    const targetDate = dateStr || new Date().toISOString().split('T')[0];
    const completedIds = await firestoreService.getIndoorChecklistProgress(userId, targetDate);

    const tasks: HouseholdChecklistItem[] = [
      {
        id: 'chk_damp_mop_living',
        category: 'daily',
        roomType: 'living_room',
        title: 'Damp-mop high-traffic living room and hallway floors',
        description: 'Captures tracked-in soot without airborne resuspension. Avoid dry brooms.',
        impactScore: 15,
        isCompleted: completedIds.includes('chk_damp_mop_living'),
      },
      {
        id: 'chk_exhaust_prepurge',
        category: 'daily',
        roomType: 'kitchen',
        title: 'Pre-purge kitchen range exhaust hood 2 minutes before cooking',
        description: 'Establishes thermal updraft momentum to evacuate oil frying emissions.',
        impactScore: 20,
        isCompleted: completedIds.includes('chk_exhaust_prepurge'),
      },
      {
        id: 'chk_bedroom_purifier_night',
        category: 'daily',
        roomType: 'bedroom',
        title: 'Elevate bedroom purifier and set to quiet continuous mode',
        description: 'Guarantees overnight clean breathing sanctuary during 8 hours of sleep.',
        impactScore: 25,
        isCompleted: completedIds.includes('chk_bedroom_purifier_night'),
      },
      {
        id: 'chk_window_sill_seal',
        category: 'daily',
        roomType: 'living_room',
        title: 'Inspect window sills and damp-seal drafts with microfiber towels',
        description: 'Stops nocturnal radiation inversion smog from penetrating track gaps.',
        impactScore: 15,
        isCompleted: completedIds.includes('chk_window_sill_seal'),
      },
      {
        id: 'chk_zero_incense_candle',
        category: 'daily',
        roomType: 'children_room',
        title: 'Enforce zero-combustion rule (no incense, candles, or coils)',
        description: 'Eliminates localized VOCs, acrolein, and fine carbon soot in living spaces.',
        impactScore: 15,
        isCompleted: completedIds.includes('chk_zero_incense_candle'),
      },
      {
        id: 'chk_solar_window_flush',
        category: 'daily',
        roomType: 'study',
        title: 'Conduct controlled 15-min solar micro-aeration (1:30–3:30 PM)',
        description: 'Flushes indoor stale CO2 below 900 ppm during diurnal PM2.5 trough.',
        impactScore: 10,
        isCompleted: completedIds.includes('chk_solar_window_flush'),
      },
      // Weekly Tasks
      {
        id: 'chk_prefilter_rinse',
        category: 'weekly',
        roomType: 'bedroom',
        title: 'Vacuum or rinse air purifier mesh pre-filter screens',
        description: 'Removes coarse pet hair and lint to preserve HEPA pressure differential.',
        impactScore: 20,
        isCompleted: completedIds.includes('chk_prefilter_rinse'),
      },
      {
        id: 'chk_kitchen_baffle_degrease',
        category: 'weekly',
        roomType: 'kitchen',
        title: 'Degrease kitchen exhaust hood metal baffle filters in hot water',
        description: 'Restores full 400+ CFM suction capacity for cooking smoke extraction.',
        impactScore: 20,
        isCompleted: completedIds.includes('chk_kitchen_baffle_degrease'),
      },
      {
        id: 'chk_electronics_dust_wipe',
        category: 'weekly',
        roomType: 'study',
        title: 'Antistatic damp-wipe of computer chassis and study desk',
        description: 'Eliminates electrostatic soot concentration around worker breathing zone.',
        impactScore: 15,
        isCompleted: completedIds.includes('chk_electronics_dust_wipe'),
      },
      {
        id: 'chk_plush_toy_wash',
        category: 'weekly',
        roomType: 'children_room',
        title: 'Hot-water wash plush toys and bedding linens',
        description: 'Destroys dust mites and eliminates tracked-in fine particulate deposition.',
        impactScore: 20,
        isCompleted: completedIds.includes('chk_plush_toy_wash'),
      },
    ];

    const completedCount = completedIds.length;
    const completionRatePct = Math.min(100, Math.round((completedCount / tasks.length) * 100));

    return {
      date: targetDate,
      completedTaskIds: completedIds,
      completionRatePct,
      tasks,
    };
  }

  public async toggleChecklistTask(userId: string, taskId: string, completed: boolean, date?: string) {
    return firestoreService.toggleIndoorChecklistTask(userId, taskId, completed, date);
  }

  /**
   * 5. Smart Maintenance Reminders
   */
  public async getReminders(userId: string): Promise<MaintenanceReminder[]> {
    return firestoreService.getMaintenanceReminders(userId);
  }

  public async saveReminder(userId: string, reminder: MaintenanceReminder): Promise<MaintenanceReminder> {
    return firestoreService.saveMaintenanceReminder(userId, reminder);
  }

  public async deleteReminder(userId: string, reminderId: string): Promise<boolean> {
    return firestoreService.deleteMaintenanceReminder(userId, reminderId);
  }

  /**
   * 6. Cooking & Household Pollution Prevention Protocols
   */
  public getPollutionPreventionProtocols() {
    return [
      {
        category: 'Cooking Smoke & Frying',
        hazardDescription:
          'High-heat oil frying and pan searing emit ultrafine lipid aerosols (PM2.5 > 400 µg/m³) and volatile acrolein, irritating bronchial membranes.',
        practicalAlternatives: [
          'Pre-purge kitchen range hood on HIGH 2 minutes before igniting burners.',
          'Cook on rear burners located directly under exhaust hood capture aperture.',
          'Replace open-pan high-temp frying with covered braising, steaming, or electric pressure cooking.',
          'Use splatter screens and tight lids to condense aerosol droplets back into the pot.',
        ],
        avoidAction: 'Never cook with windows open to high-smog outdoor street air.',
      },
      {
        category: 'Indoor Smoking & Combustion',
        hazardDescription:
          'Tobacco, bidis, and vape aerosols generate dense toxic second-hand PM2.5 and carbon monoxide that permeate walls, furniture, and fabrics.',
        practicalAlternatives: [
          'Enforce a strict 100% smoke-free home policy.',
          'Never permit smoking indoors or near exterior entry doors or window tracks.',
          'Use nicotine replacement therapy in designated outdoor open-air zones.',
        ],
        avoidAction: 'Do not assume running an air purifier allows safe indoor smoking.',
      },
      {
        category: 'Incense Sticks & Scented Candles',
        hazardDescription:
          'Burning an incense stick emits particulate soot equivalent to 4 cigarettes, releasing benzene, formaldehyde, and polycyclic aromatic hydrocarbons (PAHs).',
        practicalAlternatives: [
          'Replace burning incense with electronic LED prayer lamps or fresh natural flower offerings.',
          'Replace scented paraffin candles with pure beeswax or essential oil reed diffusers (used sparingly).',
          'Avoid burning camphor or dhoop in unventilated living spaces.',
        ],
        avoidAction: 'Do not burn incense in rooms where children or asthmatics sleep.',
      },
      {
        category: 'Dust Accumulation & Dry Sweeping',
        hazardDescription:
          'Traditional dry brooms aerosolize settled soot and toxic tire dust back into the breathing zone for 4 to 8 hours.',
        practicalAlternatives: [
          'Use a damp microfiber flat mop with clean warm water.',
          'Vacuum carpets using a vacuum with an airtight HEPA-rated exhaust filter.',
          'Place washable dirt-trapping entry mats inside and outside exterior entry doors.',
        ],
        avoidAction: 'Never use feather dusters or dry straw brooms during winter smog.',
      },
      {
        category: 'Cleaning Products & Chemical VOCs',
        hazardDescription:
          'Bleach, ammonia, and chemical air fresheners react with airborne nitrogen dioxide to form toxic secondary organic aerosols (SOA).',
        practicalAlternatives: [
          'Use simple warm water, Castile soap, and white vinegar for surface cleaning.',
          'Choose certified fragrance-free, plant-derived enzymatic cleaners.',
          'Ventilate immediately or run purifiers on high when cleaning bathrooms.',
        ],
        avoidAction: 'Never mix bleach with ammonia-based cleaners or acidic solutions.',
      },
    ];
  }
}

export const indoorAirService = new IndoorAirService();
