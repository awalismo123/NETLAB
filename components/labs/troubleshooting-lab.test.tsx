// @vitest-environment jsdom

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@xyflow/react", async () => {
  const React = await import("react");

  type FlowNode = {
    readonly id: string;
    readonly type?: string;
    readonly data: Record<string, unknown>;
  };
  type FlowNodeComponent = (props: { readonly data: Record<string, unknown> }) => React.ReactNode;

  function ReactFlow({
    nodes,
    nodeTypes,
  }: {
    readonly nodes: readonly FlowNode[];
    readonly nodeTypes: Record<string, FlowNodeComponent>;
  }) {
    return React.createElement(
      "div",
      { "data-testid": "react-flow" },
      nodes.map((node) => {
        const NodeComponent = node.type ? nodeTypes[node.type] : undefined;
        return NodeComponent
          ? React.createElement(NodeComponent, { data: node.data, key: node.id })
          : null;
      }),
    );
  }

  return {
    Background: () => null,
    Controls: () => null,
    Handle: () => null,
    Position: { Bottom: "bottom", Left: "left", Right: "right", Top: "top" },
    ReactFlow,
  };
});

import { TroubleshootingLab } from "@/components/labs/troubleshooting-lab";
import { twoPcSwitchTroubleshooting } from "@/content/labs/en/two-pc-switch-troubleshooting";

function mockMatchMedia() {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: (query: string) => ({
      addEventListener: vi.fn(),
      addListener: vi.fn(),
      dispatchEvent: vi.fn(),
      matches: false,
      media: query,
      onchange: null,
      removeEventListener: vi.fn(),
      removeListener: vi.fn(),
    }),
    writable: true,
  });
}

describe("troubleshooting lab interactions", () => {
  beforeEach(() => {
    mockMatchMedia();
  });

  afterEach(() => {
    cleanup();
  });

  it("starts with the faulty address hidden behind inspection and reveals hints progressively", async () => {
    const user = userEvent.setup();
    render(<TroubleshootingLab locale="en" />);

    await user.click(screen.getByRole("button", { name: "Inspect PC B" }));
    expect(screen.getByDisplayValue(twoPcSwitchTroubleshooting.faultyAddress)).toBeTruthy();
    expect(screen.queryByText(twoPcSwitchTroubleshooting.hints[0]?.text ?? "")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Reveal hint 1" }));
    expect(screen.getByText(twoPcSwitchTroubleshooting.hints[0]?.text ?? "")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reveal hint 2" })).toBeTruthy();
    expect(screen.queryByText(twoPcSwitchTroubleshooting.hints[2]?.text ?? "")).toBeNull();
  });

  it("requires an engine failure, repair, and successful ping before completion", async () => {
    const user = userEvent.setup();
    render(<TroubleshootingLab locale="en" />);

    await user.click(screen.getByRole("checkbox", { name: "Reduced motion" }));
    await user.click(screen.getByRole("button", { name: "Send ping" }));
    await waitFor(
      () => {
        expect(screen.getByRole("heading", { name: "Failure observed" })).toBeTruthy();
        expect(screen.getByText("No gateway available")).toBeTruthy();
      },
      { timeout: 10_000 },
    );
    expect(screen.queryByText(/Lab complete · the engine reports/)).toBeNull();

    await user.click(screen.getByRole("button", { name: "Inspect PC B" }));
    const address = screen.getByDisplayValue(twoPcSwitchTroubleshooting.faultyAddress);
    await user.clear(address);
    await user.type(address, twoPcSwitchTroubleshooting.correctAddress);
    await user.click(screen.getByRole("button", { name: "Apply configuration" }));
    expect(screen.getByRole("heading", { name: "Configuration repaired" })).toBeTruthy();
    expect(screen.queryByText(/Lab complete · the engine reports/)).toBeNull();

    await user.click(screen.getByRole("button", { name: "Send ping" }));
    await waitFor(
      () => {
        expect(screen.getByRole("heading", { name: "Lab complete" })).toBeTruthy();
        expect(
          screen.getByText(/Lab complete · the engine reports a successful ping/),
        ).toBeTruthy();
      },
      { timeout: 10_000 },
    );
    expect(screen.getByText("ARP request and reply were observed")).toBeTruthy();
    expect(screen.getByText("ICMP completed successfully")).toBeTruthy();
  });

  it("uses reset to return the UI to the original faulty configuration", async () => {
    const user = userEvent.setup();
    render(<TroubleshootingLab locale="en" />);

    await user.click(screen.getByRole("button", { name: "Inspect PC B" }));
    const address = screen.getByDisplayValue(twoPcSwitchTroubleshooting.faultyAddress);
    await user.clear(address);
    await user.type(address, twoPcSwitchTroubleshooting.correctAddress);
    await user.click(screen.getByRole("button", { name: "Apply configuration" }));
    await user.click(screen.getByRole("button", { name: "Reset" }));

    await user.click(screen.getByRole("button", { name: "Inspect PC B" }));
    expect(screen.getByDisplayValue(twoPcSwitchTroubleshooting.faultyAddress)).toBeTruthy();
    expect(screen.queryByText(/Lab complete · the engine reports/)).toBeNull();
    expect(screen.getByRole("heading", { name: "Investigation ready" })).toBeTruthy();
  });
});
