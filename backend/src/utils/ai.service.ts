import { GoogleGenerativeAI } from "@google/generative-ai";
import "dotenv/config";

let genAI: GoogleGenerativeAI | null = null;

const initializeAI = () => {
  if (!process.env.GEMINI_API_KEY) {
    console.warn(
      "GEMINI_API_KEY environment variable is not set. AI features will be disabled.",
    );
    return null;
  }
  return new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
};

// Initial module-level attempt
genAI = initializeAI();

export const getModel = () => {
  if (!genAI) {
    // Retry initialization in case env variables were loaded after the module
    genAI = initializeAI();
  }

  if (!genAI) {
    throw new Error(
      "AI features are disabled. Please set GEMINI_API_KEY in your .env file.",
    );
  }
  return genAI.getGenerativeModel({ model: "gemini-3-flash-preview" });
};

export const generatePostInsights = async (
  description: string,
  fileContent?: string,
  fileData?: { buffer: Buffer; mimeType: string },
) => {
  const context = `
    Post Description:
    ${description}

    ${
      fileContent
        ? `Extracted Text Content (first 30k chars):\n${fileContent.substring(
            0,
            30000,
          )}`
        : ""
    }
  `;

  const prompt = `
    You are an academic document analyzer. Your task is to verify the validity of a research post, certificate, or academic document and extract technical identifiers.
    
    If an image or document is provided, analyze its visual content (seals, signatures, titles, names) to provide a better summary.

    Return ONLY a JSON object with these keys:
    1. "summary": A professional 2-3 sentence overview of the work or certificate.
    2. "insights": An array of 3-5 specific academic or technical contributions or details (e.g., recipient, issuing body for certificates).
    3. "identifiers": {
       "doi": "Strictly extract the DOI (e.g., 10.1101/...) if present, else null",
       "issn": "Extract the ISSN (e.g., 1234-567X) if present, else null",
       "isbn": "Extract the ISBN (e.g., 978-...) if present, else null"
    }
    4. "trustScore": A number (0-100) representing the likelihood this is a legitimate academic work or valid certificate based on visual evidence, language, and structure.

    Context:
    ---
    ${context}
    ---
  `;

  try {
    const model = getModel();

    // Prepare multi-modal parts
    const parts: any[] = [{ text: prompt }];

    if (fileData) {
      parts.push({
        inlineData: {
          data: fileData.buffer.toString("base64"),
          mimeType: fileData.mimeType,
        },
      });
    }

    const result = await model.generateContent(parts);
    const response = result.response;
    const text = response.text();

    // Robust JSON extraction: Find content between the first '{' and last '}'
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const jsonString = jsonMatch ? jsonMatch[0] : text;

    let parsed;
    try {
      parsed = JSON.parse(jsonString);
    } catch (parseError) {
      console.error("Failed to parse AI response as JSON.");
      console.error("Raw text from AI:", text);
      console.error("Extracted JSON string:", jsonString);
      throw new Error("Invalid JSON response from AI model.");
    }

    return {
      summary: parsed.summary || "No summary available.",
      insights: parsed.insights || [],
      identifiers: parsed.identifiers || { doi: null, issn: null, isbn: null },
      trustScore: parsed.trustScore || 0,
    };
  } catch (error) {
    console.error("Error generating AI insights:", error);

    if (error instanceof Error) {
      if (error.message.includes("API key")) {
        throw new Error(
          "Invalid Gemini API key. Please check your GEMINI_API_KEY environment variable.",
        );
      }
      if (error.message.includes("quota")) {
        throw new Error("Gemini API quota exceeded. Please try again later.");
      }
      if (error.message.includes("JSON")) {
        throw new Error("Failed to parse AI response. Please try again.");
      }
    }

    throw new Error("Failed to generate AI insights. Please try again later.");
  }
};

export const generatePeerReview = async (
  title: string,
  description: string,
  fileContent?: string,
) => {
  const prompt = `
    You are a Senior Academic Peer Reviewer for a top-tier international journal. 
    Analyze the following research draft and provide a constructive "Simulated Peer Review".

    Title: ${title}
    Description: ${description}
    ${fileContent ? `Extracted Content:\n${fileContent.substring(0, 20000)}` : ""}

    Return ONLY a JSON object with:
    1. "strengths": Array of 3 key positive aspects.
    2. "weaknesses": Array of 3 areas for improvement.
    3. "methodologyCheck": A brief analysis of the research approach.
    4. "clarityScore": Number (0-100).
    5. "academicImpact": A 2-sentence prediction of the work's potential impact.
    6. "readinessScore": Number (0-100) representing how ready this is for actual publication.
    7. "suggestions": Array of 3 actionable steps to take next.

    Ensure the response is strictly valid JSON.
  `;

  try {
    const model = getModel();
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const jsonString = jsonMatch ? jsonMatch[0] : text;

    return JSON.parse(jsonString);
  } catch (error) {
    console.error("Peer Review Error:", error);
    throw new Error("Failed to generate AI Peer Review.");
  }
};

export const generatePlatformInsights = async (stats: {
  users: number;
  posts: number;
  pendingPosts: number;
  postTypes: { type: string; count: number }[];
  activity: { date: string; posts: number; users: number }[];
}) => {
  const prompt = `
    You are a Platform Intelligence Analyst for "Trackademic", an academic research and collaboration platform.
    Analyze the following platform statistics and provide strategic insights.

    Current Data:
    - Total Users: ${stats.users}
    - Total Published Posts: ${stats.posts}
    - Posts Awaiting Verification: ${stats.pendingPosts}
    - Category Breakdown: ${JSON.stringify(stats.postTypes)}
    - Recent 7-Day Activity: ${JSON.stringify(stats.activity)}

    Return ONLY a JSON object with:
    1. "summary": A 2-sentence professional analysis of current platform health.
    2. "sentiment": A single word describing platform growth trend (e.g., "Explosive", "Steady", "Stagnant", "Positive").
    3. "recommendation": A specific, actionable advice for the administrator to improve engagement or quality.
    4. "topCategory": The name of the most active academic category.

    Ensure the response is strictly valid JSON.
  `;

  try {
    const model = getModel();
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    // Robust JSON extraction
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const jsonString = jsonMatch ? jsonMatch[0] : text;

    return JSON.parse(jsonString);
  } catch (error) {
    console.error("AI Platform Insight Error:", error);
    return {
      summary:
        "System intelligence is currently analyzing platform patterns. Data gathering in progress.",
      sentiment: "Analyzing",
      recommendation:
        "Monitor pending verification queue to maintain publication velocity.",
      topCategory: stats.postTypes[0]?.type || "Research",
    };
  }
};
