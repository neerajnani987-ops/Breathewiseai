# BreatheWise AI — API Documentation & Contract Specification

> **Base URL:** `/api/v1`  
> **Protocol:** HTTPS  
> **Content-Type:** `application/json`  
> **Authentication:** Standard HTTP Bearer Token (`Authorization: Bearer <firebase_id_token>`)  

---

## 1. Global Standards & Error Envelope

All responses adhere to a consistent JSON envelope to guarantee predictable client-side consumption.

### Success Envelope
```json
{
  "success": true,
  "data": { ... },
  "metadata": {
    "timestamp": "2026-11-24T12:00:00.000Z",
    "requestId": "req_abc123"
  }
}
```

### Error Envelope
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid latitude coordinate supplied.",
    "details": [
      {
        "field": "latitude",
        "issue": "Expected number between -90 and 90, received 105.4"
      }
    ]
  },
  "metadata": {
    "timestamp": "2026-11-24T12:00:00.000Z",
    "requestId": "req_err456"
  }
}
```

### Standard HTTP Status Codes
- `200 OK`: Request succeeded.
- `201 Created`: Resource successfully created.
- `400 Bad Request`: Input validation failed (Zod schema rejection).
- `401 Unauthorized`: Missing, expired, or invalid Firebase ID token.
- `403 Forbidden`: Authenticated user lacks permission to access target resource.
- `404 Not Found`: Target entity does not exist.
- `429 Too Many Requests`: Rate limit exceeded.
- `500 Internal Server Error`: Unhandled server exception.
- `502 Bad Gateway`: External upstream API failure (Open-Meteo or Gemini API).

---

## 2. Authentication & Authorization

Protected endpoints require a valid Firebase ID token in the `Authorization` header:
```http
Authorization: Bearer eyJhbGciOiJSUzI1NiIsImtpZCI...
```
The server verifies the token against the Firebase Admin SDK, extracts `uid`, `email`, and `email_verified`, and injects them into `req.user`.

Public endpoints that do not require authentication:
- `GET /api/v1/health`
- `GET /api/v1/aqi/current`
- `GET /api/v1/aqi/forecast`
- `GET /api/v1/aqi/search-location`
- `GET /api/v1/community/stats`
- `GET /api/v1/indoor/hacks`

---

## 3. Endpoints Catalog

### 3.1 Health & Diagnostics
#### `GET /api/v1/health`
Checks server uptime and connectivity to third-party services.
- **Access:** Public
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "uptimeSeconds": 14205,
    "services": {
      "openMeteo": "reachable",
      "geminiApi": "configured",
      "firestore": "connected"
    },
    "version": "1.0.0"
  }
}
```

---

### 3.2 Air Quality Telemetry & Forecast (Open-Meteo Grounding)

#### `GET /api/v1/aqi/current`
Fetches real-time grounded air quality and pollutant telemetry for given coordinates.
- **Access:** Public
- **Query Parameters:**
  | Param | Type | Required | Description | Example |
  | :--- | :--- | :--- | :--- | :--- |
  | `latitude` | `number` | Yes | WGS84 Latitude ($-90$ to $90$) | `28.6139` |
  | `longitude` | `number` | Yes | WGS84 Longitude ($-180$ to $180$) | `77.2090` |
  | `city` | `string` | No | Optional human-readable city label | `New Delhi` |

- **Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "location": {
      "latitude": 28.61,
      "longitude": 77.21,
      "city": "New Delhi",
      "timezone": "Asia/Kolkata"
    },
    "current": {
      "timestamp": "2026-11-24T12:00:00+05:30",
      "usAqi": 348,
      "europeanAqi": 95,
      "category": "Hazardous",
      "primaryPollutant": "pm2_5",
      "pollutants": {
        "pm2_5": { "value": 298.4, "unit": "µg/m³" },
        "pm10": { "value": 412.1, "unit": "µg/m³" },
        "nitrogenDioxide": { "value": 78.2, "unit": "µg/m³" },
        "sulphurDioxide": { "value": 18.5, "unit": "µg/m³" },
        "ozone": { "value": 32.1, "unit": "µg/m³" },
        "carbonMonoxide": { "value": 2150.0, "unit": "µg/m³" }
      },
      "weather": {
        "temperatureC": 18.2,
        "relativeHumidity": 76,
        "windSpeedKph": 4.5,
        "thermalInversionLikely": true
      }
    },
    "healthAdvisory": {
      "general": "Everyone should avoid all outdoor physical exertion.",
      "vulnerable": "Infants, asthmatics and elderly must remain inside with air purification activated.",
      "maskRecommended": "N95/FFP2 tightly fitted required for mandatory outdoor transit."
    }
  }
}
```

#### `GET /api/v1/aqi/forecast`
Fetches 24-hour diurnal forecast curves and identifies optimal and hazardous windows.
- **Access:** Public
- **Query Parameters:** `latitude` (req), `longitude` (req), `hours` (opt, default: 24, max: 72)
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "summary": {
      "peakHazardWindow": {
        "start": "06:00",
        "end": "10:00",
        "reason": "Severe morning radiation thermal inversion trapping nocturnal vehicular & biomass emissions."
      },
      "bestAirWindow": {
        "start": "13:30",
        "end": "15:30",
        "reason": "Solar boundary layer mixing increases wind dispersion, yielding temporary PM2.5 trough."
      }
    },
    "hourly": [
      {
        "time": "2026-11-24T06:00:00+05:30",
        "usAqi": 385,
        "pm2_5": 335.2,
        "pm10": 460.0,
        "no2": 95.0,
        "isPeakSmog": true
      },
      {
        "time": "2026-11-24T14:00:00+05:30",
        "usAqi": 185,
        "pm2_5": 121.0,
        "pm10": 210.0,
        "no2": 42.0,
        "isPeakSmog": false
      }
    ]
  }
}
```

#### `GET /api/v1/aqi/search-location`
Geocoding search to resolve cities, neighborhoods, and postal coordinates.
- **Access:** Public
- **Query Parameters:** `query` (string, min 2 chars)
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "results": [
      {
        "name": "New Delhi",
        "admin1": "Delhi",
        "country": "India",
        "latitude": 28.6139,
        "longitude": 77.2090
      },
      {
        "name": "Salt Lake City",
        "admin1": "Utah",
        "country": "United States",
        "latitude": 40.7608,
        "longitude": -111.8910
      }
    ]
  }
}
```

---

### 3.3 Low-Emission Daily Routines (AI Grounded)

#### `POST /api/v1/routines/generate`
Generates a grounded daily routine tailored to real-time air quality and user lifestyle.
- **Access:** Protected (`Bearer <token>`)
- **Request Body:**
```json
{
  "latitude": 28.6139,
  "longitude": 77.2090,
  "cityName": "New Delhi",
  "lifestyle": {
    "commuteSchedule": "08:30 - 18:00",
    "commuteType": "car_solo",
    "commuteDistanceKm": 14.5,
    "hasSchoolRun": true,
    "exercisePreference": "morning_jog",
    "workStyle": "hybrid_office"
  },
  "householdOverride": {
    "infantsCount": 1,
    "hasAsthmatic": true
  }
}
```
- **Response `201 Created`:**
```json
{
  "success": true,
  "data": {
    "id": "rtn_delhi_20261124_001",
    "date": "2026-11-24",
    "environmentalSnapshot": {
      "currentAqi": 348,
      "peakSmogWindow": "06:00 - 10:00",
      "bestAirWindow": "13:30 - 15:30"
    },
    "tasks": [
      {
        "id": "task_1",
        "timeSlot": "06:30 - 07:30",
        "activityType": "exercise",
        "title": "Shift Morning Jog to Indoor Resistance & Mobility",
        "originalBehavior": "Outdoor 5km morning run at 6:45 AM",
        "sustainableAlternative": "Indoor living room circuit workout with HEPA purifier in room",
        "healthImpactReasoning": "Thermal inversion traps 298 µg/m³ of PM2.5; high ventilation breathing during a run deposits up to 450 µg of particulate deep into bronchioles. Shifting indoors avoids 91% of inhaled particulate mass.",
        "communityImpactReasoning": "Zero ambient exposure and zero vehicle usage.",
        "pm25ExposureAvoidedPct": 91,
        "emissionsAvoidedGrams": 0,
        "isCompleted": false
      },
      {
        "id": "task_2",
        "timeSlot": "08:15 - 08:50",
        "activityType": "school_run",
        "title": "Anti-Idling School Drop-off / Carpool Staging",
        "originalBehavior": "Solo car drive with 15-minute engine idle in school pickup zone",
        "sustainableAlternative": "Coordinated 3-family neighborhood carpool; strictly switch off ignition while waiting",
        "healthImpactReasoning": "Vehicular exhaust idling at children's breathing height (0.8m - 1.2m) spikes localized NO2 past 250 µg/m³.",
        "communityImpactReasoning": "Cuts 1.8 kg CO2e and 38g PM2.5 per vehicle cluster.",
        "pm25ExposureAvoidedPct": 45,
        "emissionsAvoidedGrams": 38.0,
        "isCompleted": false
      },
      {
        "id": "task_3",
        "timeSlot": "13:30 - 14:15",
        "activityType": "ventilation",
        "title": "Micro-Aerate Living Quarters During Smog Diurnal Low",
        "originalBehavior": "Keeping windows permanently cracked all day",
        "sustainableAlternative": "Perform 20-minute rapid cross-ventilation during peak solar boundary layer mixing, then reseal and run air filtration",
        "healthImpactReasoning": "Flushes indoor CO2 and VOCs while outdoor PM2.5 is at its lowest daily level (120 µg/m³ vs 350 µg/m³).",
        "communityImpactReasoning": "Optimizes HVAC fan efficiency.",
        "pm25ExposureAvoidedPct": 35,
        "emissionsAvoidedGrams": 5.0,
        "isCompleted": false
      }
    ],
    "aggregateImpact": {
      "totalPersonalRiskReductionPct": 68.5,
      "totalEmissionsAvoidedGrams": 43.0,
      "totalCo2SavedKg": 2.4
    }
  }
}
```

#### `PATCH /api/v1/routines/:routineId/tasks/:taskId`
Marks a task as completed or uncompleted, dynamically updating the user's daily progress and impact tally.
- **Access:** Protected (`Bearer <token>`)
- **Request Body:**
```json
{
  "isCompleted": true
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "taskId": "task_2",
    "isCompleted": true,
    "completedAt": "2026-11-24T08:55:00.000Z",
    "updatedRoutineImpact": {
      "completedCount": 2,
      "totalCount": 4,
      "verifiedRiskReductionPct": 45.0,
      "verifiedEmissionsAvoidedGrams": 38.0
    }
  }
}
```

---

### 3.4 Indoor Air Quality Hacks & Audit Wizard

#### `POST /api/v1/indoor/audit`
Analyzes a home or room profile and returns scientific indoor air quality hacks.
- **Access:** Protected (`Bearer <token>`)
- **Request Body:**
```json
{
  "roomName": "Master Bedroom",
  "roomAreaSqM": 22.5,
  "windowStatus": "drafty_single_pane",
  "hasPurifier": false,
  "cookingFuel": "piped_gas",
  "hasExhaustFan": true,
  "hasIndoorPlants": true
}
```
- **Response `201 Created`:**
```json
{
  "success": true,
  "data": {
    "auditId": "adt_98231",
    "estimatedIndoorAqi": 182,
    "outdoorAqi": 348,
    "infiltrationRatio": 0.52,
    "riskLevel": "High",
    "tailoredHacks": [
      {
        "hackId": "corsi_rosenthal_diy",
        "title": "Build a Low-Cost Corsi-Rosenthal Cube",
        "difficulty": "Easy",
        "estimatedCostUsd": 45,
        "cadrRating": "High (500+ m³/h)",
        "summary": "Assemble 4 MERV-13 furnace filters with a 20-inch box fan and duct tape. Cleans indoor PM2.5 by 85% at a fraction of commercial purifier costs.",
        "steps": [
          "Form a 4-sided cube using four 20x20x2 MERV-13 filters with airflow arrows pointing inward.",
          "Tape seams airtight using duct tape or gaffer tape.",
          "Seal the bottom with a 20x20 cardboard sheet.",
          "Place the 20-inch box fan on top facing upward (blowing air out) and tape securely.",
          "Cut a 15-inch circular shroud from cardboard and place over the fan face to eliminate corner backdraft."
        ]
      },
      {
        "hackId": "weatherstrip_damp_seal",
        "title": "Apply Wet-Towel / Weatherstrip Window Sealing",
        "difficulty": "Immediate",
        "estimatedCostUsd": 2,
        "summary": "Roll damp micro-fiber towels along window bottom sills and apply removable silicone foam tape to vertical jambs.",
        "steps": [
          "Clean sills of dust using a damp cloth.",
          "Press foam weatherstripping tape into sash grooves.",
          "Position a rolled damp towel at the meeting rail crack to catch submicron dust."
        ]
      }
    ]
  }
}
```

#### `GET /api/v1/indoor/hacks`
Retrieves a curated catalog of verified DIY indoor air quality guides.
- **Access:** Public

---

### 3.5 Community Impact & Pledges

#### `POST /api/v1/community/pledge`
Submits a user pledge to take collective low-emission actions.
- **Access:** Protected (`Bearer <token>`)
- **Request Body:**
```json
{
  "category": "carpool_transit",
  "title": "Shift 3 weekly solo car commutes to metro and carpooling",
  "estimatedWeeklyKmReduced": 42.0
}
```
- **Response `201 Created`:**
```json
{
  "success": true,
  "data": {
    "pledgeId": "plg_007",
    "userId": "usr_9918",
    "projectedMonthlySavings": {
      "co2eKg": 32.4,
      "pm25Grams": 420.0
    },
    "createdAt": "2026-11-24T12:00:00.000Z"
  }
}
```

#### `GET /api/v1/community/stats`
Fetches real-time community-wide aggregate statistics of emissions avoided.
- **Access:** Public
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "totalMembersEngaged": 4820,
    "activePledges": 6140,
    "totalPm25AbatedKg": 218.4,
    "totalCo2SavedMetricTons": 14.8,
    "totalHoursPeakExposureShifted": 12450
  }
}
```

---

### 3.6 Interactive AI Air Quality Advisor

#### `POST /api/v1/ai/chat`
Context-grounded assistant for answering complex, situation-specific air quality questions.
- **Access:** Protected (`Bearer <token>`)
- **Request Body:**
```json
{
  "message": "My 4-year-old child has outdoor sports practice scheduled at 4:30 PM. AQI is currently 280. Should I send them?",
  "currentLocation": {
    "latitude": 28.6139,
    "longitude": 77.2090,
    "city": "New Delhi"
  },
  "conversationHistory": [
    {
      "role": "user",
      "content": "Hi, what is the air like today?"
    },
    {
      "role": "model",
      "content": "Today New Delhi is experiencing severe winter stagnation with US AQI at 348 (Hazardous). PM2.5 levels are 298 µg/m³."
    }
  ]
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "response": "Under current conditions (AQI 280-348, PM2.5 > 250 µg/m³), **children should strictly not engage in outdoor sports or strenuous exercise**. \n\n### Scientific Rationale:\n1. **High Ventilation Rate:** During aerobic activity, a 4-year-old breathes up to 3 times more air per kilogram of body weight than an adult.\n2. **Alveolar Deposition:** Fine PM2.5 particulates bypass nasal cilia and penetrate directly into developing pulmonary tissue, causing acute bronchial constriction and inflammatory systemic spikes.\n3. **Afternoon Inversion Window:** While 4:30 PM has slightly better solar dispersion than early morning, absolute particulate load remains far above the WHO 24-hour safety ceiling (15 µg/m³).\n\n### Actionable Recommendation:\n- Request the school/coach to hold indoor yoga, reflex drills, or active floor games in a sealed room with an operating HEPA purifier.\n- If unavoidable transit is required, fit an pediatric-sized certified N95 or KF94 respirator.",
    "groundingTelemetry": {
      "city": "New Delhi",
      "currentAqi": 348,
      "pm25": 298.4
    }
  }
}
```
