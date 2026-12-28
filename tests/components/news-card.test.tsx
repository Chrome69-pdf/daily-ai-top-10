// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NewsCard } from "@/components/NewsCard";
import type { Article } from "@/types/article";

afterEach(() => cleanup());

const SAMPLE_ARTICLE: Article = {
  id: "abc123456789",
  slug: "openai-releases-new-reasoning-model-abc12345",
  rank: 2,
  headline: "OpenAI Releases Reasoning Upgrade",
  originalUrl: "https://openai.com/news/reasoning-upgrade",
  publisher: "OpenAI News",
  publishedAt: "2026-12-27T08:00:00.000Z",
  summary: "OpenAI released a faster reasoning upgrade for API developers.",
  whyItMatters: "Lowers latency for agentic coding workflows.",
  keyTakeaways: ["Faster reasoning", "Lower latency"],
  category: "Models",
  tags: ["LLMs", "Agents"],
  score: 88,
  rankingBreakdown: {
    industryImpact: 86,
    technicalSignificance: 90,
    sourceCredibility: 92,
    recency: 94,
    broaderInterest: 78,
    totalScore: 88,
    weights: {
      industryImpact: 0.3,
      technicalSignificance: 0.25,
      sourceCredibility: 0.2,
      recency: 0.15,
      broaderInterest: 0.1,
    },
    diversityPenalty: 0,
    clusterBoost: 4,
    explanation: "Scored 88/100 based on strong impact and credibility.",
  },
  rankingExplanation: "Scored 88/100 based on strong impact and credibility.",
  generation: "ai",
  clusterSize: 2,
  relatedSources: [
    {
      name: "TechCrunch AI",
      url: "https://techcrunch.com/2026/12/27/openai-reasoning",
      publishedAt: "2026-12-27T09:00:00.000Z",
    },
  ],
  editionDate: "2026-12-27",
};

describe("NewsCard component", () => {
  it("renders ranked article details, badges, breakdown, and triggers bookmark toggle", () => {
    const onToggleBookmark = vi.fn();
    render(
      <NewsCard
        article={SAMPLE_ARTICLE}
        isBookmarked={false}
        onToggleBookmark={onToggleBookmark}
      />
    );

    expect(screen.getByText("#2")).toBeInTheDocument();
    expect(screen.getByText("OpenAI Releases Reasoning Upgrade")).toBeInTheDocument();
    expect(screen.getByText("OpenAI News")).toBeInTheDocument();
    expect(screen.getByText("Models")).toBeInTheDocument();
    expect(screen.getByText("AI summary")).toBeInTheDocument();
    expect(screen.getByText("Covered by 2 sources")).toBeInTheDocument();
    expect(screen.getByText("Why ranked #2")).toBeInTheDocument();

    const saveBtn = screen.getByRole("button", {
      name: /Save OpenAI Releases Reasoning Upgrade/i,
    });
    fireEvent.click(saveBtn);
    expect(onToggleBookmark).toHaveBeenCalledWith(SAMPLE_ARTICLE.id);
  });

  it("omits external link if originalUrl uses an unsafe scheme", () => {
    render(
      <NewsCard
        article={{ ...SAMPLE_ARTICLE, originalUrl: "javascript:alert(1)" }}
        isBookmarked
        onToggleBookmark={() => {}}
      />
    );

    expect(screen.queryByRole("link", { name: /Original source/i })).not.toBeInTheDocument();
  });

  it("renders digest variant cleanly in extractive mode without whyItMatters", () => {
    render(
      <NewsCard
        variant="digest"
        article={{
          ...SAMPLE_ARTICLE,
          rank: 6,
          generation: "extractive",
          whyItMatters: undefined,
          keyTakeaways: [],
        }}
        isBookmarked={false}
        onToggleBookmark={() => {}}
      />
    );

    expect(screen.getByText("#6")).toBeInTheDocument();
    expect(screen.getByText("Extract")).toBeInTheDocument();
    expect(screen.queryByText(/Why it matters:/i)).not.toBeInTheDocument();
    expect(screen.getByText("Why ranked #6")).toBeInTheDocument();
  });
});
