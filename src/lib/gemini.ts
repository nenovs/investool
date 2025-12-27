import { GoogleGenerativeAI } from "@google/generative-ai";

// Configuration for Zeabur AI Hub
const API_KEY = "sk-vs2zoxfck5asgyhhb7civx3qogiic"; // Fixed key from user
const BASE_URL = "https://hnd1.aihub.zeabur.ai/gemini";
const MODEL_NAME = "gemini-3-pro"; // As requested

const genAI = new GoogleGenerativeAI(API_KEY);

const requestOptions = {
    baseUrl: BASE_URL,
};

export async function generateAnalysis(prompt: string) {
    try {
        const model = genAI.getGenerativeModel({ model: MODEL_NAME }, requestOptions);
        const result = await model.generateContent(prompt);
        return result.response.text();
    } catch (error) {
        console.error("Zeabur AI Error:", error);
        throw error;
    }
}
