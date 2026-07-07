'use server'

import { generateObject } from 'ai'
import { z } from 'zod'

const pollutionAnalysisSchema = z.object({
  isPollution: z.boolean().describe('Whether the image shows actual air pollution'),
  pollutionType: z.enum(['smoke', 'dust', 'industrial', 'vehicle', 'fire', 'haze', 'other', 'none']).describe('Type of pollution detected'),
  severity: z.number().min(0).max(10).describe('Severity rating from 0-10'),
  confidence: z.number().min(0).max(1).describe('Confidence score of the analysis'),
  description: z.string().describe('Detailed description of what is visible'),
  sources: z.string().array().describe('Potential pollution sources identified'),
  recommendations: z.string().array().describe('Recommended actions or next steps'),
})

export async function analyzeImageForPollution(imageUrl: string, description?: string) {
  try {
    const prompt = description
      ? `Analyze this image for air pollution. The user reported: "${description}". Assess whether there is actual pollution visible, classify the type, determine severity (0-10, where 10 is extremely severe), and provide confidence score.`
      : `Analyze this image for air pollution. Determine if pollution is visible, classify the type, assess severity (0-10), and provide confidence score. Consider smoke, dust, haze, industrial emissions, vehicle emissions, or fire.`

    const result = await generateObject({
      model: 'anthropic/claude-opus-4.5',
      schema: pollutionAnalysisSchema,
      messages: [
        {
          role: 'user' as const,
          content: [
            {
              type: 'image' as const,
              image: imageUrl,
            },
            {
              type: 'text' as const,
              text: prompt,
            },
          ],
        },
      ],
    })

    return {
      success: true,
      analysis: result.object,
    }
  } catch (error) {
    console.error('[v0] AI analysis error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to analyze image',
    }
  }
}

// Calculate hybrid confidence score from AI, community, and sensor data
export function calculateHybridConfidenceScore(
  aiScore: number,
  communityScore: number,
  sensorScore: number
): number {
  // Weights: AI 40%, Community 30%, Sensor 20%, Base 10%
  const weighted = aiScore * 0.4 + communityScore * 0.3 + sensorScore * 0.2 + 0.1
  return Math.min(1, Math.max(0, weighted))
}

// Determine severity level based on AQI and report confidence
export function determineSeverityLevel(aqi: number, confidence: number): string {
  const effectiveScore = aqi * confidence

  if (effectiveScore >= 400) return 'critical'
  if (effectiveScore >= 300) return 'high'
  if (effectiveScore >= 200) return 'moderate'
  if (effectiveScore >= 100) return 'low'
  return 'minimal'
}
