import { Request, Response } from 'express';
import { chatRequestSchema } from '../schemas/ai.schema.js';
import { geminiService } from '../services/gemini.service.js';
import { environmentalContextService } from '../services/environmentalContext.service.js';
import { recommendationService } from '../services/recommendation.service.js';
import { firestoreService } from '../services/firestore.service.js';

export const handleAiChat = async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = chatRequestSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid AI chat request payload.',
          issues: parseResult.error.issues,
        },
      });
      return;
    }

    const body = parseResult.data;
    const userId = req.user?.uid || 'guest_anonymous_user';

    // 1. Resolve server-verified environmental context directly from Open-Meteo
    // (Never trust client-submitted numbers as ground truth!)
    const verifiedContext = await environmentalContextService.getVerifiedContext(
      body.location.latitude,
      body.location.longitude,
      body.location.name,
      body.location.country
    );

    // 2. Generate AI response with Gemini / Grounded Engine
    const aiResponse = await geminiService.generateResponse(body, verifiedContext);

    // 3. Save conversation turn to Firestore
    await Promise.all([
      firestoreService.saveChatMessage(userId, {
        role: 'user',
        content: body.message,
      }),
      firestoreService.saveChatMessage(userId, {
        role: 'assistant',
        content: aiResponse.content,
        groundingSnapshot: {
          locationName: verifiedContext.locationName,
          usAqi: verifiedContext.snapshot?.indices.usAqi.value ?? null,
          category: verifiedContext.snapshot?.indices.usAqi.category ?? 'Unhealthy',
          pm2_5: verifiedContext.snapshot?.pollutants.pm2_5.value ?? null,
        },
      }),
    ]);

    res.status(200).json({
      success: true,
      data: aiResponse,
      metadata: {
        timestamp: new Date().toISOString(),
        isVerifiedTelemetry: verifiedContext.isVerifiedLive,
        dataSource: verifiedContext.dataSource,
        engine: aiResponse.groundingContext.isLiveApiKeyUsed
          ? 'Google Gemini API'
          : 'Grounded Atmospheric Rules Engine',
      },
    });
  } catch (error: any) {
    console.error('[AiController Error]', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'AI_GENERATION_FAILED',
        message: error.message || 'Failed to generate intelligent response.',
      },
    });
  }
};

export const getChatHistory = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = String(req.params.userId);
    const messages = await firestoreService.getChatHistory(userId);

    res.status(200).json({
      success: true,
      data: {
        userId,
        messages,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: {
        code: 'FIRESTORE_ERROR',
        message: error.message || 'Failed to retrieve chat history.',
      },
    });
  }
};

export const clearChatHistory = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = String(req.params.userId);
    await firestoreService.clearChatHistory(userId);

    res.status(200).json({
      success: true,
      data: {
        userId,
        cleared: true,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: {
        code: 'FIRESTORE_ERROR',
        message: error.message || 'Failed to clear chat history.',
      },
    });
  }
};

export const getPersonalizedRecommendations = async (req: Request, res: Response): Promise<void> => {
  try {
    const lat = req.body.latitude ? Number(req.body.latitude) : undefined;
    const lon = req.body.longitude ? Number(req.body.longitude) : undefined;
    const city = req.body.cityName as string | undefined;
    const country = req.body.country as string | undefined;
    const profile = req.body.userProfile;

    const verifiedContext = await environmentalContextService.getVerifiedContext(lat, lon, city, country);
    const recommendations = recommendationService.generatePersonalizedRecommendations(verifiedContext, profile);

    res.status(200).json({
      success: true,
      data: {
        location: verifiedContext.locationName,
        isVerifiedLive: verifiedContext.isVerifiedLive,
        recommendations,
      },
      metadata: {
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: {
        code: 'RECOMMENDATION_ERROR',
        message: error.message || 'Failed to generate recommendations.',
      },
    });
  }
};

export const saveRecommendation = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.uid || 'guest_anonymous_user';
    const rec = req.body.recommendation;

    if (!rec || !rec.title) {
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Valid recommendation object required.' },
      });
      return;
    }

    const saved = await firestoreService.saveRecommendation(userId, rec);

    res.status(201).json({
      success: true,
      data: saved,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'FIRESTORE_ERROR', message: error.message || 'Failed to save recommendation.' },
    });
  }
};

export const getSavedRecommendations = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = String(req.params.userId);
    const saved = await firestoreService.getSavedRecommendations(userId);

    res.status(200).json({
      success: true,
      data: saved,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'FIRESTORE_ERROR', message: error.message || 'Failed to fetch saved recommendations.' },
    });
  }
};
