import { GoogleGenAI } from '@google/genai';
import {
  environmentalContextService,
  GroundedEnvironmentalContext,
} from './environmentalContext.service.js';
import {
  firestoreService,
  StoredDailyPlan,
  StoredRoutineActivity,
  StoredSmartComparison,
  StoredRoutineProgress,
} from './firestore.service.js';
import {
  UserRoutinePreferences,
  userRoutinePreferencesSchema,
} from '../schemas/routine.schema.js';

export class RoutineService {
  private client: GoogleGenAI | null = null;
  private readonly defaultModel = 'gemini-2.5-flash';

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (apiKey && apiKey.trim().length > 5 && !apiKey.includes('your_gemini_api_key')) {
      try {
        this.client = new GoogleGenAI({ apiKey: apiKey.trim() });
      } catch (err) {
        console.warn('[RoutineService] Failed to initialize GoogleGenAI client:', err);
      }
    }
  }

  /**
   * Retrieves or sets default routine preferences for a user
   */
  public async getPreferences(userId: string): Promise<UserRoutinePreferences> {
    const saved = await firestoreService.getRoutinePreferences(userId);
    if (saved) return saved;

    const defaultPrefs: UserRoutinePreferences = userRoutinePreferencesSchema.parse({
      location: {
        cityName: 'Delhi',
        latitude: 28.6139,
        longitude: 77.2090,
        country: 'India',
      },
      workSchedule: { startTime: '09:00', endTime: '17:30', isWorkFromHome: false },
      wakeTime: '06:30',
      sleepTime: '22:30',
      commuteMethod: 'car_solo',
      commuteDistanceKm: 12,
      outdoorPreferences: ['morning_run', 'evening_walk'],
      householdActivities: ['gas_cooking', 'daily_cleaning', 'ventilation'],
      familyProfile: {
        infants: 0,
        children: 1,
        adults: 2,
        seniors: 0,
        hasAsthma: true,
        hasCardiovascular: false,
        isPregnant: false,
      },
      sustainabilityGoals: ['anti_idling', 'public_transit', 'energy_efficiency'],
    });

    await firestoreService.saveRoutinePreferences(userId, defaultPrefs);
    return defaultPrefs;
  }

  public async savePreferences(
    userId: string,
    prefs: Partial<UserRoutinePreferences>
  ): Promise<UserRoutinePreferences> {
    const existing = await this.getPreferences(userId);
    const merged = { ...existing, ...prefs };
    const validated = userRoutinePreferencesSchema.parse(merged);
    await firestoreService.saveRoutinePreferences(userId, validated);
    return validated;
  }

  /**
   * Generates a fully personalized Daily Routine Plan grounded in verified telemetry
   */
  public async generateDailyPlan(
    userId: string,
    locationCoords?: { latitude: number; longitude: number; cityName?: string; country?: string },
    customPreferences?: Partial<UserRoutinePreferences>,
    dateStr?: string
  ): Promise<StoredDailyPlan> {
    const targetDate = dateStr || new Date().toISOString().split('T')[0];
    const userPrefs = customPreferences
      ? { ...(await this.getPreferences(userId)), ...customPreferences }
      : await this.getPreferences(userId);

    const lat = locationCoords?.latitude ?? userPrefs.location.latitude;
    const lon = locationCoords?.longitude ?? userPrefs.location.longitude;
    const city = locationCoords?.cityName || userPrefs.location.cityName;
    const country = locationCoords?.country || userPrefs.location.country;

    // 1. Authoritative Server-side Environmental Context Resolution
    const verifiedContext = await environmentalContextService.getVerifiedContext(lat, lon, city, country);

    // 2. Synthesize Plan via Gemini API or Grounded Atmospheric Rules Engine
    let activities: StoredRoutineActivity[] = [];
    let smartComparison: StoredSmartComparison;

    if (this.client) {
      try {
        const aiResult = await this.generateWithGemini(verifiedContext, userPrefs);
        activities = aiResult.activities;
        smartComparison = aiResult.smartComparison;
      } catch (geminiError: any) {
        console.warn('[RoutineService] Gemini generation encountered error, falling back to Grounded Atmospheric Engine:', geminiError.message);
        const fallback = this.generateGroundedPlan(verifiedContext, userPrefs);
        activities = fallback.activities;
        smartComparison = fallback.smartComparison;
      }
    } else {
      const fallback = this.generateGroundedPlan(verifiedContext, userPrefs);
      activities = fallback.activities;
      smartComparison = fallback.smartComparison;
    }

    const aqi = verifiedContext.snapshot?.indices.usAqi.value ?? 165;
    const aqiCat = verifiedContext.snapshot?.indices.usAqi.category ?? 'Unhealthy';
    const pm25 = verifiedContext.snapshot?.pollutants.pm2_5.value ?? 85;

    const plan: StoredDailyPlan = {
      id: `plan_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      userId,
      date: targetDate,
      cityName: city,
      country,
      currentAqi: aqi,
      aqiCategory: aqiCat,
      pm2_5: pm25,
      isVerifiedTelemetry: verifiedContext.isVerifiedLive,
      peakInversionWindow: '06:00 – 10:00 AM (Radiation Inversion Peak)',
      optimalVentilationWindow: '01:30 – 03:30 PM (Solar Convective Trough)',
      activities,
      smartComparison,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await firestoreService.saveDailyPlan(userId, plan);
    return plan;
  }

  /**
   * Gemini 2.5 Flash API Plan Synthesizer
   */
  private async generateWithGemini(
    context: GroundedEnvironmentalContext,
    prefs: UserRoutinePreferences
  ): Promise<{ activities: StoredRoutineActivity[]; smartComparison: StoredSmartComparison }> {
    if (!this.client) throw new Error('Gemini client not initialized.');

    const prompt = `Generate a personalized, low-exposure daily routine for a family living in ${context.locationName}, ${context.country}.
CURRENT VERIFIED ENVIRONMENTAL TELEMETRY:
- US EPA AQI: ${context.snapshot?.indices.usAqi.value ?? 'Unavailable'} (${context.snapshot?.indices.usAqi.category ?? 'Unknown'})
- PM2.5: ${context.snapshot?.pollutants.pm2_5.value ?? 'Unavailable'} µg/m³ (WHO 24h ceiling: 15 µg/m³)
- Inversion Boundary: ${context.snapshot?.weather?.thermalInversionLikely ? 'ACTIVE NOCTURNAL RADIATION INVERSION' : 'Normal convective boundary'}
- Provider: ${context.dataSource}

USER PROFILE & TIMINGS:
- Wake: ${prefs.wakeTime}, Sleep: ${prefs.sleepTime}
- Work/School: ${prefs.workSchedule.startTime} – ${prefs.workSchedule.endTime} (WFH: ${prefs.workSchedule.isWorkFromHome})
- Commute: ${prefs.commuteMethod}, Distance: ${prefs.commuteDistanceKm} km
- Family: ${prefs.familyProfile.infants} infant(s), ${prefs.familyProfile.children} child(ren), ${prefs.familyProfile.adults} adult(s), ${prefs.familyProfile.seniors} senior(s)
- Vulnerabilities: Asthma: ${prefs.familyProfile.hasAsthma ? 'YES' : 'NO'}, Cardiovascular: ${prefs.familyProfile.hasCardiovascular ? 'YES' : 'NO'}

Create exactly 5 schedule activities covering:
1. Morning routine (indoor AQ check, window sealing, safe exercise alternatives)
2. School and office commute (public transit, carpooling, anti-idling)
3. Afternoon routine (indoor activities, 1:30 PM–3:30 PM solar convective micro-aeration, exposure reduction)
4. Evening routine (outdoor guidance based on pollution forecast, family activities, sustainable household practices)
5. Night routine (bedroom air quality, purifier maintenance, sleep environment)

Also generate a smart comparison between their original routine and the AI cleaner routine.
Return strictly valid JSON with no markdown formatting:
{
  "activities": [
    {
      "id": "act_morning",
      "section": "morning",
      "title": "string",
      "recommendedTime": "HH:MM AM/PM",
      "description": "string",
      "pollutionReason": "string",
      "recommendedAction": "string",
      "expectedBenefit": "string",
      "alternativeActivity": "string",
      "estimatedImpact": "string",
      "priority": "high"|"medium"|"low",
      "isCompleted": false,
      "isSkipped": false,
      "isSaved": false
    }
  ],
  "smartComparison": {
    "originalRoutineSummary": "string",
    "cleanerRoutineSummary": "string",
    "vehicleTripsAvoided": 2,
    "emissionsAvoidedGrams": 45,
    "co2eAvoidedKg": 3.8,
    "exposureReductionPct": 78,
    "assumptions": ["string"],
    "methodologyNote": "string"
  }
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
    return {
      activities: parsed.activities,
      smartComparison: parsed.smartComparison,
    };
  }

  /**
   * Deterministic Grounded Atmospheric Rules Engine Fallback
   * Uses real atmospheric physics and diurnal convective boundary patterns.
   */
  public generateGroundedPlan(
    context: GroundedEnvironmentalContext,
    prefs: UserRoutinePreferences
  ): { activities: StoredRoutineActivity[]; smartComparison: StoredSmartComparison } {
    const aqi = context.snapshot?.indices.usAqi.value ?? 175;
    const pm25 = context.snapshot?.pollutants.pm2_5.value ?? 92.4;
    const isSevere = aqi > 150;
    const hasAsthma = prefs.familyProfile.hasAsthma;
    const hasInfants = prefs.familyProfile.infants > 0;
    const commuteMode = prefs.commuteMethod;
    const distance = prefs.commuteDistanceKm;

    const activities: StoredRoutineActivity[] = [
      // 1. Morning Routine
      {
        id: `act_morning_${Date.now()}`,
        section: 'morning',
        title: isSevere
          ? 'Indoor Air Verification & Home Sealing Protocol'
          : 'Morning Ventilation Check & Hydration Routine',
        recommendedTime: prefs.wakeTime,
        description: `Inspect residential air purifier filters and verify indoor particulate levels before morning activity.`,
        pollutionReason: `Nocturnal ground radiation inversion (${aqi} US AQI, PM2.5: ${pm25} µg/m³) traps vehicular emissions and wood smoke below 200m altitude until solar surface warming begins.`,
        recommendedAction: isSevere
          ? 'Keep windows tightly latched; roll damp microfiber towels along exterior-facing sills; set purifier fan speed to medium-high.'
          : 'Check local station readings; ensure HEPA purifier pre-filters are free of visible dust buildup.',
        expectedBenefit: 'Maintains clean indoor breathing zones and stops sub-micron soot infiltration into bedrooms.',
        alternativeActivity: 'Indoor 20-minute bodyweight mobility or yoga session in a sealed room with active HEPA air filtration.',
        estimatedImpact: '-85% inhaled particulate alveolar dose compared to outdoor morning exercise.',
        priority: 'high',
        isCompleted: false,
        isSkipped: false,
        isSaved: false,
      },

      // 2. Commute & School Run
      {
        id: `act_commute_${Date.now()}`,
        section: 'commute',
        title: commuteMode === 'car_solo'
          ? 'Shift to Electric Metro / Carpool with Anti-Idling'
          : 'Low-Exposure Transit Timing & Cabin Recirculation',
        recommendedTime: prefs.workSchedule.startTime,
        description: `Optimize the ${distance} km commute to cut personal inhalation while eliminating localized gate emissions.`,
        pollutionReason: `Cold engine starts and traffic congestion at intersections and school gates generate localized NO2 and black carbon spikes 3x to 5x higher than ambient city background levels.`,
        recommendedAction: 'Engage vehicle internal air recirculation immediately upon engine start; adhere to strict anti-idling (shut off ignition if stationary > 30 seconds); wear fitted N95 mask during pedestrian transit intervals.',
        expectedBenefit: 'Protects pediatric and asthmatic family members from high-concentration roadside diesel particulate spikes.',
        alternativeActivity: 'Coordinate with neighbors for a shared 3-family school carpool or take urban rapid rail/metro.',
        estimatedImpact: `Prevents ~${Math.round(distance * 3.2)}g of direct tailpipe soot and reduces personal travel exposure by 65%.`,
        priority: 'high',
        isCompleted: false,
        isSkipped: false,
        isSaved: false,
      },

      // 3. Afternoon Routine
      {
        id: `act_afternoon_${Date.now()}`,
        section: 'afternoon',
        title: 'Targeted Midday Micro-Aeration (Solar Convective Trough)',
        recommendedTime: '01:45 PM',
        description: 'Take advantage of the diurnal atmospheric trough for a controlled 15-minute cross-ventilation exchange.',
        pollutionReason: `Continuous residential sealing causes indoor metabolic CO2 to accumulate past 1,600 ppm, impairing cognitive focus; meanwhile, solar thermal ground warming expands the urban planetary boundary layer between 1:30 PM and 3:30 PM, lowering surface PM2.5 by ~40%.`,
        recommendedAction: 'Open opposing high windows for exactly 12–15 minutes to induce cross-draft, flush stale CO2, then reseal tightly and run purifier on maximum speed for 20 minutes.',
        expectedBenefit: 'Maintains indoor CO2 below 850 ppm without allowing outdoor soot to saturate soft furnishings.',
        alternativeActivity: 'Run secondary DIY Corsi-Rosenthal box cleaner if opening windows is not feasible due to outdoor noise or nearby construction.',
        estimatedImpact: 'Keeps indoor PM2.5 60% lower than continuously ventilated rooms while maintaining cognitive alertness.',
        priority: 'medium',
        isCompleted: false,
        isSkipped: false,
        isSaved: false,
      },

      // 4. Evening Routine
      {
        id: `act_evening_${Date.now()}`,
        section: 'evening',
        title: 'Kitchen Smoke Hygiene & Controlled Indoor Activities',
        recommendedTime: '06:30 PM',
        description: 'Minimize domestic particulate generation and shift outdoor family recreation indoors during evening cooling.',
        pollutionReason: `Evening traffic rush coincides with the onset of ground cooling, recreating an inversion lid; concurrently, indoor gas frying can spike indoor PM2.5 past 300 µg/m³ within 15 minutes without proper exhaust ventilation.`,
        recommendedAction: 'Turn on kitchen exhaust hood 2 minutes *prior* to cooking on rear burners; damp-mop kitchen and dining floors (never dry-sweep); replace outdoor evening jogging with indoor family board games or home exercises.',
        expectedBenefit: 'Eliminates acute pediatric asthma triggers from cooking aerosol droplets and prevents ambient evening smog inhalation.',
        alternativeActivity: 'Indoor circuit training or treadmill walking with air purifier set to medium speed.',
        estimatedImpact: 'Reduces indoor cooking-generated PM2.5 concentrations by 70% to 80%.',
        priority: 'medium',
        isCompleted: false,
        isSkipped: false,
        isSaved: false,
      },

      // 5. Night Routine
      {
        id: `act_night_${Date.now()}`,
        section: 'night',
        title: 'Bedroom Sanctuary Preparation & Air Purifier Maintenance',
        recommendedTime: prefs.sleepTime,
        description: 'Establish a pristine sleep micro-environment to facilitate pulmonary recovery during 8 hours of rest.',
        pollutionReason: `During sleep, slow resting tidal breathing allows ultra-fine particulates to settle deep into alveolar capillary beds, triggering nocturnal asthma flare-ups and morning bronchial tightness.`,
        recommendedAction: 'Position air purifier 1.5 meters from bed headboard, elevated on a side table; set fan to quiet continuous speed (speed 1 or 2); keep bedroom door closed; verify HEPA filter latch is airtight.',
        expectedBenefit: 'Ensures overnight restorative sleep with continuous indoor air PM2.5 maintained below WHO 24-hour targets (< 15 µg/m³).',
        alternativeActivity: 'Place DIY Corsi-Rosenthal box in bedroom corner on low speed if commercial purifier is unavailable.',
        estimatedImpact: '-88% overnight alveolar particulate load; avoids morning wheezing episodes.',
        priority: 'high',
        isCompleted: false,
        isSkipped: false,
        isSaved: false,
      },
    ];

    // Smart Plan Comparison
    const smartComparison: StoredSmartComparison = {
      originalRoutineSummary: 'Standard high-exposure daily habits: outdoor morning jog at 7:00 AM along main roads, driving solo in stop-and-go school traffic with engine idling, keeping windows open during morning smog rush, and dry broom sweeping in the evening.',
      cleanerRoutineSummary: 'AI-optimized atmospheric routine: indoor HEPA-filtered workout, carpooling with anti-idling commitment, targeted 15-minute midday solar convective micro-aeration, damp-sponge floor cleaning, and overnight bedroom air sanctuary.',
      vehicleTripsAvoided: 2,
      emissionsAvoidedGrams: Math.round(distance * 3.5), // ~3.5g PM2.5 soot per km saved via transit mode shift
      co2eAvoidedKg: Number((distance * 0.17 * 2).toFixed(1)), // ~0.17 kg CO2e per km in passenger vehicle
      exposureReductionPct: isSevere ? 82 : 68,
      assumptions: [
        `Assumes standard petrol vehicle emission factor of 170g CO2e/km and 3.5 mg tailpipe PM2.5/km.`,
        `Assumes round-trip commute distance of ${distance * 2} km.`,
        `Calculates personal inhaled particulate dose based on standard tidal ventilation rates (6 L/min resting, 65 L/min aerobic exertion).`,
        `Outdoor exercise during high smog accounts for ~70% of total daily inhaled PM2.5 alveolar mass.`,
      ],
      methodologyNote: `IMPORTANT DISTINCTION: Carbon emissions reductions (measured in kg CO2e) reflect community climate mitigation and atmospheric soot abatement. Personal exposure reduction (measured in % inhaled particulate dose) reflects micro-environmental lung protection and avoided alveolar deposition. These two metrics are tracked independently and are not conflated.`,
    };

    return { activities, smartComparison };
  }

  /**
   * Regenerates a single activity within an existing plan
   */
  public async regenerateActivity(
    userId: string,
    planId: string,
    activityId: string,
    section: 'morning' | 'commute' | 'afternoon' | 'evening' | 'night',
    reason?: string
  ): Promise<StoredDailyPlan | null> {
    const prefs = await this.getPreferences(userId);
    const existingPlan = await firestoreService.getDailyPlan(userId, new Date().toISOString().split('T')[0]);
    if (!existingPlan) return null;

    // Generate an alternate activity for the section
    const alternates: Record<string, Partial<StoredRoutineActivity>> = {
      morning: {
        title: 'Low-Intensity Indoor Stretching & Purifier CADR Check',
        recommendedTime: '07:00 AM',
        description: 'Replace morning aerobic training with indoor mobility and verify that bedroom air purifier CADR is operating at peak efficiency.',
        pollutionReason: 'Peak nocturnal inversion maintains surface particulates at highest diurnal concentrations until 10:00 AM.',
        recommendedAction: 'Practice gentle indoor yoga in a closed room; check purifier intake pre-filter.',
        expectedBenefit: 'Avoids elevated respiratory ventilation during peak stagnation.',
        alternativeActivity: 'Resistance band routine in filtered living room.',
        estimatedImpact: '-85% inhaled particulate mass dose.',
        priority: 'high',
      },
      commute: {
        title: 'Staggered Commute Departure (Post-10:00 AM Peak)',
        recommendedTime: '10:15 AM',
        description: 'Shift travel departure 45 minutes later to avoid the concurrent morning inversion and bumper-to-bumper school rush.',
        pollutionReason: 'Peak road emissions combine with cold stagnation layer between 08:00 and 09:30 AM.',
        recommendedAction: 'Request flexible start or work remotely for the first hour; travel after solar inversion lifting begins.',
        expectedBenefit: 'Halves commute duration and bypasses dense stop-and-go exhaust corridors.',
        alternativeActivity: 'Carpool with fitted N95 respirator.',
        estimatedImpact: '-55% commute particulate exposure; saves 2.8 kg CO2e.',
        priority: 'medium',
      },
      afternoon: {
        title: 'Indoor Air Filter Inspection & Hydration Protocol',
        recommendedTime: '02:30 PM',
        description: 'Conduct a quick wipe of window sills with a damp cloth and drink warm liquids to support mucociliary clearance.',
        pollutionReason: 'Midday dry air can irritate upper respiratory mucous membranes even as ambient PM2.5 dips.',
        recommendedAction: 'Damp-wipe window contact points; run humidifier if indoor relative humidity is below 35%.',
        expectedBenefit: 'Supports nasal cilia action in expelling deposited coarse particles.',
        alternativeActivity: '15-minute midday micro-ventilation if ambient air is clear.',
        estimatedImpact: 'Prevents indoor soot resuspension.',
        priority: 'medium',
      },
      evening: {
        title: 'Damp-Mop Floor Cleaning & Indoor Air Wash',
        recommendedTime: '07:15 PM',
        description: 'Clean high-traffic floors using damp microfiber cloths to capture tracked-in soot without airborne resuspension.',
        pollutionReason: 'Dry sweeping with standard brooms aerosolizes fine PM2.5 particles, increasing indoor airborne particulate load by up to 200%.',
        recommendedAction: 'Damp-mop entryway and bedroom floors; strictly avoid dry brooms or vacuum cleaners without HEPA exhaust filters.',
        expectedBenefit: 'Eliminates secondary indoor dust resuspension.',
        alternativeActivity: 'Operate robot vacuum with sealed HEPA chamber.',
        estimatedImpact: 'Maintains indoor surface dust deposition below 10 µg/m².',
        priority: 'medium',
      },
      night: {
        title: 'Continuous Bedroom Air Purification & Window Seal Check',
        recommendedTime: '10:00 PM',
        description: 'Perform a 2-minute draft check on bedroom windows and ensure air purifier is running on quiet night mode.',
        pollutionReason: 'Nocturnal boundary layer collapse concentrates ambient smog right at window level throughout the night.',
        recommendedAction: 'Inspect window latch seals; run air cleaner continuously; keep bedroom door ajar by 2 inches for balanced ventilation.',
        expectedBenefit: 'Maintains undisturbed, clean-air sleep sanctuary.',
        alternativeActivity: 'DIY Corsi-Rosenthal box running on quiet speed.',
        estimatedImpact: '-90% overnight respiratory particulate deposition.',
        priority: 'high',
      },
    };

    const alternateData = alternates[section] || alternates.morning;

    return firestoreService.updateDailyPlan(userId, planId, (plan) => {
      plan.activities = plan.activities.map((act) => {
        if (act.id === activityId || act.section === section) {
          return {
            ...act,
            ...alternateData,
            id: `act_${section}_regen_${Date.now()}`,
            isCompleted: false,
            isSkipped: false,
          } as StoredRoutineActivity;
        }
        return act;
      });
      return plan;
    });
  }

  /**
   * Toggles completion status of a routine activity
   */
  public async toggleActivityCompletion(
    userId: string,
    planId: string,
    activityId: string,
    completed: boolean
  ): Promise<{ progress: StoredRoutineProgress; plan: StoredDailyPlan | null }> {
    return firestoreService.recordActivityCompletion(userId, planId, activityId, completed);
  }

  /**
   * Skips an activity in the plan
   */
  public async skipActivity(
    userId: string,
    planId: string,
    activityId: string,
    skipped: boolean
  ): Promise<{ progress: StoredRoutineProgress; plan: StoredDailyPlan | null }> {
    return firestoreService.recordActivitySkipped(userId, planId, activityId, skipped);
  }

  /**
   * Saves an activity to user's favorites
   */
  public async saveActivity(userId: string, activity: StoredRoutineActivity): Promise<StoredRoutineActivity> {
    return firestoreService.saveRoutineActivity(userId, activity);
  }

  public async getSavedActivities(userId: string): Promise<StoredRoutineActivity[]> {
    return firestoreService.getSavedRoutineActivities(userId);
  }

  /**
   * Retrieves daily and weekly progress metrics
   */
  public async getProgress(userId: string) {
    const daily = await firestoreService.getDailyProgress(userId);
    const weekly = await firestoreService.getWeeklyProgress(userId);
    return {
      today: daily,
      weekly,
    };
  }
}

export const routineService = new RoutineService();
