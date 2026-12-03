import { useState } from "react";
import "./AIChat.css";

function AIChat() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);

  const askQuestion = async () => {
    if (!question.trim()) {
      setAnswer("Please enter a question.");
      return;
    }

    setLoading(true);
    setAnswer("");

    try {
      const response = await fetch("http://127.0.0.1:5000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: question.trim() })
      });

      const data = await response.json();

      if (data.status === "success") {
        setAnswer(data.answer);
      } else {
        setAnswer(data.message || "Unable to get an answer.");
      }
    } catch (error) {
      console.error("Chat error:", error);
      setAnswer("Unable to connect to the AI service.");
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setQuestion("");
    setAnswer("");
  };

  return (
    <div className="ai-chat-page">

      <div className="ai-chat-header">
        <div>
          <h1>AI Chatbot</h1>
          <p>
            Ask questions about the company's knowledge and documents.
          </p>
        </div>

        <div className="ai-status">
          <span className="status-dot"></span>
          AI Assistant
        </div>
      </div>

      <div className="chat-container">

        <div className="question-section">
          <label>Ask your question</label>

          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a question about company policies..."
            rows="6"
          />

          <div className="chat-buttons">

            <button
              className="ask-button"
              onClick={askQuestion}
              disabled={loading}
            >
              {loading ? "AI is thinking..." : "Ask AI"}
            </button>

            <button
              className="clear-button"
              onClick={clearChat}
              disabled={loading}
            >
              Clear Chat
            </button>

          </div>
        </div>

        {loading && (
          <div className="loading-box">
            <div className="loading-icon">⏳</div>
            <div>
              <strong>AI is processing your question...</strong>
              <p>Please wait for the response.</p>
            </div>
          </div>
        )}

        {answer && !loading && (
          <div className="answer-box">

            <div className="answer-header">
              <div className="answer-icon">🤖</div>

              <div>
                <h3>AI Answer</h3>
                <span>Knowledge Hub Assistant</span>
              </div>
            </div>

            <p className="answer-text">
              {answer}
            </p>

          </div>
        )}

      </div>

    </div>
  );
}

export default AIChat;