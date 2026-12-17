'use strict';

const fs = require("fs");
const readline = require("readline");
const os = require("os");
const path = require("path");

const RATES = {
  "gemini-4-neon": 0.598,
  "gemini-4-carbon": 0.463,
  "gemini-4-argon": 0.392,
  "gemini-4-hydrogen": 0.273,
  "gemini-3.8-flash": 0.167,
  "gemini-3.5-flash": 0.167,
  "gemini-3.1-pro": 0.571,
  "gemini-pro": 0.571,
  "gemini-flash": 0.167,
};

function normalizeModel(m) {
  if (!m) return "Otro";
  const low = m.toLowerCase();
  if (low.includes("neon")) return "Neon";
  if (low.includes("carbon")) return "Carbon";
  if (low.includes("argon")) return "Argon";
  if (low.includes("hydrogen")) return "Hydrogen";
  if (low.includes("flash")) return "Flash";
  if (low.includes("pro")) return "Pro";
  if (low.includes("qwen")) return "Qwen";
  if (low.includes("deepseek")) return "DeepSeek";
  if (low.includes("llama")) return "Llama";
  if (low.includes("local")) return "Local";
  return m;
}

function getRate(m) {
  if (!m) return 0;
  const low = m.toLowerCase();
  if (low.includes("qwen") || low.includes("deepseek") || low.includes("llama") || low.includes("local")) return 0;
  for (const [k, r] of Object.entries(RATES)) {
    if (low.includes(k) || (k.includes("flash") && low.includes("flash")) || (k.includes("neon") && low.includes("neon")) || (k.includes("hydrogen") && low.includes("hydrogen"))) {
      return r;
    }
  }
  return 0.20;
}

function fmtTokens(n) {
  if (!n || n <= 0) return "0";
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(0) + "k";
  return String(n);
}

function fmtCost(c) {
  if (!c || c <= 0) return "$0.00";
  return "$" + c.toFixed(2);
}

async function compute() {
  const home = os.homedir();
  const traceFile = path.join(home, ".gemini/antigravity-cli/log/lmstudio_traces.jsonl");
  const brainDir = path.join(home, ".gemini/antigravity-cli/brain");
  const outFile = path.join(home, ".config/herdr-app/mods/farm/token_stats.json");

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const weekStart = now.getTime() - 7 * 24 * 60 * 60 * 1000;

  let daily = { tokens: 0, cost: 0, models: {} };
  let weekly = { tokens: 0, cost: 0, models: {} };

  const processRecord = (ts, model, toks) => {
    if (!toks || toks <= 0 || isNaN(ts)) return;
    const norm = normalizeModel(model);
    const rate = getRate(model);
    const cost = (toks / 1_000_000) * rate;

    if (ts >= todayStart) {
      daily.tokens += toks;
      daily.cost += cost;
      daily.models[norm] = (daily.models[norm] || 0) + toks;
    }
    if (ts >= weekStart) {
      weekly.tokens += toks;
      weekly.cost += cost;
      weekly.models[norm] = (weekly.models[norm] || 0) + toks;
    }
  };

  if (fs.existsSync(traceFile)) {
    // Primary source: Antigravity + LM Studio consolidated traces log
    const rl = readline.createInterface({
      input: fs.createReadStream(traceFile),
      crlfDelay: Infinity,
    });

    for await (const line of rl) {
      if (!line.trim()) continue;
      try {
        const t = JSON.parse(line);
        const ts = new Date(t.timestamp || t.created_at || t.time).getTime();
        const toks = (t.total_tokens || ((t.prompt_tokens || 0) + (t.completion_tokens || 0))) || 0;
        const model = t.model || t.requested_model || "Otro";
        processRecord(ts, model, toks);
      } catch (e) {}
    }
  } else if (fs.existsSync(brainDir)) {
    // Universal Fallback: read directly from standard Antigravity session transcripts
    try {
      const convDirs = fs.readdirSync(brainDir, { withFileTypes: true });
      for (const d of convDirs) {
        if (!d.isDirectory()) continue;
        const transcriptPath = path.join(brainDir, d.name, ".system_generated", "logs", "transcript.jsonl");
        if (!fs.existsSync(transcriptPath)) continue;

        const rl = readline.createInterface({
          input: fs.createReadStream(transcriptPath),
          crlfDelay: Infinity,
        });

        for await (const line of rl) {
          if (!line.trim()) continue;
          try {
            const row = JSON.parse(line);
            if (row.input_tokens || row.output_tokens) {
              const ts = new Date(row.created_at || row.timestamp).getTime();
              const toks = (row.input_tokens || 0) + (row.output_tokens || 0);
              const model = row.model || "Otro";
              processRecord(ts, model, toks);
            }
          } catch (e) {}
        }
      }
    } catch (e) {}
  }

  const formatModels = (mMap) => {
    return Object.entries(mMap)
      .map(([name, tokens]) => ({
        name,
        tokens,
        tokens_fmt: fmtTokens(tokens),
      }))
      .sort((a, b) => b.tokens - a.tokens);
  };

  const result = {
    updated_at: new Date().toISOString(),
    daily: {
      tokens: daily.tokens,
      tokens_fmt: fmtTokens(daily.tokens),
      cost_usd: daily.cost,
      cost_fmt: fmtCost(daily.cost),
      models: formatModels(daily.models),
    },
    weekly: {
      tokens: weekly.tokens,
      tokens_fmt: fmtTokens(weekly.tokens),
      cost_usd: weekly.cost,
      cost_fmt: fmtCost(weekly.cost),
      models: formatModels(weekly.models),
    },
  };

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(result, null, 2), "utf8");
  console.log("Token stats computed successfully:", result.daily.tokens_fmt, result.daily.cost_fmt);
}

compute().catch(console.error);
