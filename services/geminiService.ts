
import { GoogleGenAI } from "@google/genai";
import { RaceResult } from '../types';

// Fix: Use new GoogleGenAI({apiKey: process.env.API_KEY}) as per SDK standards.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function getRaceCommentary(results: RaceResult[]): Promise<string> {
  try {
    const winner = results.find(r => r.rank === 1);
    const prompt = `Write a short, exciting 1-2 sentence retro-gaming style race commentary for a game called "R.C. Pro-Remake". The winner was ${winner?.name}. Describe the intense finish. Keep it punchy like an NES game announcer.`;
    
    // Fix: When setting maxOutputTokens, we must also set thinkingConfig to avoid empty responses.
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 1,
        maxOutputTokens: 200,
        thinkingConfig: { thinkingBudget: 100 },
      }
    });

    // Fix: Access .text property directly instead of calling a method.
    return response.text || "WHAT A FINISH! UNBELIEVABLE RACING!";
  } catch (error) {
    console.error("Gemini Commentary Error:", error);
    return "THE CROWD GOES WILD! A MAGNIFICENT VICTORY!";
  }
}
