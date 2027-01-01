// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MoreStoriesTeaser } from "@/components/MoreStoriesTeaser";
import type { MoreStory } from "@/types/edition";

afterEach(() => cleanup());

const SAMPLE_STORIES: MoreStory[] = [
  {
    id: "t-1",
    headline: "Open-weights model hits new coding benchmark",
    originalUrl: "https://example.com/model-bench",
    publisher: "Model Weekly",
    publishedAt: "2026-12-27T11:00:00.000Z",
    tags: ["Models"],
  },
  {
    id: "t-2",
    headline: "Next-gen H200 cluster pricing update",
    originalUrl: "https://example.com/h200-pricing",
    publisher: "Chip Wire",
    publishedAt: "2026-12-27T10:00:00.000Z",
    tags: ["GPU"],
  },
  {
    id: "t-3",
    headline: "CUDA memory optimization lands for training",
    originalUrl: "https://example.com/cuda-mem",
    publisher: "Dev Digest",
    publishedAt: "2026-12-27T09:00:00.000Z",
    tags: ["Models", "GPU"],
  },
  {
    id: "t-4",
    headline: "Fourth older story should not appear in preview",
    originalUrl: "https://example.com/fourth-story",
    publisher: "Older News",
    publishedAt: "2026-12-27T08:00:00.000Z",
    tags: ["Models"],
  },
];

describe("MoreStoriesTeaser component", () => {
  it("renders total count, non-zero topic badges, top 3 preview stories, safe links, and CTA to /more", () => {
    render(<MoreStoriesTeaser stories={SAMPLE_STORIES} />);

    expect(screen.getByRole("heading", { name: "More stories" })).toBeInTheDocument();
    expect(
      screen.getByText(/4 extra headlines from the last 48 hours beyond today’s Top 10\./i)
    ).toBeInTheDocument();

    const cta = screen.getByRole("link", { name: /Browse all 4 stories/i });
    expect(cta).toHaveAttribute("href", "/more");

    const topicSummary = screen.getByRole("list", { name: "More stories topic summary" });
    expect(within(topicSummary).getByText("Models")).toBeInTheDocument();
    expect(within(topicSummary).getByText("GPU")).toBeInTheDocument();
    expect(within(topicSummary).queryByText("Security")).not.toBeInTheDocument();

    const firstLink = screen.getByRole("link", {
      name: /Open-weights model hits new coding benchmark/i,
    });
    expect(firstLink).toHaveAttribute("href", "https://example.com/model-bench");
    expect(firstLink).toHaveAttribute("target", "_blank");
    expect(firstLink).toHaveAttribute("rel", "noopener noreferrer");

    expect(screen.getByText(/Next-gen H200 cluster pricing update/i)).toBeInTheDocument();
    expect(screen.getByText(/CUDA memory optimization lands for training/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/Fourth older story should not appear in preview/i)
    ).not.toBeInTheDocument();
  });

  it("omits unsafe javascript: URLs while keeping headline text", () => {
    render(
      <MoreStoriesTeaser
        stories={[
          {
            id: "unsafe-1",
            headline: "Unsafe story headline",
            originalUrl: "javascript:alert(1)",
            publisher: "Untrusted",
            publishedAt: "2026-12-27T11:00:00.000Z",
            tags: ["Security"],
          },
        ]}
      />
    );

    expect(screen.getByText("Unsafe story headline")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Unsafe story headline/i })
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/1 extra headline from the last 48 hours beyond today’s Top 10\./i)
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Browse 1 story/i })).toHaveAttribute(
      "href",
      "/more"
    );
  });

  it("renders graceful empty state when stories is empty", () => {
    render(<MoreStoriesTeaser stories={[]} />);

    expect(
      screen.getByText(/Additional headlines from the last 48 hours appear here after the next scheduled refresh\./i)
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Browse more stories/i })).toHaveAttribute(
      "href",
      "/more"
    );
    expect(
      screen.queryByRole("list", { name: "More stories topic summary" })
    ).not.toBeInTheDocument();
  });
});
