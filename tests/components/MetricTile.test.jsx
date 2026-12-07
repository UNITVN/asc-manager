import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MetricTile from "../../src/components/analytics/MetricTile.jsx";

describe("MetricTile", () => {
  it("shows value and +10.0% change", () => {
    render(<MetricTile label="Impressions" value={1100} previous={1000} format="count" />);
    expect(screen.getByText("Impressions")).toBeInTheDocument();
    expect(screen.getByText("1,100")).toBeInTheDocument();
    const delta = screen.getByText("+10.0%");
    expect(delta).toHaveClass("text-success");
  });

  it("inverts color when invertDelta", () => {
    render(<MetricTile label="Crashes" value={11} previous={10} format="count" invertDelta />);
    expect(screen.getByText("+10.0%")).toHaveClass("text-danger");
  });

  it("renders unavailable reason instead of value", () => {
    render(
      <MetricTile label="Sessions" value={null} previous={null} format="count" unavailableReason="analytics_pending" />,
    );
    expect(screen.getByText(/preparing reports/i)).toBeInTheDocument();
    expect(screen.queryByText("—")).not.toBeInTheDocument();
  });

  it("calls onSelect on click", async () => {
    const onSelect = vi.fn();
    render(<MetricTile label="Impressions" value={1} previous={1} format="count" onSelect={onSelect} />);
    await userEvent.click(screen.getByRole("button", { name: /Impressions/ }));
    expect(onSelect).toHaveBeenCalled();
  });

  it("marks the selected tile", () => {
    render(<MetricTile label="Impressions" value={1} previous={1} format="count" selected />);
    expect(screen.getByRole("button", { name: /Impressions/ })).toHaveAttribute("aria-pressed", "true");
  });
});
