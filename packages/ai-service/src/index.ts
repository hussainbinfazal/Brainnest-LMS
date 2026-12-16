import { configDotenv } from 'dotenv';
import { llm } from './LLM/llm';
import { buildRagChain, buildRagChainForTutor } from './RAG/rag';
import { getVectorStore } from './VectorDB/vectorDb';
import { IAiMessage } from '@repo/shared/types';
import { AIMessage, HumanMessage } from 'langchain';

// console.log("=== DEBUG START ===");
// console.log("cwd:", process.cwd());
// console.log("__dirname:", __dirname);

const result = configDotenv({ path: './.env' });

export type ChatResponseInput = {
  userMessage: string;
  lessonTranscript?: string;
  timestamp?: number;
  courseId: string;
  lessonId: string;
  history: IAiMessage[]
  signal?: AbortSignal;
};

export type ChatResponse = {
  content: string;
  source: 'rag' | 'fallback';
};

export async function generateChatResponse(input: ChatResponseInput): Promise<ChatResponse> {
  const userMessage = input.userMessage.trim();
  if (!userMessage) throw new Error('A chat message is required');

  const timestamp =
    typeof input.timestamp === 'number' && Number.isFinite(input.timestamp)
      ? Math.max(0, input.timestamp)
      : 0;
  const question = timestamp > 0
    ? `The student is asking at approximately ${timestamp} seconds into the lesson.\n\n${userMessage}`
    : userMessage;
  const messagesHistory = input.history.map(({ role, content }) =>
    role === 'assistant' ? new AIMessage(content) : new HumanMessage(content)
  );
  try {
    const vectorStore = await getVectorStore();
    const ragChain = buildRagChainForTutor(vectorStore, {
      courseId: { $eq: input.courseId },
      lessonId: { $eq: input.lessonId },
    });
    const content = await ragChain.invoke(
      { question, history: messagesHistory },
      { signal: input.signal }
    );
    return { content: content.trim(), source: 'rag' };
  } catch (error) {
    const transcript = input.lessonTranscript?.trim();
    const fallbackPrompt = transcript
      ? `You are a lesson tutor. Answer using only this lesson transcript context.
Be concise and helpful. If the transcript does not contain enough information, say that clearly.
Do not invent facts.

Lesson transcript:
${transcript}

Student question:
${question}`
      : `You are a helpful lesson tutor. The lesson context could not be retrieved.
Answer the student's question using general knowledge. Be clear that your answer may not reflect the specific lesson.
Be concise and helpful, and do not invent facts.

Student question:
${question}`;
    const response = await llm.invoke(fallbackPrompt, { signal: input.signal });
    return { content: String(response.content).trim(), source: 'fallback' };
  }
}

export const aiService = {
  generateChatResponse,
};

// console.log("dotenv result:", result);
