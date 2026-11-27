import { EnvironmentalSnapshot } from '../types/environmental';
import { UserProfile } from '../types';

const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export interface ChatMessagePayload {
  role: 'user' | 'model';
  content: string;
}

export interface AiChatRequest {
  message: string;
  location: {
    name: string;
    country: string;
    latitude: number;
    longitude: number;
  };
  environmentalSnapshot?: EnvironmentalSnapshot | null;
  userProfile?: UserProfile | null;
  conversationHistory?: ChatMessagePayload[];
}

export interface AiChatResponseData {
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
}

export interface StructuredRecommendation {
  id: string;
  title: string;
  category: string;
  currentProblem: string;
  suggestedAction: string;
  whyItMatters: string;
  practicalImplementationSteps: string[];
  expectedBenefit: string;
  estimatedImpact: string | null;
  confidenceLevel: string;
  relevantTimePeriod: string;
  isCompleted: boolean;
}

export const aiApiService = {
  /**
   * Sends user message to backend AI endpoint with live grounding telemetry
   */
  async sendMessage(payload: AiChatRequest, token: string = 'demo_user_123'): Promise<AiChatResponseData> {
    const response = await fetch(`${API_BASE_URL}/ai/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson.error?.message || `HTTP ${response.status}: Failed to communicate with AI Copilot`);
    }

    const json = await response.json();
    return json.data;
  },

  /**
   * Retrieves persistent chat history from backend Firestore service
   */
  async getChatHistory(userId: string = 'demo_user_123', token: string = 'demo_user_123'): Promise<any[]> {
    const response = await fetch(`${API_BASE_URL}/ai/history/${userId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) return [];
    const json = await response.json();
    return json.data.messages || [];
  },

  /**
   * Clears chat history from Firestore
   */
  async clearChatHistory(userId: string = 'demo_user_123', token: string = 'demo_user_123'): Promise<boolean> {
    const response = await fetch(`${API_BASE_URL}/ai/history/${userId}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return response.ok;
  },

  /**
   * Generates structured recommendations
   */
  async getPersonalizedRecommendations(
    latitude: number,
    longitude: number,
    cityName?: string,
    country?: string,
    userProfile?: UserProfile
  ): Promise<StructuredRecommendation[]> {
    const response = await fetch(`${API_BASE_URL}/ai/recommendations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        latitude,
        longitude,
        cityName,
        country,
        userProfile,
      }),
    });

    if (!response.ok) return [];
    const json = await response.json();
    return json.data.recommendations || [];
  },
};
