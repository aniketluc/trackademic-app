import { and, eq, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { postsTable } from "../../db/schema/posts.js";
import { usersTable } from "../../db/schema/users.js";
import { getModel } from "../../utils/ai.service.js";

export const getSemanticSearchResults = async (query: string) => {
    // 1. Fetch relevant context (Public verified posts)
    // In a real production app, we would use a Vector Database (Pinecone/Milvus)
    // For this implementation, we will use Gemini to "reason" over the recent public database entries
    const recentPosts = await db.select({
        id: postsTable.id,
        title: postsTable.title,
        description: postsTable.description,
        authorName: usersTable.name,
        type: postsTable.type
    })
    .from(postsTable)
    .innerJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .where(
        and(
            eq(postsTable.visibility, 'public'),
            eq(postsTable.isDeleted, false),
            eq(postsTable.verificationStatus, 'verified')
        )
    )
    .limit(50);

    const context = recentPosts.map(p => 
        `ID: ${p.id} | Title: ${p.title} | Author: ${p.authorName} | Type: ${p.type} | Description: ${p.description}`
    ).join("\n---\n");

    const prompt = `
        You are an Intelligent Academic Search Assistant for Trackademic.
        A user has asked: "${query}"

        Below is a list of recent verified publications and achievements from our database:
        ${context}

        Your task:
        1. Identify the top 3-5 most relevant items that answer or relate to the user's query.
        2. Provide a brief explanation of why they are relevant.
        3. Return the results in a strictly structured JSON format.

        Return format:
        {
            "answer": "A brief natural language summary of what was found.",
            "results": [
                {
                    "id": "post_id",
                    "title": "post_title",
                    "relevanceReason": "Why this is a match"
                }
            ]
        }

        If nothing is relevant, explain that gracefully.
    `;

    try {
        // We'll need to export getModel or a way to get it
        const model = await getModel();
        const result = await model.generateContent(prompt);
        const response = result.response;
        const text = response.text();
        
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        const jsonString = jsonMatch ? jsonMatch[0] : text;
        
        return JSON.parse(jsonString);
    } catch (error) {
        console.error("Semantic Search Error:", error);
        return {
            answer: "I encountered an error while trying to semantically analyze your query.",
            results: []
        };
    }
};
