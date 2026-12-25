// Original outlined lettering, with a shared baseline at 34.
function wordmark(ink) {
  return `<g aria-label="Yellow Trip" transform="translate(4 0) skewX(-9)" fill="${ink}" fill-rule="evenodd">
  <path id="Y" d="M0 3H9.7L15 15 21.8 3H31.5L19 23V34H10V23Z"/>
  <g transform="translate(3 0)"><path id="e" d="M48 24H31Q32 31 42 26L46 31C37 38 23 35 23 22Q23 9 36 9Q50 9 48 24ZM31 19H40C40 13 32 13 31 19Z"/>
  <path id="ll" d="M51 2H59V34H51ZM63 2H71V34H63Z"/>
  <path id="o" d="M86.5 9C104 9 104 35 86.5 35S69 9 86.5 9ZM86.5 16C80 16 80 28 86.5 28S93 16 86.5 16Z"/>
  <path id="w" d="M99 10H107.5L110.5 23.5 115 10H121L125.5 23.5 128.5 10H137L129.5 34H122L118 22 114 34H106.5Z"/>
  <path id="T" d="M143 3H170V10.5H161.5V34H152.5V10.5H143Z"/>
  <path id="r" d="M166 13H174V16Q177 10 183 10V18Q174 18 174 25V34H166Z"/>
  <path id="i" d="M186 11H194V34H186Z"/>
  <circle cx="190" cy="4.8" r="4.5" fill="#FDD803"/>
  <path id="p" d="M198 10H206V12C213 5 224 10 224 22S213 39 206 32V42H198ZM211 16C204 16 204 28 211 28S218 16 211 16Z"/>
  </g></g>`;
}

module.exports = { wordmark };
