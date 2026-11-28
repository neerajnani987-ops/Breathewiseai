import { describe, it, expect } from 'vitest';
import { chatRequestSchema } from '../schemas/ai.schema.js';
import { coordsQuerySchema, forecastQuerySchema, searchQuerySchema } from '../schemas/aqi.schema.js';
import { updateMemberRoleSchema, createHouseholdSchema } from '../schemas/familyCommunity.schema.js';

describe('BreatheWise AI - Zod Schema Validation & Cross-Version Compatibility Suite', () => {
  // =========================================================================
  // 1. AI CHAT REQUEST SCHEMA
  // =========================================================================
  describe('1. chatRequestSchema (ai.schema.ts)', () => {
    it('accepts a fully valid chat request payload', () => {
      const validPayload = {
        message: 'What should I do about the severe winter smog today?',
        location: {
          name: 'Delhi',
          country: 'India',
          latitude: 28.6139,
          longitude: 77.209,
        },
      };

      const result = chatRequestSchema.safeParse(validPayload);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.message).toBe('What should I do about the severe winter smog today?');
        expect(result.data.location.latitude).toBe(28.6139);
      }
    });

    it('rejects missing message with specific required message prompt error', () => {
      const result = chatRequestSchema.safeParse({
        location: {
          name: 'Delhi',
          country: 'India',
          latitude: 28.6139,
          longitude: 77.209,
        },
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        const msgIssue = result.error.issues.find((i) => i.path.includes('message'));
        expect(msgIssue).toBeDefined();
        expect(msgIssue?.message).toBe('A message prompt is required.');
      }
    });

    it('rejects empty message with min length error', () => {
      const result = chatRequestSchema.safeParse({
        message: '',
        location: {
          name: 'Delhi',
          country: 'India',
          latitude: 28.6139,
          longitude: 77.209,
        },
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        const msgIssue = result.error.issues.find((i) => i.path.includes('message'));
        expect(msgIssue?.message).toBe('Message cannot be empty.');
      }
    });

    it('rejects excessively long messages over 2000 characters', () => {
      const result = chatRequestSchema.safeParse({
        message: 'a'.repeat(2001),
        location: {
          name: 'Delhi',
          country: 'India',
          latitude: 28.6139,
          longitude: 77.209,
        },
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        const msgIssue = result.error.issues.find((i) => i.path.includes('message'));
        expect(msgIssue?.message).toBe('Message is too long (maximum 2000 characters).');
      }
    });
  });

  // =========================================================================
  // 2. AQI QUERY SCHEMAS (COORDINATES, FORECAST, SEARCH)
  // =========================================================================
  describe('2. coordsQuerySchema & AQI Schemas (aqi.schema.ts)', () => {
    it('accepts valid numeric coordinates', () => {
      const result = coordsQuerySchema.safeParse({
        latitude: 28.6139,
        longitude: 77.209,
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.latitude).toBe(28.6139);
        expect(result.data.longitude).toBe(77.209);
      }
    });

    it('preprocesses string coordinates into coerced numbers', () => {
      const result = coordsQuerySchema.safeParse({
        latitude: '28.6139',
        longitude: '77.209',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(typeof result.data.latitude).toBe('number');
        expect(result.data.latitude).toBeCloseTo(28.6139);
      }
    });

    it('preprocesses lat/lon aliases into latitude/longitude', () => {
      const result = coordsQuerySchema.safeParse({
        lat: '28.6139',
        lon: '77.209',
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.latitude).toBeCloseTo(28.6139);
        expect(result.data.longitude).toBeCloseTo(77.209);
      }
    });

    it('rejects non-numeric latitude with custom invalid coordinate message', () => {
      const result = coordsQuerySchema.safeParse({
        latitude: 'invalid-coord-str',
        longitude: 77.209,
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        const latIssue = result.error.issues.find((i) => i.path.includes('latitude'));
        expect(latIssue).toBeDefined();
        expect(latIssue?.message).toBe('Latitude must be a valid numeric coordinate.');
      }
    });

    it('rejects non-numeric longitude with custom invalid coordinate message', () => {
      const result = coordsQuerySchema.safeParse({
        latitude: 28.6139,
        longitude: 'invalid-coord-str',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        const lonIssue = result.error.issues.find((i) => i.path.includes('longitude'));
        expect(lonIssue).toBeDefined();
        expect(lonIssue?.message).toBe('Longitude must be a valid numeric coordinate.');
      }
    });

    it('enforces latitude range [-90, 90]', () => {
      const result = coordsQuerySchema.safeParse({
        latitude: 91,
        longitude: 77.209,
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toBe('Latitude must be between -90 and 90.');
      }
    });

    it('enforces longitude range [-180, 180]', () => {
      const result = coordsQuerySchema.safeParse({
        latitude: 28.6139,
        longitude: -185,
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toBe('Longitude must be between -180 and 180.');
      }
    });

    it('validates forecastQuerySchema with default days = 3', () => {
      const result = forecastQuerySchema.safeParse({
        latitude: 28.6139,
        longitude: 77.209,
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.days).toBe(3);
      }
    });

    it('validates searchQuerySchema trimming and minimum character constraints', () => {
      const result = searchQuerySchema.safeParse({ query: '  Delhi  ' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.query).toBe('Delhi');
        expect(result.data.count).toBe(8);
      }

      const invalid = searchQuerySchema.safeParse({ query: 'a' });
      expect(invalid.success).toBe(false);
      if (!invalid.success) {
        expect(invalid.error.issues[0]?.message).toBe('Search query must be at least 2 characters long.');
      }
    });
  });

  // =========================================================================
  // 3. FAMILY & COMMUNITY SCHEMAS
  // =========================================================================
  describe('3. updateMemberRoleSchema (familyCommunity.schema.ts)', () => {
    it('accepts valid admin and member roles', () => {
      const adminRes = updateMemberRoleSchema.safeParse({ newRole: 'admin' });
      expect(adminRes.success).toBe(true);
      if (adminRes.success) expect(adminRes.data.newRole).toBe('admin');

      const memberRes = updateMemberRoleSchema.safeParse({ newRole: 'member' });
      expect(memberRes.success).toBe(true);
      if (memberRes.success) expect(memberRes.data.newRole).toBe('member');
    });

    it('rejects invalid role with custom error message', () => {
      const invalidRes = updateMemberRoleSchema.safeParse({ newRole: 'guest' });
      expect(invalidRes.success).toBe(false);
      if (!invalidRes.success) {
        expect(invalidRes.error.issues[0]?.message).toBe('Role must be either "admin" or "member".');
      }
    });

    it('validates createHouseholdSchema defaults and constraints', () => {
      const res = createHouseholdSchema.safeParse({ name: 'Green Haven' });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.name).toBe('Green Haven');
        expect(res.data.cityName).toBe('Delhi');
        expect(res.data.ownerDisplayName).toBe('Household Owner');
      }
    });
  });
});
