export function triage(input, catalog) {
  const missing = ['id', 'location', 'question'].filter(key => !String(input[key] ?? '').trim());
  if (missing.length) return {status:'Request details', discipline:'', evidence:[], reason:'Supply the missing fields: ' + missing.join(', ') + '.'};
  const tokens = new Set(input.question.toLowerCase().match(/[a-z]+/g) || []);
  const matches = Object.entries(catalog).map(([discipline, terms]) => ({
    discipline, evidence:terms.filter(term => tokens.has(term))
  })).filter(match => match.evidence.length);
  if (!matches.length) return {status:'Human review',discipline:'',evidence:[],reason:'No recognized trade terms. A coordinator should review the request.'};
  if (matches.length > 1) {
    return {status:'Human review',discipline:'',evidence:matches.flatMap(match => match.evidence),
      reason:'Coordinate across ' + matches.map(match => match.discipline).join(' and ') + '.'};
  }
  const match = matches[0];
  return {status:'Draft route',discipline:match.discipline,evidence:match.evidence,reason:'A coordinator can review the suggested discipline.'};
}
