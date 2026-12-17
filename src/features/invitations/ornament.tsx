export function Ornament({ motif }: { motif: string }) {
  const repeat = (n: number, fn: (i: number) => React.ReactNode) =>
    Array.from({ length: n }, (_, i) => <g key={i}>{fn(i)}</g>);
  const leaf = <path d="M0 0Q-10-22-24-20Q-22-6 0 0ZM0 0Q9-22 22-23Q21-7 0 0Z" />;
  const art: Record<string, React.ReactNode> = {
    vine: (
      <g>
        <path d="M27 89Q70 83 102 22" />
        {repeat(5, (i) => (
          <g transform={`translate(${43 + i * 12} ${84 - i * 10}) rotate(22) scale(.58)`}>{leaf}</g>
        ))}
      </g>
    ),
    knot: (
      <path d="M30 51C21 18 65 13 78 49S124 93 131 60S100 21 78 51S37 82 30 51ZM37 53C29 24 63 22 73 48S119 86 124 60S103 30 83 54S43 76 37 53Z" />
    ),
    tide: repeat(9, (i) => (
      <path d={`M0 ${22 + i * 7}Q32 ${1 + i * 7} 74 ${22 + i * 7}T160 ${22 + i * 7}`} />
    )),
    palm: (
      <g>
        <path d="M75 97Q76 62 84 39" />
        {repeat(9, (i) => (
          <path transform={`rotate(${-100 + i * 25} 84 39)`} d="M84 39Q99 7 130 21Q111 18 84 39Z" />
        ))}
      </g>
    ),
    ribbon: (
      <g strokeWidth="4">
        <path d="M14 57Q39 4 75 56T145 41M14 70Q39 17 75 69T145 54" />
      </g>
    ),
    candles: (
      <g>
        {repeat(7, (i) => (
          <g transform={`translate(${20 + i * 18} ${(i % 2) * 8})`}>
            <path d="M0 79V43H7V79ZM3 37Q-4 30 5 21Q11 31 3 37Z" />
          </g>
        ))}
      </g>
    ),
    confetti: repeat(21, (i) => (
      <rect
        transform={`translate(${((i * 47) % 143) + 5} ${((i * 31) % 76) + 10}) rotate(${i * 17})`}
        width="4"
        height="10"
        fill="currentColor"
      />
    )),
    laurel: (
      <g>
        {[-1, 1].map((k) => (
          <g key={k} transform={`translate(80 0) scale(${k} 1)`}>
            <path d="M0 89Q-50 77-48 22" />
            {repeat(5, (i) => (
              <g transform={`translate(${-12 - i * 8} ${84 - i * 12}) rotate(-40) scale(.44)`}>
                {leaf}
              </g>
            ))}
          </g>
        ))}
      </g>
    ),
    pages: repeat(7, (i) => (
      <path
        d={`M10 ${21 + i * 8}Q44 ${10 + i * 8} 80 ${30 + i * 8}Q113 ${11 + i * 8} 151 ${21 + i * 8}`}
      />
    )),
    steps: repeat(6, (i) => (
      <path
        strokeWidth="2"
        d={`M${10 + i * 8} 90V${68 - i * 8}h26V${49 - i * 7}h29V${30 - i * 4}h64`}
      />
    )),
    olive: (
      <g>
        <path d="M21 80Q74 58 140 24" />
        {repeat(6, (i) => (
          <g transform={`translate(${31 + i * 18} ${76 - i * 9})`}>
            <ellipse cx="4" cy="-11" rx="4" ry="13" transform="rotate(-25)" />
            <ellipse cx="11" cy="4" rx="6" ry="3" fill="currentColor" />
          </g>
        ))}
      </g>
    ),
    plate: (
      <g>
        {[36, 32, 24].map((r) => (
          <circle key={r} cx="80" cy="51" r={r} />
        ))}
        <path d="M24 23v57m-5-55v18q5 8 10 0V25m103 0v55m0-55q-13 17 0 27" />
      </g>
    ),
    linen: repeat(9, (i) => (
      <g>
        <path d={`M${i * 17} 5l25 90M0 ${i * 10}l160 9`} />
      </g>
    )),
    assembly: repeat(6, (i) => (
      <rect
        x={16 + i * 21}
        y={15 + (i % 3) * 12}
        width="15"
        height={70 - (i % 3) * 12}
        fill={i % 2 ? "currentColor" : "none"}
      />
    )),
    forum: (
      <g>
        <path d="M12 88h136M20 82h120M15 31l65-18 65 18z" />
        {repeat(6, (i) => (
          <path d={`M${24 + i * 20} 38h12m-10 0v39m8-39v39`} />
        ))}
      </g>
    ),
    seal: (
      <g>
        {repeat(16, (i) => (
          <ellipse cx="80" cy="34" rx="6" ry="18" transform={`rotate(${i * 22.5} 80 52)`} />
        ))}
        <circle cx="80" cy="52" r="17" />
      </g>
    ),
    exchange: repeat(5, (i) => (
      <g strokeWidth="2">
        <path d={`M10 ${20 + i * 10}h95l38 25M150 ${24 + i * 10}H76l-59 22`} />
      </g>
    )),
    moon: (
      <g>
        <path d="M101 18A38 38 0 1 0 112 81A39 39 0 0 1 101 18Z" />
        <path d="M123 23l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
      </g>
    ),
    stamp: (
      <g>
        <rect x="29" y="17" width="61" height="69" strokeDasharray="3 2" />
        <path d="M34 73l20-37 15 23 9-11 8 25z" />
        {repeat(4, (i) => (
          <path d={`M82 ${38 + i * 8}q13-8 27 0t33 0`} />
        ))}
      </g>
    ),
    weave: repeat(8, (i) => (
      <g>
        <path d={`M${8 + i * 17} 8l45 85M${8 + i * 17} 93l45-85`} />
      </g>
    )),
  };
  return (
    <svg
      viewBox="0 0 160 104"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
    >
      {art[motif]}
    </svg>
  );
}
