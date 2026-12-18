'use strict';

/**
 * Universal Antigravity Telemetry Aggregator
 * 
 * Directly reads native session transcripts (~/.gemini/antigravity-cli/brain/<session>/transcript.jsonl)
 * that exist by default for every Antigravity user.
 * 
 * Computes realistic Google Cloud Vertex AI / Gemini API billing:
 * - Distinguishes between input_tokens, output_tokens (including thinking), and cache_read_tokens.
 * - Applies standard context (<= 128k prompt) and extended context (> 128k prompt) pricing tiers.
 * - Calculates costs in EUR (€) and USD ($) matching real corporate Cloud invoices.
 * 
 * Runs in background every 15 minutes via Herdr timer or on-demand.
 * Fast, robust, and zero external dependencies.
 */

const fs = require("fs");
const os = require("os");
const path = require("path");

// Google Cloud Vertex AI / Gemini API Pricing Matrix (USD per 1,000,000 tokens)
// Source: Official Google Cloud Pricing Schedule
const MODEL_PRICING = {
  flash: {
    inStandard: 0.15, inLong: 0.30,
    outStandard: 0.60, outLong: 1.20,
    cacheStandard: 0.0375, cacheLong: 0.075,
  },
  neon: {
    // Pro / Ultra high-reasoning tier
    inStandard: 1.25, inLong: 2.50,
    outStandard: 5.00, outLong: 10.00,
    cacheStandard: 0.3125, cacheLong: 0.625,
  },
  carbon: {
    inStandard: 1.00, inLong: 2.00,
    outStandard: 4.00, outLong: 8.00,
    cacheStandard: 0.25, cacheLong: 0.50,
  },
  argon: {
    inStandard: 0.80, inLong: 1.60,
    outStandard: 3.20, outLong: 6.40,
    cacheStandard: 0.20, cacheLong: 0.40,
  },
  hydrogen: {
    inStandard: 1.00, inLong: 2.00,
    outStandard: 4.00, outLong: 8.00,
    cacheStandard: 0.25, cacheLong: 0.50,
  },
  pro: {
    inStandard: 1.25, inLong: 2.50,
    outStandard: 5.00, outLong: 10.00,
    cacheStandard: 0.3125, cacheLong: 0.625,
  },
};

const USD_TO_EUR = 0.95; // Real-world exchange rate (1 USD ≈ 0.95 EUR)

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

function calculateTurnCost(model, inp, out, cache) {
  const norm = normalizeModel(model);
  const low = (model || "").toLowerCase();
  if (low.includes("qwen") || low.includes("deepseek") || low.includes("llama") || low.includes("local")) {
    return { costUsd: 0, costEur: 0, norm };
  }

  let pricing = MODEL_PRICING.flash;
  if (low.includes("neon")) pricing = MODEL_PRICING.neon;
  else if (low.includes("carbon")) pricing = MODEL_PRICING.carbon;
  else if (low.includes("argon")) pricing = MODEL_PRICING.argon;
  else if (low.includes("hydrogen")) pricing = MODEL_PRICING.hydrogen;
  else if (low.includes("pro")) pricing = MODEL_PRICING.pro;
  else if (low.includes("flash")) pricing = MODEL_PRICING.flash;

  const totalPrompt = inp + cache;
  const isLong = totalPrompt > 128000;
  const inRate = isLong ? pricing.inLong : pricing.inStandard;
  const outRate = isLong ? pricing.outLong : pricing.outStandard;
  const cacheRate = isLong ? pricing.cacheLong : pricing.cacheStandard;

  const costUsd = (inp / 1e6) * inRate + (out / 1e6) * outRate + (cache / 1e6) * cacheRate;
  const costEur = costUsd * USD_TO_EUR;

  return { costUsd, costEur, norm };
}

function fmtTokens(n) {
  if (!n || n <= 0) return "0";
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(0) + "k";
  return String(n);
}

function fmtCost(eur) {
  if (!eur || eur <= 0) return "0.00 €";
  return eur.toFixed(2) + " €";
}

async function compute() {
  const home = os.homedir();
  const brainDir = path.join(home, ".gemini/antigravity-cli/brain");
  const outFile = path.join(home, ".config/herdr-app/mods/farm/token_stats.json");

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const weekStart = now.getTime() - 7 * 24 * 60 * 60 * 1000;

  let daily = {
    tokens: 0,
    input_tokens: 0,
    output_tokens: 0,
    cache_tokens: 0,
    cost_usd: 0,
    cost_eur: 0,
    models: {},
  };

  let weekly = {
    tokens: 0,
    input_tokens: 0,
    output_tokens: 0,
    cache_tokens: 0,
    cost_usd: 0,
    cost_eur: 0,
    models: {},
  };

  const processRecord = (ts, model, inp, out, cache) => {
    if (isNaN(ts) || ts < weekStart) return;
    const activeToks = inp + out;
    if (activeToks <= 0 && cache <= 0) return;

    const { costUsd, costEur, norm } = calculateTurnCost(model, inp, out, cache);

    weekly.tokens += activeToks;
    weekly.input_tokens += inp;
    weekly.output_tokens += out;
    weekly.cache_tokens += cache;
    weekly.cost_usd += costUsd;
    weekly.cost_eur += costEur;
    weekly.models[norm] = (weekly.models[norm] || 0) + activeToks;

    if (ts >= todayStart) {
      daily.tokens += activeToks;
      daily.input_tokens += inp;
      daily.output_tokens += out;
      daily.cache_tokens += cache;
      daily.cost_usd += costUsd;
      daily.cost_eur += costEur;
      daily.models[norm] = (daily.models[norm] || 0) + activeToks;
    }
  };

  // Primary native source: Read directly from standard Antigravity transcripts
  if (fs.existsSync(brainDir)) {
    try {
      const convDirs = fs.readdirSync(brainDir, { withFileTypes: true });
      for (const d of convDirs) {
        if (!d.isDirectory()) continue;
        const dirPath = path.join(brainDir, d.name);
        try {
          // Optimization: skip sessions whose folder has not been modified in the last 7 days
          const stats = fs.statSync(dirPath);
          if (stats.mtimeMs < weekStart) continue;

          const transcriptPath = path.join(dirPath, ".system_generated", "logs", "transcript.jsonl");
          if (!fs.existsSync(transcriptPath)) continue;

          const content = fs.readFileSync(transcriptPath, "utf8");
          const lines = content.split("\n");
          for (const line of lines) {
            if (!line.trim()) continue;
            // High-speed string pre-filter: skip lines that do not carry token metrics
            if (!line.includes("input_tokens")) continue;
            try {
              const row = JSON.parse(line);
              const inp = row.input_tokens || 0;
              const out = row.output_tokens || 0;
              const cache = row.cache_read_tokens || 0;
              const ts = new Date(row.created_at || row.timestamp).getTime();
              const model = row.model || "Otro";
              processRecord(ts, model, inp, out, cache);
            } catch (_) {}
          }
        } catch (_) {}
      }
    } catch (_) {}
  }

  // Format model breakdowns sorted by highest usage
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
      input_tokens: daily.input_tokens,
      output_tokens: daily.output_tokens,
      cache_tokens: daily.cache_tokens,
      cost_eur: daily.cost_eur,
      cost_usd: daily.cost_usd,
      cost_fmt: fmtCost(daily.cost_eur),
      cost_usd_fmt: "$" + daily.cost_usd.toFixed(2),
      models: formatModels(daily.models),
    },
    weekly: {
      tokens: weekly.tokens,
      tokens_fmt: fmtTokens(weekly.tokens),
      input_tokens: weekly.input_tokens,
      output_tokens: weekly.output_tokens,
      cache_tokens: weekly.cache_tokens,
      cost_eur: weekly.cost_eur,
      cost_usd: weekly.cost_usd,
      cost_fmt: fmtCost(weekly.cost_eur),
      cost_usd_fmt: "$" + weekly.cost_usd.toFixed(2),
      models: formatModels(weekly.models),
    },
  };

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(result, null, 2), "utf8");
  console.log("Token stats calculated successfully from native transcripts (Google Cloud Accurate Pricing):");
  console.log("  Today: ", result.daily.tokens_fmt, result.daily.cost_fmt, "(" + result.daily.cost_usd_fmt + ")", result.daily.models.map(m => m.name + ": " + m.tokens_fmt).join(", "));
  console.log("  Week:  ", result.weekly.tokens_fmt, result.weekly.cost_fmt, "(" + result.weekly.cost_usd_fmt + ")", result.weekly.models.map(m => m.name + ": " + m.tokens_fmt).join(", "));
}

compute().catch(console.error);
