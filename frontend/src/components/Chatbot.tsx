
import { useState } from "react";
import axios from "axios";
import { Send, Bot, User, Sparkles } from "lucide-react";
import { sendMessage } from "../services/api";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export default function Chatbot() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "¡Hola! Soy tu asistente de datos. Puedo consultar archivos y registros, listar columnas y analizar valores numéricos de los CSV guardados. Si no indicas un archivo, usaré el más reciente.",
    },
  ]);

  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSend() {
    if (!question.trim() || loading) return;

    const userMessage = question.trim();

    setMessages((previous) => [
      ...previous,
      { role: "user", content: userMessage },
    ]);

    setQuestion("");
    setLoading(true);

    try {
      const answer = await sendMessage(userMessage);

      setMessages((previous) => [
        ...previous,
        { role: "assistant", content: answer },
      ]);
    } catch (error: unknown) {
      const message = axios.isAxiosError<{ detail?: string }>(error)
        ? error.response?.data?.detail
        : undefined
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: message || "No pude conectar con el servidor. Verifica que FastAPI esté funcionando.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="chat-container">
      <div className="chat-header">
        <div className="chat-avatar">
          <Bot size={24} />
        </div>
        <div>
          <h3>Asistente de datos CSV</h3>
          <span>Respuestas calculadas desde tus archivos importados</span>
        </div>
        <Sparkles className="sparkle" />
      </div>

      <div className="chat-messages">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`message ${
              message.role === "user" ? "user-message" : ""
            }`}
          >
            <div className="message-icon">
              {message.role === "user" ? (
                <User size={18} />
              ) : (
                <Bot size={18} />
              )}
            </div>

            <div className="message-content">
              <strong>
                {message.role === "user" ? "Tú" : "Asistente IA"}
              </strong>
              <p>{message.content}</p>
            </div>
          </div>
        ))}

        {loading && <p className="loading">Analizando información...</p>}
      </div>

      <div className="suggestions">
        {[
          "¿Cuántos registros hay en total?",
          "¿Qué columnas tiene el último archivo?",
          "¿Cuál es el promedio de una columna numérica?",
        ].map((suggestion) => (
          <button
            key={suggestion}
            onClick={() => setQuestion(suggestion)}
          >
            {suggestion}
          </button>
        ))}
      </div>

      <div className="chat-input">
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") handleSend();
          }}
          placeholder="Escribe tu pregunta..."
          disabled={loading}
        />

        <button onClick={handleSend} disabled={loading || !question.trim()}>
          <Send size={19} />
        </button>
      </div>
    </div>
  );
}