// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MoreStoriesList } from "@/components/MoreStoriesList";
import type { MoreStory } from "@/types/edition";

afterEach(() => cleanup());

const SAMPLE_STORIES: MoreStory[] = [
  {
    id: "story-1",
    headline: "New open-weights LLM released for local inference",
    originalUrl: "https://example.com/llm-release",
    publisher: "Example AI",
    publishedAt: "2026-12-27T10:00:00.000Z",
    tags: ["Models"],
  },
  {
    id: "story-2",
    headline: "AMD announces next-gen AI GPU roadmap",
    originalUrl: "https://example.com/amd-gpu",
    publisher: "Chip Weekly",
    publishedAt: "2026-12-27T09:00:00.000Z",
    tags: ["GPU"],
  },
  {
    id: "story-3",
    headline: "Security researchers disclose model weight leak vulnerability",
    originalUrl: "https://example.com/security-leak",
    publisher: "SecBrief",
    publishedAt: "2026-12-27T08:00:00.000Z",
    tags: ["Security"],
  },
  {
    id: "story-4",
    headline: "CUDA optimization speeds up Gemini-scale training",
    originalUrl: "https://example.com/cuda-opt",
    publisher: "Dev Digest",
    publishedAt: "2026-12-27T07:00:00.000Z",
    tags: ["Models", "GPU"],
  },
];

describe("MoreStoriesList component", () => {
  it("renders all stories with safe external links and topic counts", () => {
    render(<MoreStoriesList stories={SAMPLE_STORIES} />);

    expect(screen.getByRole("button", { name: /All\s*4/i })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: /Models\s*2/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /GPU\s*2/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Security\s*1/i })).toBeInTheDocument();

    const link = screen.getByRole("link", {
      name: /New open-weights LLM released for local inference/i,
    });
    expect(link).toHaveAttribute("href", "https://example.com/llm-release");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("filters stories by topic chip and restores all", () => {
    render(<MoreStoriesList stories={SAMPLE_STORIES} />);

    const gpuBtn = screen.getByRole("button", { name: /GPU\s*2/i });
    fireEvent.click(gpuBtn);

    expect(gpuBtn).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/AMD announces next-gen AI GPU roadmap/i)).toBeInTheDocument();
    expect(screen.getByText(/CUDA optimization speeds up Gemini-scale training/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/Security researchers disclose model weight leak vulnerability/i)
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Security\s*1/i }));
    expect(
      screen.getByText(/Security researchers disclose model weight leak vulnerability/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/AMD announces next-gen AI GPU roadmap/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /All\s*4/i }));
    expect(
      screen.getByText(/New open-weights LLM released for local inference/i)
    ).toBeInTheDocument();
  });

  it("omits unsafe links and shows empty states gracefully", () => {
    render(
      <MoreStoriesList
        stories={[
          {
            id: "bad-link",
            headline: "Story with unsafe url",
            originalUrl: "javascript:alert(1)",
            publisher: "Unsafe",
            publishedAt: "2026-12-27T06:00:00.000Z",
            tags: ["Models"],
          },
        ]}
      />
    );

    expect(screen.getByText("Story with unsafe url")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Story with unsafe url/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Security\s*0/i }));
    expect(screen.getByText("No Security headlines right now")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show all" }));
    expect(screen.getByText("Story with unsafe url")).toBeInTheDocument();

    cleanup();
    render(<MoreStoriesList stories={[]} />);
    expect(screen.getByText("No extra headlines yet")).toBeInTheDocument();
  });
});
