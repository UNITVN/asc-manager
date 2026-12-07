import { useState } from "react";
import { ANALYTICS_NAV, ANALYTICS_SECTIONS } from "../lib/analyticsNav.js";
import NavIcon from "./analytics/NavIcon.jsx";

export { ANALYTICS_SECTIONS };

const isDisabled = (item, features) => Boolean(item.feature) && !features?.[item.feature];

function Chevron({ open }) {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"
      className={`ml-auto transition-transform ${open ? "" : "-rotate-90"}`}>
      <path d="M3 4.5l3 3 3-3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ItemButton({ item, active, disabled, onSelect, indent }) {
  return (
    <button
      type="button"
      aria-disabled={disabled ? "true" : undefined}
      aria-current={active ? "page" : undefined}
      onClick={() => !disabled && onSelect(item.id)}
      className={`w-full flex items-center gap-2.5 text-left py-2 rounded-full text-[14px] border-none font-sans transition-colors ${
        indent ? "pl-[42px] pr-3" : "px-3"
      } ${
        disabled
          ? "bg-transparent text-dark-phantom cursor-default"
          : active
            ? "bg-dark-hover text-dark-text font-medium cursor-pointer"
            : "bg-transparent text-dark-dim hover:bg-dark-hover/60 hover:text-dark-text cursor-pointer"
      }`}
    >
      {item.icon && <NavIcon name={item.icon} />}
      {item.label}
    </button>
  );
}

/** App Store Connect-style analytics navigation: top items, collapsible groups, dividers between blocks. */
export default function AnalyticsSidebar({ active, features, onSelect, isMobile }) {
  const [collapsed, setCollapsed] = useState({});

  if (isMobile) {
    const items = ANALYTICS_SECTIONS.filter((s) => !isDisabled(s, features));
    return (
      <div className="flex gap-1 overflow-x-auto pb-3 border-b border-dark-border mb-4 -mx-1 px-1">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-[12px] font-semibold border-none cursor-pointer font-sans ${
              active === item.id ? "bg-accent text-white" : "bg-dark-surface text-dark-dim border border-dark-border"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    );
  }

  return (
    <nav className="w-[240px] shrink-0 pr-4 pt-1">
      <ul className="list-none m-0 p-0">
        {ANALYTICS_NAV.map((node, index) => {
          const divider = index > 0 ? "border-t border-dark-border mt-2 pt-2" : "";
          if (!node.items) {
            return (
              <li key={node.id} className={divider}>
                <ItemButton item={node} active={active === node.id} onSelect={onSelect} />
              </li>
            );
          }
          const containsActive = node.items.some((i) => i.id === active);
          const open = containsActive || !collapsed[node.group];
          return (
            <li key={node.group} className={divider}>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setCollapsed((c) => ({ ...c, [node.group]: open }))}
                className="w-full flex items-center gap-2.5 text-left px-3 py-2 rounded-full text-[14px] border-none font-sans bg-transparent text-dark-dim hover:text-dark-text cursor-pointer"
              >
                <NavIcon name={node.icon} />
                {node.label}
                <Chevron open={open} />
              </button>
              {open && (
                <ul className="list-none m-0 p-0">
                  {node.items.map((item) => (
                    <li key={item.id}>
                      <ItemButton
                        item={item}
                        indent
                        active={active === item.id}
                        disabled={isDisabled(item, features)}
                        onSelect={onSelect}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
