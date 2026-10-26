import { describe, test, expect } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import Tooltip from "../../src/components/Tooltip";

const content = (
  <p>
    A definition, with a <a href="https://example.org/term">link</a> in it.
  </p>
);

function renderTooltip() {
  return render(
    <Tooltip content={content}>
      <span>CA1 field of hippocampus</span>
    </Tooltip>
  );
}

describe("Tooltip component", () => {
  test("shows nothing until asked", () => {
    renderTooltip();
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  test("opens on hover, with its content as markup rather than text", () => {
    const { container } = renderTooltip();
    fireEvent.mouseEnter(container.querySelector(".tooltip"));

    const bubble = screen.getByRole("tooltip");
    expect(bubble).toBeDefined();
    // The whole point of not using eds-tooltip: a link survives into the bubble.
    expect(bubble.querySelector("a").getAttribute("href")).toBe("https://example.org/term");
  });

  test("opens on keyboard focus, so the definition is reachable without a pointer", () => {
    const { container } = renderTooltip();
    const trigger = container.querySelector(".tooltip__trigger");

    expect(trigger.tabIndex).toBe(0);
    fireEvent.focus(trigger);
    expect(screen.getByRole("tooltip")).toBeDefined();
  });

  test("closes on Escape", () => {
    const { container } = renderTooltip();
    const trigger = container.querySelector(".tooltip__trigger");

    fireEvent.focus(trigger);
    expect(screen.getByRole("tooltip")).toBeDefined();

    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  test("stays open briefly after the pointer leaves, so the bubble can be reached", async () => {
    const { container } = renderTooltip();
    const wrapper = container.querySelector(".tooltip");

    fireEvent.mouseEnter(wrapper);
    fireEvent.mouseLeave(wrapper);
    // Still there immediately: closing is deferred so the pointer can travel into it.
    expect(screen.queryByRole("tooltip")).not.toBeNull();

    await waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull(), { timeout: 2000 });
  });

  test("a pointer returning before the delay elapses keeps it open", async () => {
    const { container } = renderTooltip();
    const wrapper = container.querySelector(".tooltip");

    fireEvent.mouseEnter(wrapper);
    fireEvent.mouseLeave(wrapper);
    fireEvent.mouseEnter(wrapper);

    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(screen.queryByRole("tooltip")).not.toBeNull();
  });
});
