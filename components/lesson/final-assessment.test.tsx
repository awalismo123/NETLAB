// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { FinalAssessment } from "@/components/lesson/final-assessment";
import { communicationLesson } from "@/content/lessons/en/how-two-computers-communicate";

describe("final lesson assessment", () => {
  afterEach(() => {
    cleanup();
  });

  it("requires all answers and reports a local checkpoint only after correct reasoning", async () => {
    const user = userEvent.setup();
    render(<FinalAssessment questions={communicationLesson.finalAssessment} />);

    expect(screen.getByRole("button", { name: "Check assessment" })).toHaveProperty(
      "disabled",
      true,
    );

    await user.click(screen.getByRole("radio", { name: "Destination MAC" }));
    await user.click(
      screen.getByRole("radio", {
        name: "To discover PC B's local MAC address from its IPv4 address",
      }),
    );
    await user.click(
      screen.getByRole("radio", {
        name: "They appear on different IPv4 networks and this topology has no gateway",
      }),
    );
    await user.click(screen.getByRole("button", { name: "Check assessment" }));

    expect(screen.getByText("Checkpoint complete")).toBeTruthy();
    expect(screen.getByText(/You connected the layers/)).toBeTruthy();
  });
});
