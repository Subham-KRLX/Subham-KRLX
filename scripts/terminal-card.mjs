// Draws the animated terminal card shown in the profile README.

const CHAR_WIDTH = 9.05; // width of one 15px monospace character
const LEFT = 28;
const INFO_LEFT = 28;
const LABEL_WIDTH = 110;
const ROW = 24;
const WIDTH = 840;

const colors = {
  prompt: '#79FF71',
  text: '#E6EDF3',
  muted: '#8B949E',
  blue: '#00D1FF',
  yellow: '#F6C85F',
  purple: '#D2A8FF',
  rule: '#30363D'
};

function escape(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function spans(parts) {
  return parts.map(([text, color]) => `<tspan fill="${color}">${escape(text)}</tspan>`).join('');
}

function appear(time, content) {
  return `<g class="line" style="animation-delay:${time.toFixed(2)}s">${content}</g>`;
}

export function renderTerminalCard({
  year,
  yearCommits,
  allTimeCommits,
  pullRequests,
  mergedPullRequests,
  issues,
  closedIssues,
  sinceYear,
  repositories,
  languages,
  contributedLanguages,
  otherContributedLanguages
}) {
  const number = (value) => Number(value).toLocaleString('en-US');
  const body = [];
  let time = 0.3;

  // $ neofetch, typed out
  const promptY = 82;
  const command = 'neofetch';
  const typeTime = command.length * 0.07;
  const steps = Array.from({ length: command.length + 2 }, (_, step) => (Math.min(step, command.length + 1) * CHAR_WIDTH).toFixed(1));
  body.push(appear(time, `<text x="${LEFT}" y="${promptY}" fill="${colors.prompt}">$</text>`));
  body.push(`<clipPath id="typed"><rect x="${LEFT + 2 * CHAR_WIDTH}" y="${promptY - 18}" width="0" height="24">` +
    `<animate attributeName="width" values="${steps.join(';')}" calcMode="discrete" begin="${time}s" dur="${typeTime.toFixed(2)}s" fill="freeze"/></rect></clipPath>`);
  body.push(`<text x="${LEFT + 2 * CHAR_WIDTH}" y="${promptY}" fill="${colors.text}" clip-path="url(#typed)">${command}</text>`);
  time += typeTime + 0.4;

  const top = promptY + 36;

  // Information, line by line
  const info = [
    { custom: spans([['subham', colors.blue], ['@', colors.muted], ['github', colors.prompt]]) },
    { custom: `<tspan fill="${colors.rule}">${'─'.repeat(13)}</tspan>` },
    { label: 'Role', value: [['third-year AI/ML student', colors.text]] },
    { label: 'Focus', value: [['Apache open source', colors.text], [' · ', colors.muted], ['ML apps end to end', colors.text]] },
    { label: 'GitHub', value: [[`since ${sinceYear}`, colors.text], [' · ', colors.muted], [number(repositories), colors.yellow], [' repos', colors.muted]] },
    { label: 'Commits', value: [[number(yearCommits), colors.yellow], [` in ${year}`, colors.muted], [' · ', colors.muted], [number(allTimeCommits), colors.yellow], [' all time', colors.muted]] },
    { label: 'PRs', value: [[number(pullRequests), colors.blue], [' opened', colors.muted], [' · ', colors.muted], [number(mergedPullRequests), colors.prompt], [' merged', colors.muted]] },
    { label: 'Issues', value: [[number(issues), colors.blue], [' opened', colors.muted], [' · ', colors.muted], [number(closedIssues), colors.prompt], [' closed', colors.muted]] },
    { label: 'Apache', value: [['airflow', colors.purple], [' · ', colors.muted], ['iggy', colors.purple], [' · ', colors.muted], ['polaris', colors.purple], [' · ', colors.muted], ['sedona', colors.purple]] },
    { label: 'Microsoft', value: [['vscode-cpptools', colors.purple], [' · ', colors.muted], ['MIEngine', colors.purple]] },
    { label: 'Languages', bar: languages, id: 'own' },
    { legend: languages },
    { label: 'Contributed', bar: contributedLanguages, id: 'contributed' },
    { legend: contributedLanguages },
    ...(otherContributedLanguages.length ? [{ more: otherContributedLanguages }] : []),
    { palette: true }
  ];

  time += 0.15;
  info.forEach((line, index) => {
    const y = top + index * ROW;
    let content;
    if (line.custom) {
      content = `<text x="${INFO_LEFT}" y="${y}">${line.custom}</text>`;
    } else if (line.label) {
      const label = `<text x="${INFO_LEFT}" y="${y}" fill="${colors.blue}" class="label">${escape(line.label)}</text>`;
      if (line.bar) {
        const barWidth = WIDTH - INFO_LEFT - LABEL_WIDTH - 44;
        let x = INFO_LEFT + LABEL_WIDTH;
        const segments = line.bar.map((language) => {
          const width = Math.max(2, (language.percent / 100) * barWidth);
          const segment = `<rect x="${x.toFixed(1)}" y="${y - 11}" width="0" height="10" fill="${language.color}">` +
            `<animate attributeName="width" from="0" to="${width.toFixed(1)}" begin="${(time + 0.1).toFixed(2)}s" dur="0.5s" fill="freeze"/></rect>`;
          x += width;
          return segment;
        });
        content = label + `<clipPath id="bar-${line.id}"><rect x="${INFO_LEFT + LABEL_WIDTH}" y="${y - 11}" width="${barWidth}" height="10" rx="5"/></clipPath>` +
          `<rect x="${INFO_LEFT + LABEL_WIDTH}" y="${y - 11}" width="${barWidth}" height="10" rx="5" fill="#21262D"/>` +
          `<g clip-path="url(#bar-${line.id})">${segments.join('')}</g>`;
      } else {
        content = label + `<text x="${INFO_LEFT + LABEL_WIDTH}" y="${y}">${spans(line.value)}</text>`;
      }
    } else if (line.legend) {
      let x = INFO_LEFT + LABEL_WIDTH;
      content = line.legend.map((language) => {
        const item = `<circle cx="${(x + 4).toFixed(1)}" cy="${y - 5}" r="4" fill="${language.color}"/>` +
          `<text x="${(x + 13).toFixed(1)}" y="${y}" class="small">${spans([[language.name, colors.text], [` ${Math.round(language.percent)}%`, colors.muted]])}</text>`;
        x += 13 + (language.name.length + ` ${Math.round(language.percent)}%`.length) * 7.85 + 16;
        return item;
      }).join('');
    } else if (line.more) {
      content = `<text x="${INFO_LEFT + LABEL_WIDTH}" y="${y}" class="small">${spans([['also ', colors.muted], [line.more.join(' · '), colors.text]])}</text>`;
    } else if (line.palette) {
      const palette = ['#FF5F56', '#FFBD2E', '#27C93F', '#00D1FF', '#79FF71', '#D2A8FF', '#F6C85F', '#E6EDF3'];
      content = palette.map((color, swatch) => `<rect x="${INFO_LEFT + swatch * 26}" y="${y - 6}" width="22" height="14" rx="2" fill="${color}"/>`).join('');
    }
    body.push(appear(time, content));
    time += 0.14;
  });

  // Final prompt with a blinking cursor
  const cursorY = top + info.length * ROW + 16;
  body.push(appear(time + 0.2, `<text x="${LEFT}" y="${cursorY}" fill="${colors.prompt}">$</text>` +
    `<rect class="cursor" x="${LEFT + 2 * CHAR_WIDTH}" y="${cursorY - 15}" width="9" height="18" fill="${colors.text}"/>`));

  const height = cursorY + 30;
  const label = `Subham Sangwan, third-year AI/ML student and Apache open source contributor. ` +
    `${yearCommits} commits in ${year}, ${allTimeCommits} all time, ${pullRequests} pull requests, ${mergedPullRequests} merged.`;
  return `<svg xmlns="http://www.w3.org/2000/svg" xml:space="preserve" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}" role="img" aria-label="${escape(label)}">
<style>
text{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace;font-size:15px;white-space:pre}
.label{font-weight:700}
.small{font-size:13px}
.line{opacity:0;animation:show .01s forwards}
@keyframes show{to{opacity:1}}
.cursor{animation:blink 1s steps(1) infinite}
@keyframes blink{50%{opacity:0}}
</style>
<defs><linearGradient id="edge" x1="0" x2="1"><stop offset="0" stop-color="#00D1FF"/><stop offset="1" stop-color="#79FF71"/></linearGradient></defs>
<rect x="1" y="1" width="${WIDTH - 2}" height="${height - 2}" rx="12" fill="#0D1117" stroke="#30363D" stroke-width="1.5"/>
<rect x="12" y="1" width="${WIDTH - 24}" height="3" fill="url(#edge)"/>
<circle cx="26" cy="26" r="6" fill="#FF5F56"/><circle cx="46" cy="26" r="6" fill="#FFBD2E"/><circle cx="66" cy="26" r="6" fill="#27C93F"/>
<text x="${WIDTH / 2}" y="31" fill="${colors.muted}" text-anchor="middle" style="font-size:13px">subham@github: ~</text>
<line x1="1" y1="48" x2="${WIDTH - 1}" y2="48" stroke="#21262D"/>
${body.join('\n')}
</svg>
`;
}
