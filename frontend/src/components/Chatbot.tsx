
import { useState } from "react";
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
        "¡Hola! Soy tu asistente de disponibilidad. Puedes preguntarme sobre el comportamiento histórico de las tiendas.",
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
    } catch {
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            "No pude conectar con el servidor. Verifica que FastAPI esté funcionando.",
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
          <h3>Asistente de disponibilidad</h3>
          <span>Consulta tus datos históricos</span>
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
          "¿Cuál es la disponibilidad general?",
          "¿Qué tiendas tienen menor disponibilidad?",
          "¿Cómo se comportó la disponibilidad?",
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