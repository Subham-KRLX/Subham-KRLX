// Draws the animated terminal card shown at the top of the profile README.

const CHAR_WIDTH = 9.05; // width of one 15px monospace character
const LEFT = 28;
const TOP = 82;
const LINE = 28;

const colors = {
  prompt: '#79FF71',
  command: '#E6EDF3',
  muted: '#8B949E',
  blue: '#00D1FF',
  yellow: '#F6C85F',
  purple: '#D2A8FF'
};

function escape(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function spans(parts) {
  return parts.map(([text, color]) => `<tspan fill="${color}">${escape(text)}</tspan>`).join('');
}

export function renderTerminalCard({ year, yearCommits, allTimeCommits, pullRequests, mergedPullRequests }) {
  const number = (value) => value.toLocaleString('en-US');
  const lines = [
    { command: 'whoami' },
    { output: [['Subham Sangwan', colors.command], [' · third-year AI/ML student · Apache open source contributor', colors.muted]] },
    { command: 'cat stats.txt' },
    { output: [['commits  ', colors.muted], [number(yearCommits), colors.yellow], [` in ${year} · `, colors.muted], [number(allTimeCommits), colors.yellow], [' all time', colors.muted]] },
    { output: [['PRs      ', colors.muted], [number(pullRequests), colors.blue], [' opened · ', colors.muted], [number(mergedPullRequests), colors.prompt], [' merged', colors.muted]] },
    { command: 'ls ~/open-source' },
    { output: [['apache/airflow  apache/iggy  apache/polaris  apache/sedona', colors.purple], ['  +4 more', colors.muted]] },
    { command: 'cat now.txt' },
    { output: [['Building ML apps end to end: data → model → API → UI', colors.command]] }
  ];

  let time = 0.3;
  const body = [];
  lines.forEach((line, index) => {
    const y = TOP + index * LINE;
    if (line.command) {
      const duration = Math.max(0.35, line.command.length * 0.06);
      const steps = Array.from({ length: line.command.length + 2 }, (_, step) => (Math.min(step, line.command.length + 1) * CHAR_WIDTH).toFixed(1));
      body.push(`<g class="line" style="animation-delay:${time}s"><text x="${LEFT}" y="${y}" fill="${colors.prompt}">$</text></g>`);
      body.push(`<clipPath id="k${index}"><rect x="${LEFT + 2 * CHAR_WIDTH}" y="${y - 18}" width="0" height="24">` +
        `<animate attributeName="width" values="${steps.join(';')}" calcMode="discrete" begin="${time}s" dur="${duration}s" fill="freeze"/></rect></clipPath>`);
      body.push(`<text x="${LEFT + 2 * CHAR_WIDTH}" y="${y}" fill="${colors.command}" clip-path="url(#k${index})">${escape(line.command)}</text>`);
      time += duration + 0.35;
    } else {
      body.push(`<g class="line" style="animation-delay:${time}s"><text x="${LEFT}" y="${y}">${spans(line.output)}</text></g>`);
      time += 0.25;
    }
  });

  const cursorY = TOP + lines.length * LINE;
  body.push(`<g class="line" style="animation-delay:${time}s"><text x="${LEFT}" y="${cursorY}" fill="${colors.prompt}">$</text>` +
    `<rect class="cursor" x="${LEFT + 2 * CHAR_WIDTH}" y="${cursorY - 15}" width="9" height="18" fill="${colors.command}"/></g>`);

  const height = cursorY + 34;
  return `<svg xmlns="http://www.w3.org/2000/svg" xml:space="preserve" width="840" height="${height}" viewBox="0 0 840 ${height}" role="img" aria-label="Subham Sangwan: AI/ML student and Apache open source contributor. ${yearCommits} commits in ${year}, ${allTimeCommits} all time, ${pullRequests} pull requests, ${mergedPullRequests} merged.">
<style>
text{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace;font-size:15px;white-space:pre}
.line{opacity:0;animation:show .01s forwards}
@keyframes show{to{opacity:1}}
.cursor{animation:blink 1s steps(1) infinite}
@keyframes blink{50%{opacity:0}}
</style>
<defs><linearGradient id="edge" x1="0" x2="1"><stop offset="0" stop-color="#00D1FF"/><stop offset="1" stop-color="#79FF71"/></linearGradient></defs>
<rect x="1" y="1" width="838" height="${height - 2}" rx="12" fill="#0D1117" stroke="#30363D" stroke-width="1.5"/>
<rect x="1" y="1" width="838" height="3" rx="1.5" fill="url(#edge)"/>
<circle cx="26" cy="26" r="6" fill="#FF5F56"/><circle cx="46" cy="26" r="6" fill="#FFBD2E"/><circle cx="66" cy="26" r="6" fill="#27C93F"/>
<text x="420" y="31" fill="${colors.muted}" text-anchor="middle" style="font-size:13px">subham@github: ~</text>
<line x1="1" y1="48" x2="839" y2="48" stroke="#21262D"/>
${body.join('\n')}
</svg>
`;
}
