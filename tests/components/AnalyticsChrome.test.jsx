import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AnalyticsSidebar from "../../src/components/AnalyticsSidebar.jsx";
import FilterBar from "../../src/components/analytics/FilterBar.jsx";
import { sectionFilterDims } from "../../src/lib/analyticsNav.js";

function navLabels() {
  return within(screen.getByRole("navigation")).getAllByRole("button").map((b) => b.textContent.trim());
}

describe("AnalyticsSidebar", () => {
  it("renders groups in ASC order with In-App Events disabled when features.inAppEvents is false", () => {
    render(<AnalyticsSidebar active="overview" features={{ inAppEvents: false }} onSelect={() => {}} />);
    expect(navLabels()).toEqual([
      "Overview",
      "Acquisition", "Sources", "Product Pages", "In-App Events", "Campaigns",
      "Monetization", "Sales", "Subscriptions", "Cohorts", "Offers",
      "Retention", "Metrics",
    ]);
    expect(screen.getByRole("button", { name: "In-App Events" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("button", { name: "Sources" })).not.toHaveAttribute("aria-disabled", "true");
  });

  it("enables In-App Events when the feature is on", () => {
    render(<AnalyticsSidebar active="overview" features={{ inAppEvents: true }} onSelect={() => {}} />);
    expect(screen.getByRole("button", { name: "In-App Events" })).not.toHaveAttribute("aria-disabled", "true");
  });

  it("clicking a disabled item does not navigate", async () => {
    const onSelect = vi.fn();
    render(<AnalyticsSidebar active="overview" features={{}} onSelect={onSelect} />);
    await userEvent.click(screen.getByRole("button", { name: "In-App Events" }));
    expect(onSelect).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Cohorts" }));
    expect(onSelect).toHaveBeenCalledWith("cohorts");
  });

  it("marks the active item", () => {
    render(<AnalyticsSidebar active="retention" features={{}} onSelect={() => {}} />);
    expect(screen.getByRole("button", { name: "Retention" })).toHaveAttribute("aria-current", "page");
  });

  it("collapsing Acquisition hides its items, but not when the active section is inside it", async () => {
    const { rerender } = render(<AnalyticsSidebar active="overview" features={{}} onSelect={() => {}} />);
    const group = screen.getByRole("button", { name: "Acquisition" });
    expect(group).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(group);
    expect(group).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: "Sources" })).not.toBeInTheDocument();
    rerender(<AnalyticsSidebar active="campaigns" features={{}} onSelect={() => {}} />);
    expect(screen.getByRole("button", { name: "Campaigns" })).toBeInTheDocument();
  });

  it("mobile pills leave out disabled items", () => {
    render(<AnalyticsSidebar active="overview" features={{ inAppEvents: false }} onSelect={() => {}} isMobile />);
    expect(screen.queryByRole("button", { name: "In-App Events" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retention" })).toBeInTheDocument();
  });
});

function FilterHarness({ onChange = () => {}, supported = ["territory", "device"] }) {
  const [value, setValue] = useState({});
  return (
    <FilterBar
      value={value}
      supported={supported}
      options={{ territory: ["US", "VN"], device: ["iPhone"] }}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
}

describe("FilterBar", () => {
  it("Add Filter → Territory → VN emits {territory:[\"VN\"]} and shows a removable chip", async () => {
    const onChange = vi.fn();
    render(<FilterHarness onChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Add Filter" }));
    await userEvent.click(screen.getByRole("button", { name: "Territory" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "VN" }));
    expect(onChange).toHaveBeenLastCalledWith({ territory: ["VN"] });
    expect(screen.getByText("Territory: VN")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Remove Territory filter" }));
    expect(onChange).toHaveBeenLastCalledWith({});
    expect(screen.queryByText("Territory: VN")).not.toBeInTheDocument();
  });

  it("selecting two values joins them in the chip", async () => {
    render(<FilterHarness />);
    await userEvent.click(screen.getByRole("button", { name: "Add Filter" }));
    await userEvent.click(screen.getByRole("button", { name: "Territory" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "US" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "VN" }));
    expect(screen.getByText("Territory: US, VN")).toBeInTheDocument();
  });

  it("only offers supported dimensions", async () => {
    render(<FilterHarness supported={["device"]} />);
    await userEvent.click(screen.getByRole("button", { name: "Add Filter" }));
    expect(screen.queryByRole("button", { name: "Territory" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Device" })).toBeInTheDocument();
  });

  it("renders nothing when no dimension is supported", () => {
    const { container } = render(<FilterBar value={{}} supported={[]} options={{}} onChange={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("sectionFilterDims", () => {
  it("matches the dims each section's data can be filtered by", () => {
    expect(sectionFilterDims("overview")).toEqual(["territory", "device", "platformVersion", "appVersion", "sourceType", "pageType"]);
    // Detailed reports have no Device column; Sources' kinds have no App Version.
    expect(sectionFilterDims("campaigns")).toEqual(["territory", "pageType", "sourceType"]);
    expect(sectionFilterDims("sources")).toEqual(["territory", "device", "platformVersion", "sourceType", "pageType"]);
    expect(sectionFilterDims("cohorts")).toEqual(["territory", "device", "sourceType"]);
    expect(sectionFilterDims("retention")).toEqual(["appVersion", "device", "platformVersion", "territory", "sourceType"]);
    expect(sectionFilterDims("sales")).toEqual(["territory", "device"]);
    expect(sectionFilterDims("offers")).toEqual(["territory"]);
  });
});
