// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SearchBar } from "@/components/SearchBar";

afterEach(() => cleanup());

describe("SearchBar component", () => {
  it("updates search query on input and clears when clear button is clicked", () => {
    const onChange = vi.fn();
    render(<SearchBar value="gemini" onChange={onChange} />);

    const input = screen.getByLabelText("Search AI stories");
    expect(input).toHaveValue("gemini");

    fireEvent.change(input, { target: { value: "claude" } });
    expect(onChange).toHaveBeenCalledWith("claude");

    const clearBtn = screen.getByRole("button", { name: "Clear search query" });
    fireEvent.click(clearBtn);
    expect(onChange).toHaveBeenCalledWith("");
  });
});
