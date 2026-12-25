export function House() {
  return (
    <svg className="scene" viewBox="0 0 450 224" aria-hidden="true">
      <defs>
        <linearGradient id="walls" x2="0" y2="1">
          <stop stopColor="#fffdf4" />
          <stop offset="1" stopColor="#e4efff" />
        </linearGradient>
        <pattern id="slats" width="8" height="8" patternUnits="userSpaceOnUse">
          <path d="M0 7H8" stroke="#c8d9ed" strokeWidth=".9" />
        </pattern>
        <g id="window" stroke="#254979" strokeWidth="2.5" fill="#b6d9fd">
          <path d="M0 0h27v34H0z" />
          <path d="M13.5 0v34M0 15h27" stroke="#fff" strokeWidth="2" />
          <path d="M-3 35h33" />
        </g>
      </defs>
      <circle cx="317" cy="71" r="49" fill="#ffcf78" />
      <path
        d="M40 119q9-21 24-11 15-31 42-11l22 26m175 2q5-24 25-19 18-31 47-1 12-7 16 20"
        fill="#fff"
        opacity=".9"
      />
      <path
        d="M18 193Q38 145 70 161Q89 125 128 164L299 161Q377 103 432 193"
        fill="#8fcfc6"
      />
      <path d="M27 197H432" stroke="#6088aa" strokeWidth="2" />
      <ellipse cx="235" cy="200" rx="186" ry="7" fill="#acc6e2" />
      <g stroke="#244b74" strokeLinejoin="round" strokeWidth="2.5">
        <path fill="url(#walls)" d="M105 115h211v80H105z" />
        <path fill="url(#slats)" d="M105 115h211v80H105z" />
        <path fill="#5484c4" d="M92 119l47-57h153l37 57z" />
        <path
          d="M107 103h211M120 87h187M136 72h161"
          stroke="#315e9d"
          strokeWidth="1.3"
        />
        <path d="M187 117l57-65 74 65v78H187z" fill="#e0edfa" />
        <path d="M179 119l65-73 83 73h-13l-70-61-54 61z" fill="#1a4275" />
        <path d="M88 119h106v7H88zm96 0h145v7H184z" fill="#fff" />
        <path d="M206 140h97v55h-97z" fill="#b8d1ed" />
        <path
          d="M206 151h96m-96 11h96m-96 11h96m-96 11h96"
          stroke="#7597c0"
          strokeWidth="1.5"
        />
        <circle cx="248" cy="94" r="10" fill="#9fc3e9" />
        <path d="M239 94h18m-9-9v18" stroke="#fff" />
        <path d="M149 142h28v53h-28z" fill="#296691" />
        <circle cx="170" cy="169" r="2" fill="#ffce82" stroke="none" />
        <use href="#window" x="113" y="142" />
        <path d="M133 196v-5h51v5" fill="#fffbf1" />
      </g>
      <g transform="translate(54,5)">
        <path
          d="M21 190Q46 118 34 54Q57 100 33 190Z"
          fill="#b68f61"
          stroke="#355475"
          strokeWidth="2"
        />
        <path
          d="M35 65Q9 44-16 67Q-10 35 31 53Q7 21-5 32Q15 3 38 49Q42 11 72 12Q53 22 46 48Q87 18 99 55Q72 41 48 58Q76 56 83 85Q62 65 42 64Q55 89 38 98Q39 76 32 68Q4 75-2 95Q-7 71 35 65Z"
          fill="#167c75"
        />
        <path
          d="M38 57Q12 42-13 63M42 56Q75 36 94 52M41 57Q41 31 67 15"
          fill="none"
          stroke="#7dd4b4"
          strokeWidth="2.4"
        />
      </g>
      <path d="M62 195q-27-27 11-22 18-42 47-5 24-2 20 27" fill="#338e83" />
      <path d="M331 193q-10-30 12-31 12-25 30-5 45-10 33 36" fill="#438d88" />
      <g stroke="#173860" strokeWidth="2.4" strokeLinejoin="round">
        <path
          d="M243 189l4-18q3-7 18-9l20-23q8-7 46-4 17 1 37 23l28 5q12 4 12 26l-19 4H257z"
          fill="#4483eb"
        />
        <path d="M277 160l14-17q6-4 38-3 13-1 29 18z" fill="#e9f5ff" />
        <path
          d="M314 139l4 20m-4 2v24m-5-16h-8m48 0h-8M248 172h14m130 0h12"
          fill="none"
        />
        {[278, 375].map((x) => (
          <g key={x}>
            <circle cx={x} cy="189" r="13" fill="#203d60" />
            <circle cx={x} cy="189" r="7" fill="#cce3f7" />
          </g>
        ))}
      </g>
      <g fill="none" stroke="#5085a6" strokeWidth="2" strokeLinecap="round">
        <path d="M168 26q9 0 12 6 4-7 13-7m2 9q7 1 8 5 5-6 11-5M376 89q8 0 10 5 5-6 12-6" />
      </g>
    </svg>
  );
}
