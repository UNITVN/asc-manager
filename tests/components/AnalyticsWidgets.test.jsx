import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BreakdownTable from "../../src/components/analytics/BreakdownTable.jsx";
import RangePicker from "../../src/components/analytics/RangePicker.jsx";
import AnalyticsSetupBanner from "../../src/components/analytics/AnalyticsSetupBanner.jsx";

describe("BreakdownTable", () => {
  const rows = Array.from({ length: 12 }, (_, i) => ({ key: `K${i}`, impressions: i, downloads: 1 }));
  const columns = [
    { key: "impressions", label: "Impressions", format: "count" },
    { key: "downloads", label: "Downloads", format: "count" },
  ];

  it("sorts by the first column and limits rows until Show all", async () => {
    render(<BreakdownTable title="By Source" rows={rows} columns={columns} limit={10} />);
    const body = screen.getAllByRole("row").slice(1);
    expect(body).toHaveLength(10);
    expect(body[0]).toHaveTextContent("K11");
    await userEvent.click(screen.getByRole("button", { name: "Show all" }));
    expect(screen.getAllByRole("row").slice(1)).toHaveLength(12);
  });

  it("maps territory codes to names", () => {
    render(<BreakdownTable title="By Territory" rows={[{ key: "US", impressions: 1 }]} columns={columns.slice(0, 1)} territory />);
    expect(screen.getByText("United States")).toBeInTheDocument();
  });

  it("renders nothing when there are no rows", () => {
    const { container } = render(<BreakdownTable title="x" rows={[]} columns={columns} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("RangePicker", () => {
  it("selects a preset", async () => {
    const onChange = vi.fn();
    render(<RangePicker value={{ days: 30 }} onChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: "7d" }));
    expect(onChange).toHaveBeenCalledWith({ days: 7 });
  });

  it("shows the dates a preset resolved to, and follows them when they change", () => {
    const { rerender } = render(
      <RangePicker value={{ days: 30 }} resolved={{ from: "2026-11-06", to: "2026-12-05" }} onChange={() => {}} />,
    );
    expect(screen.getByLabelText("From")).toHaveValue("2026-11-06");
    expect(screen.getByLabelText("To")).toHaveValue("2026-12-05");
    rerender(<RangePicker value={{ days: 7 }} resolved={{ from: "2026-11-29", to: "2026-12-05" }} onChange={() => {}} />);
    expect(screen.getByLabelText("From")).toHaveValue("2026-11-29");
  });

  it("rejects custom ranges over 90 days", () => {
    const onChange = vi.fn();
    render(<RangePicker value={{ days: 30 }} onChange={onChange} />);
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2026-01-01" } });
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2026-12-01" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(screen.getByText("Range is limited to 90 days")).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("applies a valid custom range", () => {
    const onChange = vi.fn();
    render(<RangePicker value={{ days: 30 }} onChange={onChange} />);
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2026-11-01" } });
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2026-11-30" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(onChange).toHaveBeenCalledWith({ from: "2026-11-01", to: "2026-11-30" });
  });
});

describe("AnalyticsSetupBanner", () => {
  it("offers Enable to editors when not requested", async () => {
    const onEnable = vi.fn();
    render(<AnalyticsSetupBanner state="not_requested" canEnable onEnable={onEnable} />);
    await userEvent.click(screen.getByRole("button", { name: "Enable App Analytics" }));
    expect(onEnable).toHaveBeenCalled();
  });

  it("hides Enable from viewers", () => {
    render(<AnalyticsSetupBanner state="not_requested" canEnable={false} />);
    expect(screen.queryByRole("button", { name: "Enable App Analytics" })).not.toBeInTheDocument();
  });

  it("explains the Admin role on access denied", () => {
    render(<AnalyticsSetupBanner error={{ code: "ANALYTICS_ACCESS_DENIED" }} />);
    expect(screen.getByText(/needs the Admin role/)).toBeInTheDocument();
  });

  it("renders nothing when ready", () => {
    const { container } = render(<AnalyticsSetupBanner state="ready" />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("final review", () => {
  it("I5: stopped requests offer Re-enable", async () => {
    const onEnable = vi.fn();
    render(<AnalyticsSetupBanner state="stopped" canEnable onEnable={onEnable} />);
    expect(screen.getByText(/stopped/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Re-enable App Analytics" }));
    expect(onEnable).toHaveBeenCalled();
  });
});

describe("BreakdownTable on narrow screens", () => {
  it("lets a wide table scroll sideways instead of clipping columns", () => {
    render(<BreakdownTable title="Territory" rows={[{ key: "VN", impressions: 1 }]} columns={[{ key: "impressions", label: "Impressions", format: "count" }]} />);
    expect(screen.getByRole("table").parentElement).toHaveClass("overflow-x-auto");
  });
});
