// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EmptyState } from "@/components/EmptyState";

afterEach(() => cleanup());

describe("EmptyState component", () => {
  it("renders title, description, and invokes action callback", () => {
    const onAction = vi.fn();
    render(
      <EmptyState
        title="No matching stories"
        description="Try resetting your active filters."
        actionLabel="Reset filters"
        onAction={onAction}
      />
    );

    expect(screen.getByText("No matching stories")).toBeInTheDocument();
    expect(screen.getByText("Try resetting your active filters.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reset filters" }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
