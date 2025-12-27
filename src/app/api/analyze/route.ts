import { NextResponse } from 'next/server';
import { generateAnalysis } from '@/lib/gemini';

export async function POST(request: Request) {
    try {
        const { stock, data } = await request.json();

        if (!stock || !data) {
            return NextResponse.json({ error: 'Missing stock data' }, { status: 400 });
        }

        const prompt = `
Please analyze the following stock A-Share: ${stock}
Current Data: ${JSON.stringify(data)}

Provide a concise investment analysis (Bullish/Bearish/Neutral) and 3 key reasons.
Keep it under 200 words. Use Chinese.
`;

        const analysis = await generateAnalysis(prompt);
        return NextResponse.json({ analysis });

    } catch (error: any) {
        console.error('Analysis failed:', error);
        return NextResponse.json({ error: error.message || 'Analysis failed' }, { status: 500 });
    }
}
