import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ResultComparison } from "./result-comparison";

describe("ResultComparison", () => {
  it("shows the before and AI result images with a download link", () => {
    render(<ResultComparison beforeUrl="/person.jpg" afterUrl="/result.png" />);

    expect(screen.getByAltText("试穿前的人物照片")).toHaveAttribute("src", "/person.jpg");
    expect(screen.getByAltText("AI 试穿后的效果")).toHaveAttribute("src", "/result.png");
    expect(screen.getByRole("link", { name: /保存高清结果/ })).toHaveAttribute("href", "/result.png");
  });
});
