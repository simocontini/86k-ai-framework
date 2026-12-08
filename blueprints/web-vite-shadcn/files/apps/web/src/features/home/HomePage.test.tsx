import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HomePage } from "./HomePage.tsx";

describe("HomePage", () => {
  it("renders the product heading and the next step", () => {
    render(<HomePage />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).not.toBe("");
    expect(screen.getByText("docs/features")).toBeTruthy();
  });
});
