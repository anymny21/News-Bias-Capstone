"use client";

import { useRef, useState } from "react";
import "./globals.css";

const MAX_CHARS = 6000;

const sampleArticle = `City leaders celebrated a stunning victory Tuesday after approving a sweeping redevelopment plan that officials say will transform the neglected waterfront.

The proposal passed 6–3 after months of debate. Supporters say it will create 2,000 jobs and add public space. The estimates come from a report commissioned by the developer.

“This is a once-in-a-generation opportunity,” Mayor Lee said.

A neighborhood association warned that rising rents could push out longtime residents. The plan includes funding for 120 affordable housing units, though the city has not published a timeline for construction.

The developer said the project would be built in phases over eight years.`;

const flaggedPhrases = [
  {
    phrase: "stunning victory",
    type: "Emotive wording",
    observation:
      "This phrase celebrates the outcome instead of describing the vote in neutral terms.",
    effect:
      "It may encourage readers to see the decision as a success before weighing its effects.",
  },
  {
    phrase: "sweeping redevelopment plan",
    type: "Loaded description",
    observation:
      "“Sweeping” emphasizes the scale of the plan but does not explain what will change.",
    effect:
      "A more specific description could help readers judge the proposal for themselves.",
  },
  {
    phrase: "neglected waterfront",
    type: "Framing choice",
    observation:
      "“Neglected” presents the area as needing intervention, without saying who considers it neglected.",
    effect:
      "That framing may make redevelopment seem like the obvious solution.",
  },
  {
    phrase: "once-in-a-generation opportunity",
    type: "Quoted language",
    observation:
      "The mayor’s quote uses celebratory language to frame the proposal.",
    effect:
      "The article attributes the phrase to a source, so readers can distinguish it from the reporter’s wording.",
  },
];

type Evidence = {
  phrase: string;
  type: string;
  observation: string;
  effect: string;
  start: number;
  end: number;
};

type Analysis = {
  summary: string;
  findings: {
    type: string;
    excerpt: string;
    observation: string;
    effect: string;
    confidence: "low" | "medium" | "high";
    start: number;
    end: number;
  }[];
  questions: string[];
  missingPerspectives: string[];
  limitations: string;
};

function getEvidence(text: string): Evidence[] {
  const lowerText = text.toLowerCase();

  return flaggedPhrases.flatMap((item) => {
    const start = lowerText.indexOf(item.phrase.toLowerCase());

    return start === -1
      ? []
      : [
          {
            ...item,
            start,
            end: start + item.phrase.length,
          },
        ];
  });
}

function getFirstSentence(text: string): string {
  const sentence = text.trim().split(/(?<=[.!?])\s+/)[0] || text.trim();
  return sentence.length > 280 ? `${sentence.slice(0, 277)}…` : sentence;
}

export default function HomePage() {
  const [article, setArticle] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [hasAnalyzed, setHasAnalyzed] = useState(false);
  const [feedback, setFeedback] = useState<"helpful" | "missed" | null>(null);
  const [error, setError] = useState("");
  const articleRef = useRef<HTMLTextAreaElement>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);

  const evidence = getEvidence(article);
  const canAnalyze = article.trim().length >= 40 && !isAnalyzing;

  async function analyzeArticle() {
    setIsAnalyzing(true);
    setError("");
  
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ article }),
      });
  
      const data = await response.json();
  
      if (!response.ok) {
        throw new Error(data.error ?? "Analysis failed.");
      }
      console.log(data);
      setAnalysis(data); // Replace with state updates to display the results
    } catch (error) {
      setError(error instanceof Error ? error.message : "Analysis failed.");
    } finally {
      setIsAnalyzing(false);
    }
  }

  function jumpToEvidence(start: number, end: number) {
    const textarea = articleRef.current;
    if (!textarea) return;

    textarea.focus();
    textarea.setSelectionRange(start, end);
    textarea.scrollTop = 0;
  }

  return (
    <>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">S</span>
          signal
        </div>
        <div className="topnote">A closer look at how news is framed</div>
      </header>

      <main>
        <section className="intro">
          <p className="eyebrow">Read with perspective</p>
          <h1>
            What’s the story
            <br />
            behind the story?
          </h1>
          <p className="subtitle">
            Paste a news article to explore its language, framing, and the
            questions that may be worth asking.
          </p>
        </section>

        <section className="panel input-panel" aria-labelledby="input-title">
          <div className="input-heading">
            <label id="input-title" htmlFor="article">
              Paste your article
            </label>

            <div className="text-tools">
              <button
                className="text-button"
                type="button"
                onClick={() => {
                  setArticle(sampleArticle);
                  setError("");
                }}
              >
                Try a sample
              </button>
              <span className="counter">
                {article.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}
              </span>
            </div>
          </div>

          <textarea
            ref={articleRef}
            id="article"
            value={article}
            maxLength={MAX_CHARS}
            onChange={(event) => {
              setArticle(event.target.value);
              setError("");
            }}
            placeholder="Paste the article text here. For the clearest analysis, include the headline and article body…"
            aria-describedby="input-help error-message"
          />

          <div className="input-footer">
            <span className="privacy-note" id="input-help">
              Your text stays in this page prototype.
            </span>

            <button
              className="analyze-button"
              type="button"
              disabled={!canAnalyze}
              onClick={analyzeArticle}
            >
              {isAnalyzing ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  Analyzing…
                </>
              ) : (
                <>
                  <span className="button-icon" aria-hidden="true">
                    ✳
                  </span>
                  {hasAnalyzed ? "Analyze again" : "Analyze article"}
                </>
              )}
            </button>
          </div>

          <p className="error" id="error-message" role="alert">
            {error}
          </p>
        </section>
        {analysis && (
  <section className="analysis-reveal" aria-live="polite">
    <h2>Analysis and context</h2>
    <p>{analysis.summary}</p>

    <h3>Language and framing</h3>
    {analysis.findings.map((finding, index) => (
      <article key={`${finding.start}-${index}`}>
        <strong>{finding.type}</strong>
        <blockquote>“{finding.excerpt}”</blockquote>
        <p>{finding.observation}</p>
        <p>{finding.effect}</p>
        <small>Confidence: {finding.confidence}</small>
      </article>
    ))}

    <h3>Questions to consider</h3>
    <ul>
      {analysis.questions.map((question, index) => (
        <li key={index}>{question}</li>
      ))}
    </ul>

    <h3>Perspectives to consider</h3>
    <ul>
      {analysis.missingPerspectives.map((perspective, index) => (
        <li key={index}>{perspective}</li>
      ))}
    </ul>

    <p>{analysis.limitations}</p>
  </section>
)}
        <footer>Signal is a reading aid. You decide what the evidence means.</footer>
      </main>

    </>
  );
}