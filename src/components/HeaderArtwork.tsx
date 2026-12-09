import type { ReactNode } from "react";

type HeaderArtworkVariant =
  | "tiles"
  | "bars"
  | "steps"
  | "ledger"
  | "orders"
  | "route"
  | "woven"
  | "messages";

type HeaderArtworkProps = {
  variant: HeaderArtworkVariant;
  className?: string;
  compact?: boolean;
};

const artwork: Record<HeaderArtworkVariant, ReactNode> = {
  tiles: (
    <g>
      <rect x="13" y="12" width="17" height="17" rx="4" fill="#78C7B5" fillOpacity=".75" />
      <rect x="36" y="12" width="35" height="8" rx="3" fill="white" fillOpacity=".3" />
      <rect x="36" y="24" width="24" height="5" rx="2" fill="white" fillOpacity=".18" />
      <rect x="13" y="36" width="17" height="20" rx="4" fill="white" fillOpacity=".2" />
      <rect x="36" y="36" width="35" height="8" rx="3" fill="white" fillOpacity=".22" />
      <rect x="36" y="48" width="25" height="8" rx="3" fill="#78C7B5" fillOpacity=".55" />
    </g>
  ),
  bars: (
    <g>
      <rect x="14" y="35" width="8" height="21" rx="2" fill="white" fillOpacity=".35" />
      <rect x="28" y="25" width="8" height="31" rx="2" fill="#78C7B5" fillOpacity=".75" />
      <rect x="42" y="16" width="8" height="40" rx="2" fill="white" fillOpacity=".25" />
      <rect x="56" y="30" width="8" height="26" rx="2" fill="#F2C36B" fillOpacity=".65" />
    </g>
  ),
  steps: (
    <g>
      <rect x="13" y="43" width="14" height="13" rx="3" fill="white" fillOpacity=".22" />
      <rect x="29" y="34" width="14" height="22" rx="3" fill="#78C7B5" fillOpacity=".7" />
      <rect x="45" y="25" width="14" height="31" rx="3" fill="white" fillOpacity=".28" />
      <rect x="61" y="15" width="10" height="41" rx="3" fill="#F2C36B" fillOpacity=".65" />
    </g>
  ),
  ledger: (
    <g>
      <rect x="19" y="10" width="44" height="48" rx="5" fill="white" fillOpacity=".08" stroke="white" strokeOpacity=".38" />
      <path d="M51 10v12h12" fill="none" stroke="#78C7B5" strokeWidth="2" />
      <rect x="27" y="29" width="26" height="3" rx="1.5" fill="white" fillOpacity=".48" />
      <rect x="27" y="37" width="30" height="3" rx="1.5" fill="white" fillOpacity=".28" />
      <rect x="27" y="45" width="20" height="3" rx="1.5" fill="white" fillOpacity=".28" />
    </g>
  ),
  orders: (
    <g>
      <rect x="29" y="8" width="38" height="48" rx="6" fill="#78C7B5" fillOpacity=".42" />
      <rect x="20" y="13" width="39" height="49" rx="6" fill="white" fillOpacity=".2" stroke="white" strokeOpacity=".42" />
      <path d="M28 25h21M28 32h24M28 39h15" stroke="white" strokeOpacity=".62" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="49" cy="50" r="8" fill="#F2C36B" />
      <path d="m45.5 50 2.3 2.3 4.7-5" stroke="#102A4C" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  route: (
    <g>
      <path d="M25 21h28v18H39v12" fill="none" stroke="white" strokeOpacity=".42" strokeWidth="2" />
      <rect x="15" y="12" width="20" height="18" rx="4" fill="#78C7B5" fillOpacity=".65" />
      <rect x="49" y="12" width="20" height="18" rx="4" fill="white" fillOpacity=".28" />
      <rect x="29" y="42" width="20" height="15" rx="4" fill="#F2C36B" fillOpacity=".7" />
    </g>
  ),
  woven: (
    <g>
      <path d="M15 17h26v12H15zM45 17h24v12H45zM15 33h14v22H15zM33 33h36v8H33zM33 45h23v10H33z" fill="white" fillOpacity=".22" />
      <path d="M15 17h26v12H15zM33 45h23v10H33z" fill="#78C7B5" fillOpacity=".58" />
      <path d="M42 17v12M30 33v22M33 42h36" stroke="#102A4C" strokeOpacity=".4" strokeWidth="1.5" />
    </g>
  ),
  messages: (
    <g>
      <path
        d="M14 15h40a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H35l-10 8v-8h-5a6 6 0 0 1-6-6V21a6 6 0 0 1 6-6Z"
        fill="white"
        fillOpacity=".2"
      />
      <rect x="22" y="24" width="25" height="3" rx="1.5" fill="#78C7B5" />
      <rect x="22" y="32" width="32" height="3" rx="1.5" fill="white" fillOpacity=".6" />
      <path
        d="M40 43h20a5 5 0 0 1 5 5v5h-7l-6 5v-5h-12a5 5 0 0 1-5-5v-1"
        fill="#F2C36B"
        fillOpacity=".72"
      />
    </g>
  ),
};

export function HeaderArtwork({
  variant,
  className = "",
  compact = false,
}: HeaderArtworkProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute z-0 ${
        compact ? "h-[46px] w-[58px]" : "h-[68px] w-[84px]"
      } ${className}`}
    >
      <svg className="h-full w-full" viewBox="0 0 84 68" fill="none">
        {variant !== "orders" && (
          <rect
            x="1"
            y="1"
            width="82"
            height="66"
            rx="15"
            fill="white"
            fillOpacity=".045"
            stroke="white"
            strokeOpacity=".12"
          />
        )}
        {artwork[variant]}
      </svg>
    </div>
  );
}
