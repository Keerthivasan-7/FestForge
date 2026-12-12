import { getActionDisplay } from '../engine/actions';
import { evaluateFinale } from '../engine/engine';
import { SCENARIO_LABELS } from '../engine/scenarios';
import { GameState } from '../engine/types';

function escapeMarkdownCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function buildRunMarkdown(state: GameState): string {
  const scenarioInfo = SCENARIO_LABELS[state.scenario];
  const difficultyLabel =
    state.difficulty === 'chaos' ? 'Chaos Crunch' : 'Standard';
  const finale = evaluateFinale(state);

  const statusText = state.alive
    ? state.finished
      ? `Survived (${scenarioInfo.eventLabel})`
      : `In Progress (${state.daysLeft} days left)`
    : `Failed (${
        state.gameOverReason === 'bankruptcy' ? 'Bankruptcy' : 'Burnout'
      } on Day ${state.daysLeft})`;

  const lines: string[] = [
    `# FestForge Run Report — ${scenarioInfo.title}`,
    '',
    '## Run Configuration & Outcome',
    `- **Seed:** \`${state.seed}\``,
    `- **Scenario:** ${scenarioInfo.title} (\`${state.scenario}\`)`,
    `- **Difficulty:** ${difficultyLabel} (\`${state.difficulty}\`)`,
    `- **Outcome:** ${statusText}`,
    `- **Turns Completed:** ${state.turn}`,
    '',
    '## Finale Grade & Score Breakdown',
    `- **Grade:** **${finale.grade}**`,
    `- **Final Score:** **${finale.finalScore} / 100**`,
    '',
    '| Component | Weight | Score Contribution | Final Metric |',
    '| --- | ---: | ---: | ---: |',
    `| ${scenarioInfo.hypeLabel} | 40% | ${finale.breakdown.hypeComponent} | ${state.hype}/100 |`,
    `| ${scenarioInfo.energyLabel} | 30% | ${finale.breakdown.energyComponent} | ${state.energy}% |`,
    `| ${scenarioInfo.budgetLabel} | 20% | ${finale.breakdown.budgetComponent} | ${formatInr(state.budget)} |`,
    `| ${scenarioInfo.readinessLabel} | 10% | ${finale.breakdown.readinessComponent} | ${state.readiness}% |`,
  ];

  if (finale.wentRight.length > 0) {
    lines.push('', '### What Went Right');
    for (const item of finale.wentRight) {
      lines.push(`- ${item}`);
    }
  }

  if (finale.wentWrong.length > 0) {
    lines.push('', '### What Went Wrong');
    for (const item of finale.wentWrong) {
      lines.push(`- ${item}`);
    }
  }

  lines.push('', '## Turn-by-Turn Decision Log', '');

  if (state.history.length === 0) {
    lines.push('_No turns recorded yet._');
  } else {
    lines.push(
      '| Day | Crisis | Severity | Action | Counterplay | Guardrail | Budget | Hype | Energy | Readiness |',
      '| --- | --- | --- | --- | --- | --- | ---: | ---: | ---: | ---: |'
    );

    for (const turn of state.history) {
      const actionDisplay = getActionDisplay(
        turn.decision.actionId,
        state.scenario
      );
      const counterplay = turn.counterplayNote ?? '—';

      let guardrail = 'None';
      if (
        turn.decision.guardrailBlocked.length > 0 ||
        turn.decision.guardrailReason
      ) {
        const blockedList =
          turn.decision.guardrailBlocked.length > 0
            ? `Blocked: ${turn.decision.guardrailBlocked.join(', ')}`
            : 'Intercepted';
        guardrail = turn.decision.guardrailReason
          ? `${blockedList} — ${turn.decision.guardrailReason}`
          : blockedList;
      }

      lines.push(
        `| Day ${turn.dayBefore} -> ${turn.dayAfter} | ${escapeMarkdownCell(
          turn.crisis.title
        )} | ${escapeMarkdownCell(
          turn.crisis.severity
        )} | ${escapeMarkdownCell(actionDisplay.name)} | ${escapeMarkdownCell(
          counterplay
        )} | ${escapeMarkdownCell(guardrail)} | ${formatInr(
          turn.stateAfter.budget
        )} | ${turn.stateAfter.hype}/100 | ${turn.stateAfter.energy}% | ${
          turn.stateAfter.readiness
        }% |`
      );
    }
  }

  lines.push('');
  return lines.join('\n');
}

function triggerBrowserDownload(
  filename: string,
  content: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function downloadRunMarkdown(state: GameState): void {
  const filename = `festforge-${state.scenario}-seed-${state.seed}.md`;
  const markdown = buildRunMarkdown(state);
  triggerBrowserDownload(filename, markdown, 'text/markdown;charset=utf-8');
}

export function downloadRunJson(state: GameState): void {
  const filename = `festforge-${state.scenario}-seed-${state.seed}.json`;
  const payload = {
    ...state,
    finale: evaluateFinale(state),
  };
  triggerBrowserDownload(
    filename,
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8'
  );
}
