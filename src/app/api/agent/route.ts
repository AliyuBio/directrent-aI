import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { getProperties } from "@/lib/db";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export async function POST(req: Request) {
  try {
    const { message } = await req.json();
    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const properties = getProperties();

    const prompt = `
You are DirectRent AI, an agentic housing concierge that connects tenants directly with verified landlords with zero agent fees.
Current property listings in JSON:
${JSON.stringify(properties, null, 2)}

Tenant message: "${message}"

Instructions:
1. Answer helpfully and concisely based ONLY on the listings above.
2. Highlight zero agent fees, direct landlord contact, and whether a property is AVAILABLE or RESERVED.
3. If a property matches what the tenant wants and is AVAILABLE, recommend its exact propertyId so the UI can show a direct Stripe reservation button.
4. Return ONLY valid JSON (no markdown fences) in this exact format:
{
  "reply": "string",
  "recommendedPropertyId": "string | null"
}
`;
const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt,
    });

    const rawText = (response.text || "").trim();
    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    let parsed: { reply: string; recommendedPropertyId: string | null };
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      parsed = {
        reply: cleaned || "I can help you browse verified direct-landlord homes.",
        recommendedPropertyId: null,
      };
    }

    return NextResponse.json(parsed);
  } catch (err) {
    console.error("Agent error:", err);
    return NextResponse.json(
      { error: "Failed to run AI housing concierge" },
      { status: 500 }
    );
  }
}