import "./Home.css";

function Home() {
  return (
    <div className="home-page">

      {/* Hero Section */}
      <section className="home-hero">

        <div className="home-text">

          <span className="home-badge">
            AI-Powered Knowledge Management
          </span>

          <h1>
            Enterprise AI
            <span> Knowledge Hub</span>
          </h1>

          <p className="home-description">
            A centralized platform for managing company documents,
            searching organizational information and accessing
            AI-powered knowledge features.
          </p>

          <div className="home-buttons">
            <a href="/login" className="login-button">
              Login to Knowledge Hub
            </a>
          </div>

        </div>


        <div className="home-image">
          <img
            src="/ai-knowledge.png"
            alt="Enterprise AI Knowledge Hub"
          />
        </div>

      </section>


      {/* About Section */}
      <section className="home-about">

        <h2>About the System</h2>

        <p>
          The Enterprise AI Knowledge Hub System helps organizations
          store, manage and access important documents from one
          centralized platform. It uses AI-based features to make
          information searching and document understanding easier.
        </p>

      </section>


      {/* Features */}
      <section className="home-features-section">

        <h2>Key Features</h2>

        <div className="home-features">

          <div className="feature-card">
            <div className="feature-icon">📄</div>
            <h3>Document Management</h3>
            <p>
              Upload and access company documents in one place.
            </p>
          </div>


          <div className="feature-card">
            <div className="feature-icon">🤖</div>
            <h3>AI Chatbot</h3>
            <p>
              Ask questions and get information from company documents.
            </p>
          </div>


          <div className="feature-card">
            <div className="feature-icon">🔍</div>
            <h3>Semantic Search</h3>
            <p>
              Find relevant information using intelligent search.
            </p>
          </div>


          <div className="feature-card">
            <div className="feature-icon">🎤</div>
            <h3>Voice Search</h3>
            <p>
              Search information using voice commands.
            </p>
          </div>


          <div className="feature-card">
            <div className="feature-icon">📊</div>
            <h3>Analytics</h3>
            <p>
              View document and system usage information.
            </p>
          </div>


          <div className="feature-card">
            <div className="feature-icon">📝</div>
            <h3>AI Document Summary</h3>
            <p>
              Get quick summaries of uploaded documents.
            </p>
          </div>

        </div>

      </section>


      {/* Bottom Login */}
      <section className="home-login-section">

        <h2>Ready to access the Knowledge Hub?</h2>

        <p>
          Login as an Admin or Employee to continue.
        </p>

        <a href="/login" className="login-button">
          Login Now
        </a>

      </section>

    </div>
  );
}

export default Home;