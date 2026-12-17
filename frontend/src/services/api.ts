
import axios from "axios";

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

const viteEnv = (import.meta as unknown as { env?: ImportMetaEnv }).env;

const api = axios.create({
  baseURL: viteEnv?.VITE_API_URL || "http://localhost:8000",
  headers: {
    "Content-Type": "application/json",
  },
});

export interface ChatResponse {
  answer: string;
}

export async function sendMessage(message: string): Promise<string> {
  const response = await api.post<ChatResponse>("/api/chat", {
    message,
  });

  return response.data.answer;
}

export default api;