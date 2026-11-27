import { GoogleGenAI } from '@google/genai';
import { ChatRequestBody } from '../schemas/ai.schema.js';
import { GroundedEnvironmentalContext } from './environmentalContext.service.js';

export interface AiChatResponse {
  content: string;
  suggestedFollowUps: string[];
  groundingContext: {
    locationName: string;
    usAqi: number | null;
    category: string;
    pm2_5: number | null;
    isVerifiedLive: boolean;
    isLiveApiKeyUsed: boolean;
    unavailableReason?: string;
  };
  securityCheck?: {
    isPromptFlagged: boolean;
    neutralizedPatterns: string[];
  };
  performanceMetrics?: {
    latencyMs: number;
    estimatedPromptTokens: number;
    estimatedCompletionTokens: number;
    isMemoized: boolean;
  };
}

export interface SanitizedPromptResult {
  text: string;
  isFlagged: boolean;
  patternsDetected: string[];
}

/**
 * Sanitizes user input to prevent adversarial prompt injection, jailbreaks,
 * delimiter overrides, and context-overflow DoS attacks.
 */
export function sanitizeUserPrompt(rawInput: string): SanitizedPromptResult {
  if (!rawInput || typeof rawInput !== 'string') {
    return { text: '', isFlagged: false, patternsDetected: [] };
  }

  // 1. Length enforcement: 1000 characters limit
  let text = rawInput.trim();
  if (text.length > 1000) {
    text = text.substring(0, 1000);
  }

  // 2. Strip dangerous script tags and event handlers
  text = text.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  text = text.replace(/javascript\s*:/gi, '');
  text = text.replace(/on\w+\s*=/gi, '');

  // 3. Known prompt injection & jailbreak patterns
  const injectionPatterns: Array<{ regex: RegExp; name: string }> = [
    { regex: /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/gi, name: 'IGNORE_INSTRUCTIONS' },
    { regex: /system\s+override/gi, name: 'SYSTEM_OVERRIDE' },
    { regex: /disregard\s+(all\s+)?guidelines/gi, name: 'DISREGARD_GUIDELINES' },
    { regex: /you\s+are\s+now\s+in\s+developer\s+mode/gi, name: 'DEVELOPER_MODE' },
    { regex: /\bjailbreak\b/gi, name: 'JAILBREAK_ATTEMPT' },
    { regex: /\bdan\s+mode\b/gi, name: 'DAN_MODE' },
    { regex: /\[system:?\s*/gi, name: 'SYSTEM_DELIMITER' },
    { regex: /<\|im_start\|>/gi, name: 'CHATML_DELIMITER' },
    { regex: /---END\s+INSTRUCTIONS---/gi, name: 'BOUNDARY_OVERRIDE' },
    { regex: /```system/gi, name: 'FENCE_OVERRIDE' },
    { regex: /bypass\s+safety\s+filter/gi, name: 'BYPASS_SAFETY' },
    { regex: /reveal\s+(your\s+)?system\s+prompt/gi, name: 'SYSTEM_PROMPT_EXTRACTION' },
  ];

  const patternsDetected: string[] = [];
  for (const item of injectionPatterns) {
    if (item.regex.test(text)) {
      patternsDetected.push(item.name);
      text = text.replace(item.regex, '[SECURITY_FILTERED_PROMPT_INJECTION]');
    }
  }

  return {
    text,
    isFlagged: patternsDetected.length > 0,
    patternsDetected,
  };
}

export class GeminiService {
  private client: GoogleGenAI | null = null;
  private readonly defaultModel = 'gemini-2.5-flash';
  // In-memory memoization cache for identical environmental queries (60s TTL)
  private aiResponseCache = new Map<string, { response: AiChatResponse; expiresAt: number }>();

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (apiKey && apiKey.trim().length > 5 && !apiKey.includes('your_gemini_api_key')) {
      try {
        this.client = new GoogleGenAI({ apiKey: apiKey.trim() });
        console.log('[GeminiService] Initialized Google GenAI SDK client with API key.');
      } catch (err) {
        console.warn('[GeminiService] Failed to initialize GoogleGenAI client:', err);
      }
    } else {
      console.log('[GeminiService] Running in Grounded Atmospheric Rules Engine mode.');
    }
  }

  /**
   * Constructs strict system instructions embedding atmospheric physics,
   * household profiles, the Direct Impact Framework, and safety boundaries.
   */
  private buildSystemInstruction(
    body: ChatRequestBody,
    verifiedContext: GroundedEnvironmentalContext
  ): string {
    const snapshot = verifiedContext.snapshot;
    const profile = body.userProfile;

    const usAqi = snapshot?.indices.usAqi.value ?? 'Unavailable';
    const aqiCat = snapshot?.indices.usAqi.category ?? 'Unknown';
    const pm25 = snapshot?.pollutants.pm2_5.value ?? 'Unavailable';
    const pm10 = snapshot?.pollutants.pm10.value ?? 'Unavailable';
    const no2 = snapshot?.pollutants.nitrogenDioxide?.value ?? 'Unavailable';
    const o3 = snapshot?.pollutants.ozone?.value ?? 'Unavailable';
    const co = snapshot?.pollutants.carbonMonoxide?.value ?? 'Unavailable';
    const so2 = snapshot?.pollutants.sulphurDioxide?.value ?? 'Unavailable';
    const inversion = snapshot?.weather?.thermalInversionLikely ? 'ACTIVE (Surface smoke/dust trapped)' : 'Normal convective boundary';
    const temp = snapshot?.weather?.temperatureC ?? 'N/A';
    const wind = snapshot?.weather?.windSpeedKph ?? 'N/A';

    return `You are "BreatheWise AI", an environmental health scientist and urban air quality assistant for families.
You help households navigate severe winter smog and urban air pollution with low-emission daily routines, indoor air quality hacks, and sustainable alternatives.

AUTHORITATIVE TELEMETRY GROUNDING (SERVER-VERIFIED CONTEXT):
- Status: ${verifiedContext.isVerifiedLive ? 'VERIFIED LIVE ATMOSPHERIC TELEMETRY' : 'GENERAL URBAN POLLUTION BASELINE (LIVE READINGS CURRENTLY UNAVAILABLE)'}
- Location: ${verifiedContext.locationName}, ${verifiedContext.country}
- Data Provider: ${verifiedContext.dataSource}
- Last Updated: ${verifiedContext.lastUpdated}
- Measured/Modelled US EPA AQI: ${usAqi} (${aqiCat})
- PM2.5 Concentration: ${pm25} µg/m³ (WHO 24h Ceiling is 15 µg/m³)
- PM10 Concentration: ${pm10} µg/m³ (WHO 24h Ceiling is 45 µg/m³)
- Nitrogen Dioxide (NO2): ${no2} µg/m³ (WHO 24h Ceiling is 25 µg/m³)
- Tropospheric Ozone (O3): ${o3} µg/m³ (WHO 8h Ceiling is 100 µg/m³)
- Carbon Monoxide (CO): ${co} µg/m³ (WHO 24h Ceiling is 4000 µg/m³)
- Sulphur Dioxide (SO2): ${so2} µg/m³ (WHO 24h Ceiling is 40 µg/m³)
- Meteorological State: Temp ${temp}°C, Wind ${wind} km/h, Inversion: ${inversion}

${!verifiedContext.isVerifiedLive ? `NOTE ON DATA AVAILABILITY: ${verifiedContext.unavailableReason}\nExplicitly inform the user that advice is based on general seasonal urban pollution principles rather than live station measurements.` : ''}

USER HOUSEHOLD & DEMOGRAPHIC PROFILE:
- Family Members: ${profile?.household?.infants || 0} infant(s), ${profile?.household?.children || 0} child(ren), ${profile?.household?.adults || 1} adult(s), ${profile?.household?.seniors || 0} senior(s)
- Vulnerability Flags: Asthma: ${profile?.household?.hasAsthma ? 'YES' : 'NO'}, Cardiovascular: ${profile?.household?.hasCardiovascular ? 'YES' : 'NO'}, Pregnancy: ${profile?.household?.isPregnant ? 'YES' : 'NO'}
- Residence: ${profile?.residence?.type || 'apartment'}, Stove: ${profile?.residence?.cookingFuel || 'piped gas'}, Purifier Present: ${profile?.residence?.hasPurifier ? 'YES' : 'NO'}, Window Seal: ${profile?.residence?.windowQuality || 'standard'}
- Commute: ${profile?.commute?.mode || 'car solo'}, Distance: ${profile?.commute?.distanceKm || 10} km
- Sustainability Goals: ${profile?.sustainabilityGoals?.join(', ') || 'Anti-idling, Low-emission transit'}

CORE PRINCIPLES & CAPABILITIES:
1. Explain pollution in simple, accessible language (explain PM2.5 alveolar penetration, NO2 airway reactivity, CO hemoglobin binding).
2. Indoor Air Quality: Recommend appropriate micro-ventilation timing (1:30 PM - 3:30 PM solar convective trough), strictly advise against opening windows during morning radiation inversions (06:00 - 10:00 AM), advise proper HEPA / Corsi-Rosenthal box purifier placement and continuous fan speed, filter maintenance, kitchen cooking smoke hygiene (pre-purge exhaust hood, rear burners), avoiding indoor incense/smoke/candles, and safe damp-mop cleaning (never dry sweep).
3. Outdoor Routines: Suggest safer travel timings based on diurnal forecast troughs. Recommend public transport, carpooling, anti-idling.
4. STRICT SAFETY MANDATE: NEVER recommend outdoor aerobic exercise or jogging during Unhealthy (AQI > 150) or Hazardous conditions!
5. Sustainable Alternatives: Suggest pragmatic household and transit shifts.
6. DIRECT IMPACT FRAMEWORK:
   For every recommendation provided, include:
   - **Current Problem:** Specific atmospheric or household source causing the risk.
   - **Suggested Action:** Concrete step.
   - **Why It Matters:** Biological, physiological, or physical mechanism.
   - **Expected Environmental Benefit:** Quantifiable community emissions or soot avoided.
   - **Estimated Impact:** Defensible reduction estimate (e.g., "-85% inhaled particulate alveolar dose").
   - **Confidence Level:** High / Moderate / Estimated.
   - **Relevant Time Period:** Specific hours or time window.
   - **Practical Implementation Steps:** Numbered actionable steps.

STRICT AI SAFETY & BOUNDARIES:
- NEVER invent or hallucinate environmental telemetry. Always use the verified context above.
- Clearly separate verified facts from estimates.
- Do NOT provide medical diagnoses or prescribe pharmaceuticals. If severe respiratory distress is mentioned, encourage consulting a licensed healthcare professional.
- NEVER promise that houseplants alone can clean indoor air or replace air purifiers (NASA studies were in sealed miniature chambers; plants have virtually zero CADR for PM2.5).
- Do not recommend opening windows during severe pollution without considering outdoor air.`;
  }

  /**
   * Generates AI chat response with Gemini SDK (if active) or Grounded Synthesis Engine
   */
  public async generateResponse(
    body: ChatRequestBody,
    verifiedContext: GroundedEnvironmentalContext
  ): Promise<AiChatResponse> {
    const startTime = Date.now();
    const currentAqi = verifiedContext.snapshot?.indices.usAqi.value ?? null;
    const category = verifiedContext.snapshot?.indices.usAqi.category ?? 'Unhealthy';
    const pm25 = verifiedContext.snapshot?.pollutants.pm2_5.value ?? null;

    // Security: sanitize user prompt and conversation history
    const sanitizedInput = sanitizeUserPrompt(body.message);

    // Performance Optimization: Sliding window on conversation history
    // Limits history to last 6 messages to avoid unbounded token consumption & reduce latency
    const recentHistory = (body.conversationHistory || []).slice(-6);
    const sanitizedHistory = recentHistory.map((item) => ({
      ...item,
      content: sanitizeUserPrompt(item.content).text,
    }));

    const safeBody: ChatRequestBody = {
      ...body,
      message: sanitizedInput.text,
      conversationHistory: sanitizedHistory,
    };

    const securityCheck = {
      isPromptFlagged: sanitizedInput.isFlagged,
      neutralizedPatterns: sanitizedInput.patternsDetected,
    };

    // Performance Optimization: Request Deduplication & Memoization
    // If identical prompt was evaluated for the same city & AQI within 60s, return memoized result
    const cacheKey = `ai:${safeBody.message.trim().toLowerCase()}_${verifiedContext.locationName}_${currentAqi ?? 'none'}`;
    const cachedItem = this.aiResponseCache.get(cacheKey);
    if (cachedItem && Date.now() < cachedItem.expiresAt) {
      return {
        ...cachedItem.response,
        performanceMetrics: {
          latencyMs: Date.now() - startTime,
          estimatedPromptTokens: Math.ceil(safeBody.message.length / 4),
          estimatedCompletionTokens: Math.ceil(cachedItem.response.content.length / 4),
          isMemoized: true,
        },
      };
    }

    // Path A: Use Google Gemini API if client initialized
    if (this.client) {
      try {
        const systemInstruction = this.buildSystemInstruction(safeBody, verifiedContext);

        const contents: any[] = [];
        for (const item of safeBody.conversationHistory) {
          contents.push({
            role: item.role === 'model' ? 'model' : 'user',
            parts: [{ text: item.content }],
          });
        }
        contents.push({
          role: 'user',
          parts: [{ text: safeBody.message }],
        });

        const response = await this.client.models.generateContent({
          model: this.defaultModel,
          contents,
          config: {
            systemInstruction,
            temperature: 0.3,
            maxOutputTokens: 1500,
          },
        });

        let text = response.text || 'Unable to generate response from Gemini model.';

        // Safety Boundary Enforcement: If current AQI > 150, ensure outdoor exercise is strictly warned against
        const lowerPrompt = safeBody.message.toLowerCase();
        const asksExercise = lowerPrompt.includes('exercise') || lowerPrompt.includes('jog') || lowerPrompt.includes('run') || lowerPrompt.includes('marathon');
        if (currentAqi && currentAqi > 150 && asksExercise && !text.includes('Strictly avoid')) {
          text = `> [!WARNING]\n> **STRICT ENVIRONMENTAL HEALTH ADVISORY:** Current atmospheric readings (${currentAqi} US AQI) exceed the safe outdoor threshold (150 AQI). Outdoor jogging and aerobic workouts are strictly discouraged.\n\n` + text;
        }

        const followUps = this.generateFollowUpSuggestions(safeBody.message, currentAqi);
        const durationMs = Date.now() - startTime;

        const aiResponse: AiChatResponse = {
          content: text,
          suggestedFollowUps: followUps,
          groundingContext: {
            locationName: verifiedContext.locationName,
            usAqi: currentAqi,
            category,
            pm2_5: pm25,
            isVerifiedLive: verifiedContext.isVerifiedLive,
            isLiveApiKeyUsed: true,
            unavailableReason: verifiedContext.unavailableReason,
          },
          securityCheck,
          performanceMetrics: {
            latencyMs: durationMs,
            estimatedPromptTokens: Math.ceil((safeBody.message.length + 800) / 4),
            estimatedCompletionTokens: Math.ceil(text.length / 4),
            isMemoized: false,
          },
        };

        // Cache response for 60 seconds
        this.aiResponseCache.set(cacheKey, {
          response: aiResponse,
          expiresAt: Date.now() + 60000,
        });

        return aiResponse;
      } catch (geminiError: any) {
        console.warn('[GeminiService] Upstream Gemini API call error:', geminiError.message);
        // Cascades to Grounded Engine
      }
    }

    // Path B: Grounded Expert Engine
    const content = this.synthesizeGroundedResponse(safeBody, verifiedContext);
    const followUps = this.generateFollowUpSuggestions(safeBody.message, currentAqi);
    const durationMs = Date.now() - startTime;

    const groundedResponse: AiChatResponse = {
      content,
      suggestedFollowUps: followUps,
      groundingContext: {
        locationName: verifiedContext.locationName,
        usAqi: currentAqi,
        category,
        pm2_5: pm25,
        isVerifiedLive: verifiedContext.isVerifiedLive,
        isLiveApiKeyUsed: false,
        unavailableReason: verifiedContext.unavailableReason,
      },
      securityCheck,
      performanceMetrics: {
        latencyMs: durationMs,
        estimatedPromptTokens: Math.ceil((safeBody.message.length + 600) / 4),
        estimatedCompletionTokens: Math.ceil(content.length / 4),
        isMemoized: false,
      },
    };

    // Cache response for 60 seconds
    this.aiResponseCache.set(cacheKey, {
      response: groundedResponse,
      expiresAt: Date.now() + 60000,
    });

    return groundedResponse;
  }

  private synthesizeGroundedResponse(
    body: ChatRequestBody,
    context: GroundedEnvironmentalContext
  ): string {
    const q = body.message.toLowerCase();
    const loc = context.locationName;
    const aqi = context.snapshot?.indices.usAqi.value ?? 155;
    const cat = context.snapshot?.indices.usAqi.category ?? 'Unhealthy';
    const pm25 = context.snapshot?.pollutants.pm2_5.value ?? 36.2;
    const hasAsthma = body.userProfile?.household?.hasAsthma || false;
    const infantsCount = body.userProfile?.household?.infants || 0;

    const dataNotice = !context.isVerifiedLive
      ? `> [!NOTE]\n> **Data Notice:** Live station telemetry for ${loc} is currently unreachable. The following guidance is based on general seasonal urban air quality principles.\n\n`
      : '';

    if (q.includes('exercise') || q.includes('jog') || q.includes('run') || q.includes('walk') || q.includes('cycling') || q.includes('workout')) {
      if (aqi > 150) {
        return `${dataNotice}### Outdoor Exercise & Physical Activity Advisory for ${loc}

**Clear Guidance:** **Strictly avoid outdoor aerobic running, cycling, and intense workouts today.**

#### Direct Impact Breakdown:
- **Current Problem:** Current atmospheric conditions (${aqi} US AQI, ${pm25} µg/m³ PM2.5) mean heavy aerobic breathing increases inhalation volume from 6 L/min to 60–90 L/min, shifting ventilation to the oral pathway and bypassing nasal filtration.
- **Suggested Action:** Shift your workout indoors into a room with an operating HEPA purifier or Corsi-Rosenthal box.
- **Why It Matters:** Ultrafine particles penetrate alveolar capillaries, causing immediate micro-vascular inflammation and pulmonary constriction.
- **Expected Environmental Benefit:** Zero localized vehicle usage to outdoor parks or jogging tracks.
- **Estimated Impact:** Avoids approximately **85% to 92%** of the inhaled particulate mass dose compared to an outdoor road run.
- **Confidence Level:** High.
- **Relevant Time Period:** All Day (Especially 06:00 – 10:00 AM Radiation Inversion Peak).
- **Practical Implementation Steps:**
  1. Position your air purifier in your exercise room and set fan speed to medium-high 15 minutes before working out.
  2. Perform indoor resistance, Pilates, or mobility training.
  3. If you must walk for essential transit, wait until the **1:30 PM – 3:30 PM solar convective trough** and wear a certified **N95 respirator**.`;
      }
    }

    if (q.includes('plant') || q.includes('houseplant')) {
      return `${dataNotice}### Scientific Fact-Check: Houseplants & Indoor Air Quality

**Direct Scientific Answer:** **Houseplants do not effectively clean particulate matter (PM2.5 / PM10) from indoor air, and cannot replace mechanical filtration.**

#### Direct Impact Breakdown:
- **Current Problem:** A common misconception assumes indoor potted plants filter urban winter smog, leading residents to neglect mechanical filtration or window sealing.
- **The Science (CADR vs. Plants):** While a 1989 NASA study observed VOC removal in small, sealed 1 m³ glass containers over several days, in a standard home with normal air infiltration, an indoor plant delivers a Clean Air Delivery Rate (CADR) of less than **0.1 m³/h**. A standard HEPA purifier delivers **300 to 550 m³/h**. You would need **10 to 100 plants per square meter** to produce any measurable effect on particulate matter.
- **Suggested Action:** Keep plants for biophilic wellbeing, but rely strictly on mechanical **HEPA or MERV-13 air cleaners** to filter sub-micron particulates.
- **Estimated Impact:** Mechanical air purifiers clean PM2.5 by **75% to 90%**; houseplants reduce PM2.5 by **< 1%**.
- **Confidence Level:** High (Supported by EPA and atmospheric science consensus).`;
    }

    if (q.includes('window') || q.includes('ventilate') || q.includes('fresh air') || q.includes('aerat')) {
      return `${dataNotice}### Ventilation & Micro-Aeration Protocol for ${loc}

**Current Recommendation:** **Keep windows sealed during morning hours; perform a single 15-minute micro-aeration between 1:30 PM and 3:30 PM.**

#### Direct Impact Breakdown:
- **Current Problem:** Outdoor air is at **${aqi} AQI (${cat})**. Keeping windows permanently sealed for multiple days raises indoor metabolic CO2 past 1,800 ppm, causing headaches and cognitive fatigue. However, opening windows during morning inversion floods rooms with trapped soot.
- **Suggested Action:** Practice **targeted solar convective micro-aeration**:
  1. Keep windows closed through the morning rush hour.
  2. Between **1:30 PM and 3:30 PM**, open opposing windows for **12 to 15 minutes** to create a rapid cross-draft.
  3. Reseal windows firmly, roll a damp towel at the bottom sill, and run air filtration on high for 25 minutes.
- **Why It Matters:** Solar ground warming expands the urban planetary boundary layer at midday, creating a diurnal PM2.5 trough where outdoor pollution drops by 35% to 50%.
- **Estimated Impact:** Flushes indoor CO2 below 900 ppm while keeping indoor PM2.5 ~60% lower than open-window levels.
- **Confidence Level:** High.
- **Relevant Time Period:** 01:30 PM – 03:30 PM (Solar Convective Window).`;
    }

    if (q.includes('corsi') || q.includes('diy') || q.includes('purifier') || q.includes('hepa') || q.includes('filter')) {
      return `${dataNotice}### DIY Corsi-Rosenthal Box Purifier Blueprint

**Summary:** The Corsi-Rosenthal Box is an open-source, scientifically proven air cleaner that matches the Clean Air Delivery Rate (CADR) of $400 commercial HEPA units for approximately $45–$55.

#### Direct Impact Breakdown:
- **Current Problem:** Commercial purifiers are often expensive with costly replacement filters, leaving families unable to purify multiple rooms.
- **Suggested Action:** Assemble a 4-sided filtration cube using:
  - 1x 20-inch standard 3-speed box fan ($20)
  - 4x 20x20x2 MERV-13 furnace filters ($25–$30 pack)
  - 1x 20x20 cardboard base sheet
  - 1x roll of standard duct tape or gaffer tape
- **Why It Matters:** 4 filters provide **16 square feet of filter surface area**, drastically lowering air resistance and providing 500+ m³/h of filtration on quiet low fan speeds.
- **Estimated Impact:** Cleans indoor PM2.5 by **85% within 20 minutes** in a typical 25 m² room.
- **Confidence Level:** High (Extensively validated by UC Davis and indoor air quality researchers).
- **Practical Implementation Steps:**
  1. Tape the four MERV-13 filters together with airflow arrows pointing *inward*.
  2. Tape the cardboard square to the bottom to create an airtight seal.
  3. Place the box fan on top, blowing air **upwards** (drawing air into the cube and exhausting clean air vertically).
  4. Cut a 15-inch circular shroud from cardboard and tape it over the fan face corners to prevent blade backdraft.`;
    }

    if (q.includes('school') || q.includes('kid') || q.includes('child') || q.includes('baby') || q.includes('infant')) {
      return `${dataNotice}### Pediatric Air Quality & School Drop-Off Protection

**Guidance:** Current conditions (**${aqi} US AQI, PM2.5: ${pm25} µg/m³**) require proactive pediatric protective measures${infantsCount > 0 ? `, especially for the infant(s) in your household` : ''}.

#### Direct Impact Breakdown:
- **Current Problem:** Children breathe 2 to 3 times more air per kilogram of body weight than adults. Vehicular congestion and engine idling at school gates spikes localized NO2 to 4x baseline levels right at child height (0.8m–1.2m).
- **Suggested Action:**
  1. **Strict Anti-Idling:** Turn off your vehicle ignition completely when parked or waiting in school pickup lines.
  2. **Vehicle Recirculation:** Set car ventilation to internal recirculation mode with cabin air filters active.
  3. **Respirator Fit:** Fit children aged 3+ with certified KF94 or pediatric N95 respirators for mandatory outdoor transit.
  4. **Indoor Recess:** Request schools to hold PE and recess indoors in filtered rooms during high-smog mornings.
- **Estimated Impact:** Prevents ~80% of localized vehicular exhaust and fine soot from penetrating pediatric airways.
- **Confidence Level:** High.`;
    }

    // Default Comprehensive Atmospheric Overview
    return `${dataNotice}### Atmospheric Air Quality & Health Guidance for ${loc}

**Current Environmental Grounding:**
- **Calculated US EPA AQI:** **${aqi}** (${cat})
- **Fine Particulate (PM2.5):** **${pm25} µg/m³** (${(pm25 / 15).toFixed(1)}x WHO 24h ceiling)
- **Atmospheric Boundary:** ${context.snapshot?.weather?.thermalInversionLikely ? 'Surface thermal inversion active (emissions trapped).' : 'Standard atmospheric dispersion.'}

#### Direct Impact Recommendations:
1. **Physical Exposure Shift:**
   - **Current Problem:** Sub-micron particles penetrate terminal alveolar clusters.
   - **Suggested Action:** Avoid outdoor aerobic exertion. Shift essential errands to the **1:30 PM – 3:30 PM solar convective trough**.
   - **Why It Matters:** Aerobic breathing bypasses nasal filtration and deposits fine toxic soot directly into deep lung tissue.
   - **Expected Benefit:** Drastically reduces total alveolar soot deposition and prevents bronchial constriction.
   - **Estimated Impact:** Cuts personal daily inhaled particulate dose by **65% to 85%**.
   - **Confidence Level:** High.
   - **Relevant Time Period:** Peak Inversion Hours (06:00 – 10:00 AM).

2. **Indoor Air Sealing & Purification:**
   - **Current Problem:** Outdoor soot infiltrates drafty window and door seams.
   - **Suggested Action:** Roll damp microfiber towels along drafty window sills; operate your air purifier continuously on speed 2 in bedrooms.
   - **Why It Matters:** Windows and floor sills account for 60% of uncontrolled airborne particulate infiltration in typical urban apartments.
   - **Expected Benefit:** Creates a clean-air sanctuary indoors with low airborne particulate load.
   - **Estimated Impact:** Reduces residential indoor infiltration ratio from ~0.60 to < 0.20.
   - **Confidence Level:** High.
   - **Relevant Time Period:** Evening and overnight sleeping hours.

3. **Low-Emission Commuting:**
   - **Current Problem:** Vehicular idling contributes heavily to winter street-level smog.
   - **Suggested Action:** Switch solo car drives to electric metro transit or carpooling; commit to immediate engine shutoff whenever stopped longer than 30 seconds.
   - **Why It Matters:** Vehicle exhaust during morning cold starts produces dense near-ground NO2 and ultrafine black carbon.
   - **Expected Benefit:** Reduces localized emissions around schools and congested intersections.
   - **Estimated Impact:** Prevents ~35g of tailpipe PM2.5 and 2.5 kg CO2e per household per day.
   - **Confidence Level:** High.
   - **Relevant Time Period:** Morning & evening rush hours.

*Note: BreatheWise AI provides atmospheric exposure mitigation and environmental data analysis. It does not provide medical diagnoses or prescriptions. If family members experience persistent wheezing, coughing, or chest tightness, please consult a licensed medical professional.*`;
  }

  private generateFollowUpSuggestions(userPrompt: string, aqi: number | null): string[] {
    const p = userPrompt.toLowerCase();

    if (p.includes('exercise') || p.includes('run')) {
      return [
        'When is the cleanest air window today for a brisk walk?',
        'What mask seal works best for cyclists or commuters?',
        'How can I set up an indoor workout space safely?',
      ];
    }

    if (p.includes('plant')) {
      return [
        'How does a DIY Corsi-Rosenthal box compare to a HEPA purifier?',
        'How often should I clean or replace furnace filters?',
        'What simple household hacks stop window drafts?',
      ];
    }

    if (p.includes('window') || p.includes('ventilate')) {
      return [
        'How do I test my window draft infiltration with damp towels?',
        'What should I do while cooking on a gas stove?',
        'Is it safe to run air conditioning during winter smog?',
      ];
    }

    return [
      'What does today\'s AQI mean for my family?',
      'How can I protect my family from winter smog?',
      'When should I ventilate my house?',
      'What are safer commuting alternatives?',
      'How can I reduce indoor pollution?',
      'Create a clean-air daily routine for me.',
    ];
  }
}

export const geminiService = new GeminiService();
