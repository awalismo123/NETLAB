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

import { NetworkSimulator } from "@/components/simulator/network-simulator";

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

describe("network simulator interactions", () => {
  beforeEach(() => {
    mockMatchMedia();
  });

  afterEach(() => {
    cleanup();
  });

  function renderSimulator() {
    const user = userEvent.setup();
    render(<NetworkSimulator />);
    return user;
  }

  async function completeCurrentRun() {
    await waitFor(
      () => {
        expect(screen.getByText("Ping completed")).toBeTruthy();
      },
      { timeout: 10_000 },
    );
  }

  it("sends a ping through the engine and preserves causal event order", async () => {
    const user = renderSimulator();

    await user.click(screen.getByRole("checkbox", { name: "Reduced motion" }));
    await user.click(screen.getByRole("button", { name: "Send ping" }));
    expect(screen.getByText("Command accepted")).toBeTruthy();

    await completeCurrentRun();

    const timeline = screen.getByRole("list", { name: "Simulation event timeline" });
    const timelineText = timeline.textContent ?? "";
    expect(timelineText).toContain("ARP request broadcast");
    expect(timelineText).toContain("ICMP Echo Request");
    expect(timelineText).toContain("Ping completed");
    expect(timelineText.indexOf("ARP request broadcast")).toBeLessThan(
      timelineText.indexOf("ICMP Echo Request"),
    );
    expect(timelineText.indexOf("ICMP Echo Request")).toBeLessThan(
      timelineText.indexOf("Ping completed"),
    );
  });

  it("supports pause, one-event stepping, run/continue, and reset", async () => {
    const user = renderSimulator();

    await user.click(screen.getByRole("checkbox", { name: "Reduced motion" }));
    await user.click(screen.getByRole("button", { name: "Send ping" }));
    await user.click(screen.getByRole("button", { name: "Pause" }));
    const pausedEventCount = screen.getByText(/^\d+ events$/).textContent;
    await new Promise((resolve) => setTimeout(resolve, 300));

    expect(screen.getByRole("button", { name: "Pause" })).toHaveProperty("disabled", true);
    expect(screen.getByText("Command accepted")).toBeTruthy();
    expect(screen.getByText(pausedEventCount ?? "")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Step" }));
    expect(screen.getByText("IPv4 decision validated")).toBeTruthy();
    expect(screen.getByText("One engine event processed")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Run / continue" }));
    await completeCurrentRun();
    expect(screen.getByText("Ping completed")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByText("Experiment reset")).toBeTruthy();
    expect(screen.getByText("0 events")).toBeTruthy();
    expect(
      screen.getByText(
        "Empty. A first local ping will populate this after a successful ARP reply.",
      ),
    ).toBeTruthy();
    expect(screen.getByDisplayValue("192.168.10.10")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Inspect Ethernet switch" }));
    expect(screen.getByText("0 learned entries")).toBeTruthy();
    expect(
      screen.getByText(
        "Empty. The switch learns source MAC addresses when the first frame enters a port.",
      ),
    ).toBeTruthy();
  });

  it("selects devices and events from keyboard-operable controls", async () => {
    const user = renderSimulator();
    const pcB = screen.getByRole("button", { name: "Inspect PC B" });

    pcB.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("heading", { name: "PC B" })).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Send ping" }));
    await user.click(screen.getByRole("button", { name: "Pause" }));
    await user.click(screen.getByRole("button", { name: "Step" }));

    const eventButton = screen.getByRole("button", { name: /IPv4 decision validated/ });
    eventButton.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("heading", { name: "IPv4 decision validated" })).toBeTruthy();
  });

  it("shows engine validation feedback for invalid IPv4 configuration", async () => {
    const user = renderSimulator();
    const address = screen.getByDisplayValue("192.168.10.10");

    await user.clear(address);
    await user.type(address, "999.999.1.10");
    await user.click(screen.getByRole("button", { name: "Apply configuration" }));

    expect(screen.getByText("Configuration rejected")).toBeTruthy();
    expect(screen.getByText("invalid_ipv4")).toBeTruthy();
    expect(screen.getByDisplayValue("999.999.1.10")).toBeTruthy();
  });

  it("displays a down-interface failure from the engine trace", async () => {
    const user = renderSimulator();

    await user.selectOptions(screen.getByLabelText("Ethernet interface state"), "down");
    await user.click(screen.getByRole("button", { name: "Apply configuration" }));
    await user.click(screen.getByRole("button", { name: "Send ping" }));
    await user.click(screen.getByRole("button", { name: "Pause" }));
    await user.click(screen.getByRole("button", { name: "Run / continue" }));
    await waitFor(
      () => {
        expect(screen.getByText("Ping failed")).toBeTruthy();
      },
      { timeout: 10_000 },
    );

    expect(screen.getByText("ARP failed")).toBeTruthy();
    expect(screen.getByText("Ping failed")).toBeTruthy();
  });

  it("displays a no-gateway failure when the mask makes the destination remote", async () => {
    const user = renderSimulator();

    await user.click(screen.getByRole("checkbox", { name: "Reduced motion" }));
    const mask = screen.getByDisplayValue("255.255.255.0");
    await user.clear(mask);
    await user.type(mask, "255.255.255.255");
    await user.click(screen.getByRole("button", { name: "Apply configuration" }));
    await user.click(screen.getByRole("button", { name: "Send ping" }));
    await user.click(screen.getByRole("button", { name: "Pause" }));
    await user.click(screen.getByRole("button", { name: "Run / continue" }));
    await waitFor(
      () => {
        expect(screen.getByText("No gateway available")).toBeTruthy();
      },
      { timeout: 10_000 },
    );

    expect(screen.getAllByText("Ping failed").length).toBeGreaterThan(0);
  });
});
