import { NextApiRequest, NextApiResponse } from 'next';
import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { transcript, customPrompt } = req.body;

    if (!transcript || transcript.trim().length === 0) {
      return res.status(400).json({ error: 'Transcript is required' });
    }

    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({ error: 'Groq API key not configured' });
    }

    const systemPrompt = `You are an expert meeting notes summarizer. Your task is to analyze the provided transcript and create a structured, professional summary based on the user's custom instructions.

If no custom instructions are provided, create a comprehensive summary with the following structure:
- Meeting Overview
- Key Discussion Points
- Decisions Made
- Action Items (with responsible parties if mentioned)
- Next Steps

Always maintain a professional tone and ensure the summary is clear, concise, and actionable.`;

    const userPrompt = `Please summarize the following meeting transcript based on this instruction: "${customPrompt}"

Transcript:
${transcript}`;

    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: systemPrompt,
        },
        {
          role: 'user',
          content: userPrompt,
        },
      ],
      model: 'llama3-8b-8192', // Using Llama3 8B model from Groq
      temperature: 0.3,
      max_tokens: 2048,
    });

    const summary = chatCompletion.choices[0]?.message?.content;

    if (!summary) {
      return res.status(500).json({ error: 'Failed to generate summary' });
    }

    res.status(200).json({ summary });
  } catch (error) {
    console.error('Error generating summary:', error);
    res.status(500).json({ 
      error: error instanceof Error ? error.message : 'Internal server error' 
    });
  }
}