// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CategoryFilter } from "@/components/CategoryFilter";

afterEach(() => cleanup());

describe("CategoryFilter component", () => {
  it("renders all categories, displays counts, and notifies on selection", () => {
    const onSelect = vi.fn();
    render(
      <CategoryFilter
        selected="All"
        counts={{ Models: 3, Research: 2 }}
        savedCount={1}
        onSelect={onSelect}
      />
    );

    const allButton = screen.getByRole("button", { name: "All" });
    expect(allButton).toHaveAttribute("aria-pressed", "true");

    const modelsButton = screen.getByRole("button", { name: /Models/i });
    fireEvent.click(modelsButton);
    expect(onSelect).toHaveBeenCalledWith("Models");

    const savedButton = screen.getByRole("button", { name: /Saved \(1\)/i });
    fireEvent.click(savedButton);
    expect(onSelect).toHaveBeenCalledWith("Saved");
  });
});
