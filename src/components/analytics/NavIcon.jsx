const PATHS = {
  grid: "M3 3h4v4H3zM9 3h4v4H9zM3 9h4v4H3zM9 9h4v4H9z",
  person: "M8 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM3 13.5c.6-2.3 2.6-3.5 5-3.5s4.4 1.2 5 3.5",
  card: "M2 4h12v8H2zM2 6.5h12",
  pulse: "M1.5 8h3l1.5-4 3 8 1.5-4h4",
  chart: "M2 13h12M3 11l3-4 3 2 4-5",
};

/** 16px stroke icon for the analytics sidebar. */
export default function NavIcon({ name }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <path d={PATHS[name]} />
    </svg>
  );
}
