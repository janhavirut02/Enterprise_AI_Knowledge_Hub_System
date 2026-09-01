import { useState } from "react";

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
    <div style={{ padding: "30px", maxWidth: "800px" }}>
      <h1>AI Chatbot</h1>

      <p>
        Ask questions about the company's knowledge and documents.
      </p>

      <textarea
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        placeholder="Ask a question about company policies..."
        rows="5"
        style={{
          width: "100%",
          padding: "12px",
          boxSizing: "border-box",
          resize: "vertical"
        }}
      />

      <div style={{ marginTop: "12px" }}>
        <button
          onClick={askQuestion}
          disabled={loading}
          style={{ padding: "10px 20px", marginRight: "10px" }}
        >
          {loading ? "AI is thinking..." : "Ask AI"}
        </button>

        <button
          onClick={clearChat}
          disabled={loading}
          style={{ padding: "10px 20px" }}
        >
          Clear Chat
        </button>
      </div>

      {loading && (
        <p style={{ marginTop: "20px" }}>
          AI is processing your question...
        </p>
      )}

      {answer && !loading && (
        <div
          style={{
            border: "1px solid #ccc",
            borderRadius: "8px",
            padding: "20px",
            marginTop: "25px",
            background: "#f8f8f8"
          }}
        >
          <h3>AI Answer</h3>
          <p style={{ whiteSpace: "pre-wrap", lineHeight: "1.6" }}>
            {answer}
          </p>
        </div>
      )}
    </div>
  );
}

export default AIChat;