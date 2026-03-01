export interface SemanticScoreResult {
  scores: number[];
  provider: "zvec" | "fallback" | "disabled";
}

function tokenize(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 1);
}

function cosineScore(queryTokens: string[], docTokens: string[]): number {
  if (queryTokens.length === 0 || docTokens.length === 0) return 0;

  const qFreq = new Map<string, number>();
  const dFreq = new Map<string, number>();

  for (const token of queryTokens) qFreq.set(token, (qFreq.get(token) ?? 0) + 1);
  for (const token of docTokens) dFreq.set(token, (dFreq.get(token) ?? 0) + 1);

  const keys = new Set([...qFreq.keys(), ...dFreq.keys()]);
  let dot = 0;
  let qNorm = 0;
  let dNorm = 0;

  for (const key of keys) {
    const q = qFreq.get(key) ?? 0;
    const d = dFreq.get(key) ?? 0;
    dot += q * d;
    qNorm += q * q;
    dNorm += d * d;
  }

  if (qNorm === 0 || dNorm === 0) return 0;
  return dot / (Math.sqrt(qNorm) * Math.sqrt(dNorm));
}

function fallbackSemantic(query: string, documents: string[]): SemanticScoreResult {
  const qTokens = tokenize(query);
  return {
    scores: documents.map((doc) => cosineScore(qTokens, tokenize(doc))),
    provider: "fallback",
  };
}

async function tryZvecRerank(
  query: string,
  documents: string[]
): Promise<number[] | null> {
  // Optional runtime hook:
  // set SEARCH_SEMANTIC_MODULE to a module that exports `rerank(query, docs)`.
  const moduleName = process.env.SEARCH_SEMANTIC_MODULE;
  if (!moduleName) return null;

  try {
    const dynamicImport = new Function(
      "name",
      "return import(name)"
    ) as (name: string) => Promise<unknown>;
    const mod = (await dynamicImport(moduleName)) as Record<string, unknown>;
    const api = (mod.default ?? mod) as Record<string, unknown>;

    const rerankFn = api.rerank as ((q: string, docs: string[]) => Promise<unknown>) | undefined;
    if (!rerankFn) return null;

    const rerankResult = await rerankFn(query, documents);
    if (!Array.isArray(rerankResult)) return null;

    const scores = rerankResult.map((entry) => {
      if (typeof entry === "number") return entry;
      if (entry && typeof entry === "object" && "score" in entry) {
        const score = (entry as { score?: unknown }).score;
        return typeof score === "number" ? score : 0;
      }
      return 0;
    });
    return scores;
  } catch {
    return null;
  }
}

export async function scoreSemantics(
  query: string,
  documents: string[],
  enabled: boolean
): Promise<SemanticScoreResult> {
  if (!enabled) {
    return {
      scores: documents.map(() => 0),
      provider: "disabled",
    };
  }

  const zvecScores = await tryZvecRerank(query, documents);
  if (zvecScores && zvecScores.length === documents.length) {
    return { scores: zvecScores, provider: "zvec" };
  }

  return fallbackSemantic(query, documents);
}
