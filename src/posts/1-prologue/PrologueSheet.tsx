interface PrologueSheetProps {
  filterId: string;
  grid?: "stage" | "card";
}

export function PrologueSheet({
  filterId,
  grid = "stage",
}: PrologueSheetProps) {
  return (
    <div className="paper-sheet absolute inset-0">
      <div
        className={
          grid === "card"
            ? "paper-grid paper-grid-card absolute inset-0"
            : "paper-grid absolute inset-0"
        }
      />

      <svg
        className={
          grid === "card"
            ? "absolute inset-0 h-full w-full"
            : "absolute top-16 h-[calc(100%-var(--fan-peek)-13rem)] w-full"
        }
        viewBox="160 120 1280 620"
        aria-hidden="true"
      >
        <filter id={filterId} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.035"
            numOctaves={3}
            seed={7}
            result="grain"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="grain"
            scale={3}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>

        <g
          className="paper-doodle"
          strokeWidth={grid === "card" ? 12 : 6}
          filter={`url(#${filterId})`}
        >
          <path d="M300 430 C430 355 590 320 720 336 C660 405 545 500 470 585 C440 625 470 648 505 612 C524 562 542 498 566 498 C592 498 602 578 628 578 C656 578 664 534 690 534 C716 534 724 574 752 574 C778 574 786 550 812 550 C838 550 846 570 872 566 C888 562 898 550 908 530" />
          <path
            strokeDasharray="10 14"
            strokeWidth={grid === "card" ? 7 : 3}
            d="M922 508 C1000 378 1112 434 1071 494 C1033 550 926 436 1157 313"
          />
          <g stroke="#cc3825" strokeWidth="4">
            <path
              fill="#ff6045"
              d="M1107 279 L1330 190 L1231 376 L1183 325 L1150 356 L1159 301 Z"
            />
            <path
              fill="#ffb49e"
              d="M1150 356 L1159 301 L1330 190 L1183 325 Z"
            />
            <path fill="#cc3825" d="M1150 356 L1171 311 L1183 325 Z" />
          </g>
        </g>
      </svg>

      <div className="paper-fibre absolute inset-0" />
    </div>
  );
}
