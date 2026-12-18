// La Granja: every coding agent is a farmer tending their own crop bed (bancal)
// or livestock pen (corral). Working: watering & caring. Idle: relaxing by the hay bales.
// Blocked: waving for help. Done: celebrating harvest with golden confetti.
// Sub-agents appear as tiny farm helper animals. Click anyone to jump to their terminal.
import { View, div } from "gpui-kit";
import { agents, terminals, spaces, panes, shared, run, setAgentOrder, exec, readTextFile, home } from "herdr";
import * as A from "./art.js";

const NAP_AFTER = 10 * 60 * 1000;
const ALARM_AFTER = 5 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const MIN_PLOTS = 3;
const PLOT_SLOT = 148;

const FARM_CHAT = [
  "buena cosecha", "☕", "riego listo", "🐄 muuu", "🌻",
  "lgtm", "a sembrar", "🐑 beee", "todo verde", "descanso...",
  "¡se rompió la pala! 💥", "afilando azadón", "cuidado con las piedras",
];
const CONFETTI = ["#f6c945", "#e05252", "#58b368", "#4f86f7", "#e88da3", "#f08c3a"];
const STATUS_COLOR = { working: "#3d8be0", blocked: "#e05252", done: "#58c26b", idle: "#9aa0aa" };
const PROGRAM_COLOR = {
  claude: "#d97757",
  codex: "#e8e8e8",
  gemini: "#4f86f7",
  cursor: "#4a4a55",
  opencode: "#58b368",
  amp: "#9b6bdc",
};
const SPACE_MARK = {
  ansi6: "#22a99a", ansi3: "#e3814f", ansi4: "#5b8def",
  ansi5: "#8b7cf6", ansi2: "#3fae6a", ansi1: "#d9649a",
};

function skyFor(hour) {
  if (hour < 5 || hour >= 21) return { top: "#141f3d", bottom: "#273b6b", stars: true, night: true };
  if (hour < 7) return { top: "#8fbce6", bottom: "#f5be8f", stars: false, night: false };
  if (hour < 17) return { top: "#69b8f0", bottom: "#bfe6fc", stars: false, night: false };
  if (hour < 19) return { top: "#f5bd7a", bottom: "#f28f63", stars: false, night: false };
  return { top: "#383a6e", bottom: "#d9775c", stars: false, night: true };
}

const clockStr = (d) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
const isRemote = (addr) => addr.includes("/");

const cleanTitle = (s) =>
  (s ?? "")
    .replace(/^(?:\[ [!.] \] |[✋⏳]\uFE0F?(?=\s)|(?!(?:\p{Emoji}\uFE0F|[#*]\u20E3))[^\p{L}\p{N}\p{Ps}\p{Pi}\p{Emoji_Presentation}])+/u, "")
    .trim();

function resolveAgentLabel(a, paneInfo, tabInfo) {
  const prog = a?.program?.name || a?.app || "";
  const paneTitle = cleanTitle(paneInfo?.title || a?.title);
  const tabName = tabInfo?.name && !tabInfo.name.startsWith("t") && !/^\d+$/.test(tabInfo.name) ? tabInfo.name : null;
  const paneCustomName = paneInfo?.name;

  // 1. If user named the pane explicitly
  if (paneCustomName) return paneCustomName;
  // 2. If tab has a meaningful name
  if (tabName && tabName !== prog) return tabName;
  // 3. If pane/agent has a meaningful live title (not raw path or internal terminal ID)
  const isTerminalId = /^t\d+[a-z0-9]*$/i.test(paneTitle);
  const isPath = /^[~/]|^[A-Za-z]:\\/.test(paneTitle);
  if (paneTitle && !isTerminalId && !isPath && paneTitle !== a.address && paneTitle !== prog) {
    return paneTitle;
  }
  // 4. Fallback to program/agent name (e.g. "Claude", "Gemini", "Codex", or paneInfo.branch)
  if (prog) return prog;
  if (paneInfo?.branch) return paneInfo.branch;
  return paneTitle || a.address.split("/").pop() || "agente";
}

const programColorOf = (a) => {
  const names = `${a?.program?.key ?? ""} ${a?.app ?? ""}`.toLowerCase();
  return Object.entries(PROGRAM_COLOR).find(([k]) => names.includes(k))?.[1] ?? "#58b368";
};
const descendants = (all, addr) =>
  all
    .filter((t) => t.parent === addr && t.state === "live")
    .flatMap((t) => [t, ...descendants(all, t.address)]);

function spaceTileColor(spaceId, colorsMap) {
  const key = colorsMap?.[spaceId];
  return SPACE_MARK[key] ?? (typeof key === "string" && key.startsWith("#") ? key : "#58b368");
}

function renderSky(W, horizonY, sky) {
  const els = [];
  els.push(div().absolute().left(0).top(0).w(W).h(horizonY).bg(sky.bottom));
  els.push(div().absolute().left(0).top(0).w(W).h(Math.round(horizonY * 0.58)).bg(sky.top));

  // Sun or Moon
  els.push(
    div().absolute().left(Math.max(40, W - 86)).top(14).size(26).rounded_full()
      .bg(sky.stars ? "#f7f1d5" : "#ffe47a")
      .border_2().border_color(sky.stars ? "#dfd6b0" : "#f5c542")
  );

  // Stars at night or drifting clouds by day
  if (sky.stars) {
    for (let sx = 32; sx < W - 110; sx += 92) {
      const sy = 10 + ((sx * 17) % 36);
      els.push(
        div().absolute().left(sx).top(sy).size(3).rounded_full().bg("#fff7d6")
          .loop("opacity", { from: 0.25, to: 1, period: 1600 + (sx % 700) })
      );
    }
  } else {
    for (let cx = 60, i = 0; cx < W - 120; cx += 240, i++) {
      const cy = 12 + (i % 2) * 16;
      els.push(
        div().absolute().left(cx).top(cy).w(54).h(18)
          .loop("left", { from: cx, to: cx + 22, period: 7000 + i * 1100 })
          .child(div().absolute().left(6).top(7).w(42).h(10).rounded_full().bg("#ffffff").opacity(0.9))
          .child(div().absolute().left(14).top(2).w(18).h(14).rounded_full().bg("#ffffff").opacity(0.92))
          .child(div().absolute().left(28).top(4).w(14).h(12).rounded_full().bg("#ffffff").opacity(0.9))
      );
    }
  }
  return els;
}

function renderGround(W, H, horizonY, compact = false) {
  const els = [];
  // Rolling background hills
  const hillH = compact ? 36 : 52;
  const hillTopOffset = compact ? 14 : 22;
  for (let hx = -30, i = 0; hx < W + 120; hx += 220, i++) {
    els.push(
      div().absolute().left(hx).top(horizonY - hillTopOffset - (i % 2) * 6).w(280).h(hillH).rounded_full()
        .bg(i % 2 === 0 ? "#7bc96f" : "#6ab85f")
    );
  }
  // Main meadow pasture
  els.push(div().absolute().left(0).top(horizonY).w(W).h(H - horizonY).bg("#8ad167"));
  // Dirt walking path along the bottom
  const pathH = compact ? 22 : 40;
  const pathY = H - pathH;
  els.push(div().absolute().left(0).top(pathY).w(W).h(pathH).bg("#d6b27c").border_t_2().border_color("#b8915c"));
  // White wooden farm fence along the horizon
  els.push(div().absolute().left(0).top(horizonY - (compact ? 8 : 12)).w(W).h(compact ? 2 : 3).bg("#f7f1e3").border_1().border_color("#d4c6ab"));
  els.push(div().absolute().left(0).top(horizonY - (compact ? 3 : 5)).w(W).h(compact ? 2 : 3).bg("#f7f1e3").border_1().border_color("#d4c6ab"));
  const fenceH = compact ? 12 : 18;
  for (let fx = 12; fx < W; fx += 34) {
    els.push(div().absolute().left(fx).top(horizonY - fenceH + 2).w(compact ? 3 : 4).h(fenceH).rounded_t(1).bg("#fffaf0").border_1().border_color("#d4c6ab"));
  }
  return els;
}

function renderScoreboard(x, y, counts, compact = false) {
  if (compact) {
    const badge = (label, value, color) =>
      div().flex().items_center().gap(4).px(5).py(2).rounded(4).bg("#fff8e8").border_1().border_color("#8d6542")
        .child(div().text_size(11).font_bold().text_color("#4a3320").child(label))
        .child(div().px(5).rounded(3).bg(color).text_size(11).font_bold().text_color("#ffffff").child(String(value)));

    return div().absolute().right(12).top(6).flex().flex_row().gap(5)
      .child(div().px(6).py(2).rounded(4).bg("#8f2626").text_size(11).font_bold().text_color("#ffffff").child("GRANJA"))
      .child(badge("TRAB", counts.working, "#3d8be0"))
      .child(badge("COSECHA", counts.done, "#58a868"))
      .child(badge("BLOQ", counts.blocked, "#e05252"))
      .child(badge("DESC", counts.idle, "#9aa0aa"));
  }

  const row = (label, value, color) =>
    div().flex().items_center().justify_between().gap(8).text_size(11).font_bold()
      .child(div().text_color("#4a3320").child(label))
      .child(div().px(5).py(1).rounded(3).bg(color).text_color("#ffffff").child(String(value)));

  return div().absolute().left(x).top(y).w(140).rounded(6).bg("#fff8e8").border_2().border_color("#8d6542").p(7)
    .flex().flex_col().gap(3)
    .child(div().text_size(12).font_bold().text_color("#8f2626").child("LA GRANJA"))
    .child(row("TRABAJANDO", counts.working, "#3d8be0"))
    .child(row("COSECHA", counts.done, "#58a868"))
    .child(row("BLOQUEADO", counts.blocked, "#e05252"))
    .child(row("DESCANSO", counts.idle, "#9aa0aa"));
}

function renderRemoteBoard(x, y, remotes, compact = false) {
  if (!remotes.length) return null;
  if (compact) {
    return div().absolute().left(x).top(6).flex().flex_row().gap(4).items_center()
      .child(div().text_size(11).font_bold().text_color("#4a2e12").child("REMOTA:"))
      .children(
        remotes.slice(0, 4).map((a) =>
          div().id(`remote-${a.address}`).px(6).py(2).rounded(4).bg("#f7ebd2")
            .border_1().border_color(STATUS_COLOR[a.status] ?? "#9aa0aa")
            .cursor_pointer().text_size(11).font_bold().text_color("#2d1f18")
            .child(a.address.split("/")[0])
            .on_click(() => run("pane.focus", { pane: a.pane }))
        )
      );
  }
  return div().absolute().left(x).top(y).rounded(6).bg("#fff8e8").border_2().border_color("#8d6542").p(6)
    .flex().flex_col().gap(4)
    .child(div().text_size(11).font_bold().text_color("#4a2e12").child("GRANJA REMOTA"))
    .child(
      div().flex().flex_row().gap(4).children(
        remotes.slice(0, 4).map((a) =>
          div().id(`remote-${a.address}`).px(6).py(2).rounded(4).bg("#f7ebd2")
            .border_2().border_color(STATUS_COLOR[a.status] ?? "#9aa0aa")
            .cursor_pointer().text_size(11).font_bold().text_color("#2d1f18")
            .child(a.address.split("/")[0])
            .on_click(() => run("pane.focus", { pane: a.pane }))
        )
      )
    );
}

// Model color dots for badges in token panel
const MODEL_COLORS = {
  Flash: "#3d8be0",
  Neon: "#a855f7",
  Hydrogen: "#06b6d4",
  Carbon: "#10b981",
  Argon: "#f59e0b",
  Pro: "#ec4899",
  Qwen: "#84cc16",
  DeepSeek: "#6366f1",
  Otro: "#9ca3af",
};

// Panel de Tokens, Costes y Modelos al lado del establo estilo Cartel de Madera Rústica
function renderTokenPanel(x, y, stats, mode = "daily", onToggle = null, compact = false, groundY = 110) {
  if (!stats) return null;
  const isWeekly = mode === "weekly";
  const data = isWeekly ? stats.weekly : stats.daily;
  if (!data) return null;

  const title = isWeekly ? "Semana" : "Hoy";
  const pillActive = (active) =>
    active
      ? { bg: "#78350f", border: "#fde047", text: "#fffbeb" }
      : { bg: "#451a03", border: "#78350f", text: "#fde68a" };

  const dailyStyle = pillActive(!isWeekly);
  const weeklyStyle = pillActive(isWeekly);

  // Model breakdown badges estilo madera oscura tallada
  const modelPills = (data.models || []).slice(0, compact ? 3 : 4).map((m) => {
    const dotColor = MODEL_COLORS[m.name] || "#eab308";
    return div()
      .flex().items_center().gap(3).px(compact ? 4 : 5).py(1).rounded(3)
      .bg("#3d1d0c").border_1().border_color("#5e2d13")
      .child(div().size(compact ? 5 : 6).rounded_full().flex_none().bg(dotColor))
      .child(div().text_size(compact ? 9 : 10).font_bold().text_color("#fef3c7").child(`${m.name}`))
      .child(div().text_size(compact ? 9 : 10).font_bold().text_color("#86efac").child(`${m.tokens_fmt}`));
  });

  const panelW = compact ? 152 : 172;
  const postH = Math.max(30, groundY - y + 4);

  // Container wrapper that includes the rustic wooden ground posts + the signboard
  const wrapper = div()
    .id("farm-token-board")
    .absolute().left(x).top(y)
    .w(panelW).h(postH);

  // 2 Heavy wooden posts holding the sign in the ground
  wrapper.child(div().absolute().left(14).top(18).w(compact ? 6 : 8).h(postH - 16).bg("#542a13").border_1().border_color("#3b1a09"));
  wrapper.child(div().absolute().right(14).top(18).w(compact ? 6 : 8).h(postH - 16).bg("#542a13").border_1().border_color("#3b1a09"));

  // Main rustic wooden board
  const board = div()
    .absolute().left(0).top(0)
    .w(panelW)
    .px(compact ? 6 : 8).py(compact ? 5 : 6)
    .rounded(6)
    .bg("#5c2d14") // Warm rustic oak wood
    .border_2().border_color("#381909")
    .shadow_sm()
    .flex().flex_col().gap(compact ? 2 : 3);

  // Top/bottom horizontal wooden plank seams and iron mounting nail bolts
  board.child(div().absolute().left(0).top(compact ? 23 : 26).w(panelW - 4).h(1).bg("#381909").opacity(0.6));
  board.child(div().absolute().left(0).top(compact ? 43 : 48).w(panelW - 4).h(1).bg("#381909").opacity(0.6));
  // Iron nails in 4 corners
  board.child(div().absolute().left(3).top(3).size(3).rounded_full().bg("#1c0f08"));
  board.child(div().absolute().right(3).top(3).size(3).rounded_full().bg("#1c0f08"));
  board.child(div().absolute().left(3).bottom(3).size(3).rounded_full().bg("#1c0f08"));
  board.child(div().absolute().right(3).bottom(3).size(3).rounded_full().bg("#1c0f08"));

  // Header row: Current tokens badge + Segmented Switcher [Hoy | Sem]
  const header = div()
    .flex().items_center().justify_between()
    .child(
      div().flex().items_center().gap(3)
        .child(
          div().text_size(compact ? 10 : 11).font_bold().text_color("#fde047")
            .child(`🪙 ${data.tokens_fmt}`)
        )
    )
    .child(
      div().flex().items_center().gap(2)
        .child(
          div()
            .id("farm-btn-daily")
            .cursor_pointer()
            .px(compact ? 5 : 6).py(1).rounded(3)
            .bg(dailyStyle.bg).border_1().border_color(dailyStyle.border)
            .text_size(compact ? 9 : 10).font_bold().text_color(dailyStyle.text)
            .child("Hoy")
            .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
            .on_click((_e, cx) => {
              cx.stop_propagation();
              if (isWeekly && onToggle) onToggle(cx, "daily");
            })
        )
        .child(
          div()
            .id("farm-btn-weekly")
            .cursor_pointer()
            .px(compact ? 5 : 6).py(1).rounded(3)
            .bg(weeklyStyle.bg).border_1().border_color(weeklyStyle.border)
            .text_size(compact ? 9 : 10).font_bold().text_color(weeklyStyle.text)
            .child("Sem")
            .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
            .on_click((_e, cx) => {
              cx.stop_propagation();
              if (!isWeekly && onToggle) onToggle(cx, "weekly");
            })
        )
    );

  // Middle row: Cost in USD prominent
  const costRow = div()
    .flex().items_center().justify_between()
    .child(
      div().text_size(compact ? 9 : 10).font_bold().text_color("#fed7aa")
        .child(`Gasto ${title}:`)
    )
    .child(
      div().text_size(compact ? 11 : 12).font_bold().text_color("#4ade80")
        .child(`${data.cost_fmt}`)
    );

  // Bottom row: Model breakdown chips
  const modelsContainer = div()
    .flex().flex_wrap().gap(compact ? 2 : 3).items_center()
    .children(modelPills);

  board.child(header).child(costRow).child(modelsContainer);
  wrapper.child(board);
  return wrapper;
}

export default class Farm extends View {
  init(_props, cx) {
    this.size = { width: 1400, height: 145 };
    this.now = new Date();
    this.hovered = null;
    this.dogX = 180;
    this.dogSleep = false;
    this.chatIdx = 0;
    this.sessionSeed = Math.floor(Math.random() * 100000);
    this.tokenStats = null;
    this.tokenMode = "daily"; // "daily" | "weekly"

    const loadStats = async () => {
      try {
        const p = `${home()}/.config/herdr-app/mods/farm/token_stats.json`;
        const content = await readTextFile(p);
        if (content) {
          this.tokenStats = JSON.parse(content);
          cx.notify();
        }
      } catch (e) {}
    };

    const refreshTelemetry = async () => {
      try {
        const scriptPath = `${home()}/.config/herdr-app/mods/farm/compute_stats.cjs`;
        await exec("node", [scriptPath], { timeout: 10000 });
        await loadStats();
      } catch (e) {
        await loadStats();
      }
    };

    // Load initial stats immediately
    loadStats();
    // Run background aggregation after 3 seconds, then every 15 minutes (900,000 ms)
    cx.timer.after(3000, () => refreshTelemetry());
    cx.timer.every(15 * 60 * 1000, () => refreshTelemetry());

    cx.timer.every(30000, (cx) => {
      this.now = new Date();
      cx.notify();
    });
    cx.timer.every(7000, (cx) => {
      this.chatIdx = (this.chatIdx + 1) % FARM_CHAT.length;
      const span = Math.max(240, this.size.width - 260);
      this.dogX = 130 + ((this.dogX * 37 + 193) % span);
      this.dogSleep = (this.chatIdx % 4) === 0;
      cx.notify();
    });
  }

  render(cx) {
    const W = Math.max(520, this.size.width);
    const H = Math.max(90, this.size.height);
    const compact = H < 170;
    const horizonY = Math.round(H * (compact ? 0.38 : 0.44));
    const groundY = H - (compact ? 22 : 38);
    const sky = skyFor(this.now.getHours());

    const allAgents = agents() ?? [];
    const allTerms = terminals() ?? [];
    const allSpaces = spaces() ?? [];
    const allPanes = panes() ?? [];
    const spaceColors = shared("space.colors") ?? {};

    const localAgents = allAgents.filter((a) => !isRemote(a.address));
    const remoteAgents = allAgents.filter((a) => isRemote(a.address));
    setAgentOrder([...localAgents, ...remoteAgents].map((a) => a.address));

    const spaceById = new Map(allSpaces.map((s) => [s.id, s]));
    const paneById = new Map(allPanes.map((p) => [p.pane, p]));
    const tabChangedAt = new Map();
    const tabWorkingSince = new Map();
    for (const sp of allSpaces) {
      for (const tb of sp.tabs ?? []) {
        tabChangedAt.set(tb.id, tb.changed_at ?? 0);
        if (tb.working_since) tabWorkingSince.set(tb.id, tb.working_since);
      }
    }

    const nowMs = Date.now();
    // Filter agents to show only those active or used within the last 24 hours
    const isRecentAgent = (a) => {
      // Actively running, blocked, done or currently focused
      if (a.status === "working" || a.status === "blocked" || a.status === "done" || a.focused) return true;
      const changed = tabChangedAt.get(a.tab);
      if (changed && (nowMs - changed) < ONE_DAY_MS) return true;
      // If no tab change recorded but space was changed recently
      const sp = spaceById.get(a.space);
      if (sp?.last_active && (nowMs - sp.last_active) < ONE_DAY_MS) return true;
      return false;
    };

    const activeLocalAgents = localAgents.filter(isRecentAgent);
    const activeRemoteAgents = remoteAgents.filter(isRecentAgent);

    const counts = { working: 0, done: 0, blocked: 0, idle: 0 };
    for (const a of [...activeLocalAgents, ...activeRemoteAgents]) counts[a.status] = (counts[a.status] ?? 0) + 1;

    const els = [];
    els.push(...renderSky(W, horizonY, sky));
    els.push(...renderGround(W, H, horizonY, compact));

    // Layout geometry: Barn on left, Token Panel next to Barn, Plots centered, Hay Lounge on right
    const barnW = compact ? 80 : 106;
    const barnX = 14;
    const tokenPanelW = compact ? 152 : 172;
    const tokenPanelX = barnX + barnW + 8;
    const loungeW = compact ? 92 : 114;
    const loungeX = Math.max(barnX + barnW + 20, W - loungeW - 14);

    const leftBoundary = (this.tokenStats ? tokenPanelX + tokenPanelW + 12 : barnX + barnW + 12);
    const plotCount = Math.max(MIN_PLOTS, activeLocalAgents.length);
    const usableW = Math.max(260, loungeX - leftBoundary);
    const step = Math.min(PLOT_SLOT, Math.floor(usableW / plotCount));
    const plotsStart = leftBoundary + Math.max(0, Math.floor((usableW - step * plotCount) / 2));

    // Orchard trees when strip is wide
    if (plotsStart > leftBoundary + 38) els.push(A.appleTree(leftBoundary - 6, horizonY + (compact ? 16 : 26), compact));
    if (loungeX - (plotsStart + step * plotCount) > 50) {
      els.push(A.appleTree(loungeX - (compact ? 44 : 62), horizonY + (compact ? 16 : 26), compact));
    }

    // Barn + Token Panel + Scoreboard + Remote Board + Hay Lounge
    els.push(A.barn(barnX, groundY - 2, clockStr(this.now), sky.night, compact));

    // Token & Cost telemetry panel placed next to the Barn clock
    let tokenPanelEl = null;
    if (this.tokenStats) {
      const panelY = compact ? 8 : 10;
      const toggleFn = (actionCx, targetMode) => {
        this.tokenMode = targetMode || (this.tokenMode === "daily" ? "weekly" : "daily");
        (actionCx || cx).notify();
      };
      tokenPanelEl = renderTokenPanel(tokenPanelX, panelY, this.tokenStats, this.tokenMode, toggleFn, compact, groundY);
    }

    els.push(renderScoreboard(W - 132, 10, counts, compact));
    const remoteBoard = renderRemoteBoard(tokenPanelX + (this.tokenStats ? tokenPanelW + 8 : 0), 10, activeRemoteAgents, compact);
    if (remoteBoard) els.push(remoteBoard);
    els.push(A.hayLounge(loungeX, groundY - 2, compact));

    // Alarm red tint if any agent has been blocked > 5 min
    const fireAlarm = activeLocalAgents.some(
      (a) => a.status === "blocked" && tabChangedAt.get(a.tab) && nowMs - tabChangedAt.get(a.tab) > ALARM_AFTER
    );
    if (fireAlarm) {
      els.push(
        div().absolute().left(0).top(0).w(W).h(H).bg("#e05252")
          .loop("opacity", { from: 0.04, to: 0.2, period: 700 })
      );
    }

    // Draw plots (bancales de cultivo) and their assigned farmers
    const idleFarmers = [];
    for (let i = 0; i < plotCount; i++) {
      const a = activeLocalAgents[i] ?? null;
      // When agent starts working, vary the crop by its start/change timestamp so each task cycle can grow a different crop
      const taskCycle = a ? (tabWorkingSince.get(a.tab) || tabChangedAt.get(a.tab) || this.sessionSeed) : this.sessionSeed;
      const plot = A.plotFor(i, a?.address, taskCycle);
      const px = plotsStart + i * step + Math.max(0, Math.floor((step - 108) / 2));
      const py = groundY - (compact ? 58 : 64);
      const status = a?.status ?? "empty";

      const plotCard = div()
        .id(a ? `plot-${a.address}` : `plot-empty-${i}`)
        .absolute().left(px).top(py).w(108).h(compact ? 80 : 96);

      if (a) {
        plotCard
          .cursor_pointer()
          .on_click(() => run("pane.focus", { pane: a.pane }))
          .on_hover((over) => {
            this.hovered = over ? a.address : (this.hovered === a.address ? null : this.hovered);
            cx.notify();
          });
      }

      // Growth stage calculation:
      // - No agent assigned OR idle: stage 0 (empty plot with fresh soil)
      // - Done (harvest finished): stage 3 (full harvest & fruits)
      // - Working / Blocked: grows gradually from sprouts (stage 1) to half-grown (stage 2) to full (stage 3)
      let growthStage = 0;
      if (a) {
        if (a.status === "done") {
          growthStage = 3;
        } else if (a.status === "working" || a.status === "blocked") {
          const since = tabWorkingSince.get(a.tab) || tabChangedAt.get(a.tab) || nowMs;
          const elapsed = Math.max(0, nowMs - since);
          if (elapsed < 15000) {
            growthStage = 1; // 0-15s: first green sprouts popping up
          } else if (elapsed < 45000) {
            growthStage = 2; // 15-45s: half-grown plants / flowering
          } else {
            growthStage = 3; // >45s: mature full plants / fruitful
          }
        } else {
          // idle: empty plot
          growthStage = 0;
        }
      }

      // Raised wooden crop bed (all plots are crops/huertos)
      plotCard.child(
        div().absolute().left(0).top(compact ? 2 : 6).child(
          A.cropBed(plot.type, status, growthStage)
        )
      );

      // Git branch wooden stake sign
      const paneInfo = a ? paneById.get(a.pane) : null;
      if (paneInfo?.branch) {
        plotCard.child(
          div().absolute().left(2).top(compact ? -7 : 0).px(6).py(1).rounded(3).bg("#f7e39c")
            .border_1().border_color("#b89335").text_size(compact ? 10 : 11).font_bold().text_color("#3d2510")
            .max_w(118).overflow_hidden().whitespace_nowrap().child(paneInfo.branch)
        );
      }

      // Farmer tending this plot (unless idle -> shown at Hay Lounge)
      if (a) {
        const person = A.FARMERS[A.hashOf(a.address) % A.FARMERS.length];
        const pColor = programColorOf(a);
        const changed = tabChangedAt.get(a.tab) || nowMs;
        const napping = a.status === "idle" && nowMs - changed > NAP_AFTER;

        if (a.status === "idle") {
          idleFarmers.push({ agent: a, person, pColor, napping });
        } else {
          // Diverse farming activities: hoe (arando), water (regando), shovel (cavando)
          const ACTIONS = ["hoe", "water", "shovel"];
          const action = ACTIONS[(i + growthStage + A.hashOf(a.address)) % ACTIONS.length];

          // Broken tool logic:
          // 1. Blocked status ALWAYS breaks the tool (visual reason why the agent is stuck!)
          // 2. Working status: if multiple agents are working, the last one has a broken tool.
          //    If 1 agent is working, they have a broken tool when growthStage === 3 and hash % 2 === 0
          const workingAgents = activeLocalAgents.filter((ag) => ag.status === "working");
          const isBroken =
            a.status === "blocked" ||
            (a.status === "working" && (
              (workingAgents.length > 1 && a.address === workingAgents[workingAgents.length - 1].address) ||
              (workingAgents.length === 1 && growthStage === 3 && (A.hashOf(a.address) % 2 === 0))
            ));

          // Farmer moving container across the crop bed
          const farmerBox = div().absolute().top(compact ? -15 : -12);

          if (a.status === "working" && !isBroken) {
            // Patrol / walking movement across the crop bed (from left: -2 to left: 62)
            // Period varies per agent hash so different farmers walk at their own pace
            const walkPeriod = 4200 + (A.hashOf(a.address) % 5) * 500;
            farmerBox.left(-2).loop("left", { from: -2, to: 62, period: walkPeriod });
          } else if (isBroken || a.status === "blocked") {
            // Center of crop bed (left: 32), stopped in dismay looking at broken tool
            farmerBox.left(32);
          } else if (a.status === "done") {
            // Center of crop bed (left: 32), celebrating harvest
            farmerBox.left(32);
          } else {
            farmerBox.left(14);
          }

          farmerBox.child(
            A.farmer(person, a.status, { programColor: pColor, action, broken: isBroken })
          );

          // Status speech bubble (aligned directly on top of the farmer)
          if (a.status === "blocked") {
            const urgent = nowMs - changed > ALARM_AFTER;
            let bubbleText = urgent ? "¡SOCORRO!" : "¡AYUDA!";
            if (action === "shovel") bubbleText = urgent ? "¡PALA ROTA!" : "¡SE ROMPIÓ!";
            else if (action === "hoe") bubbleText = urgent ? "¡AZADÓN ROTO!" : "¡MI AZADÓN!";
            else if (action === "water") bubbleText = urgent ? "¡SIN AGUA!" : "¡FUGA!";

            farmerBox.child(
              div().absolute().left(-4).top(compact ? -16 : -20).px(7).py(1).rounded(6).bg("#e05252")
                .text_size(compact ? 10 : 11).font_bold().text_color("#ffffff")
                .loop("opacity", { from: 0.4, to: 1, period: 450 })
                .child(bubbleText)
            );
          } else if (a.status === "working" && isBroken) {
            const toolAlert = action === "shovel" ? "¡PALA ROTA!" : action === "hoe" ? "¡AZADÓN ROTO!" : "¡FUGA!";
            farmerBox.child(
              div().absolute().left(-4).top(compact ? -16 : -20).px(6).py(1).rounded(6).bg("#d97706")
                .text_size(compact ? 10 : 11).font_bold().text_color("#ffffff")
                .loop("opacity", { from: 0.6, to: 1, period: 500 })
                .child(toolAlert)
            );
          } else if (a.status === "done") {
            farmerBox.child(
              div().absolute().left(-6).top(compact ? -16 : -20).px(7).py(1).rounded(6).bg("#58a868")
                .text_size(compact ? 10 : 11).font_bold().text_color("#ffffff").child("✓ ¡COSECHA!")
            );
            // Golden harvest confetti
            for (let c = 0; c < 5; c++) {
              plotCard.child(
                div().absolute().left(16 + c * 18).top(-10).size(compact ? 3 : 4).rounded(1)
                  .bg(CONFETTI[c % CONFETTI.length])
                  .loop("top", { from: -10, to: compact ? 30 : 36, period: 900 + c * 150 })
                  .loop("opacity", { from: 1, to: 0.1, period: 900 + c * 150 })
              );
            }
          }

          // Hover thought cloud showing terminal title (moves along with the walking farmer)
          if (this.hovered === a.address && a.title) {
            farmerBox.child(
              div().absolute().left(-16).top(compact ? -34 : -40).px(8).py(compact ? 1 : 2).rounded(8).bg("#ffffff")
                .border_2().border_color("#6b4930").text_size(compact ? 11 : 12).font_bold().text_color("#1f140d")
                .max_w(220).overflow_hidden().whitespace_nowrap().child(`💭 ${a.title}`)
            );
          }

          plotCard.child(farmerBox);
        }

        // Hover thought cloud for idle farmers on empty plots
        if (a.status === "idle" && this.hovered === a.address && a.title) {
          plotCard.child(
            div().absolute().left(-12).top(compact ? -38 : -44).px(8).py(compact ? 1 : 2).rounded(8).bg("#ffffff")
              .border_2().border_color("#6b4930").text_size(compact ? 11 : 12).font_bold().text_color("#1f140d")
              .max_w(220).overflow_hidden().whitespace_nowrap().child(`💭 ${a.title}`)
          );
        }

        // Sub-agents as tiny helper animals in front of the plot
        const subs = descendants(allTerms, a.address);
        subs.slice(0, 3).forEach((sub, si) => {
          plotCard.child(
            div().id(`helper-${sub.address}`).absolute().left(44 + si * 22).top(compact ? 30 : 36).cursor_pointer()
              .on_click((_e, cx) => {
                cx.stop_propagation();
                run("terminal.peek", { terminal: sub.address });
              })
              .child(A.helperAnimal(A.helperFor(sub.address), true))
          );
        });

        // Nameplate below plot: 2 clear lines (Line 1: Space/Project, Line 2: Agent task/title)
        const sp = spaceById.get(a.space);
        const focused = paneInfo?.focused === true;
        const spaceName = sp?.name || "granja";
        const tabInfo = sp?.tabs?.find((t) => t.id === a.tab);
        const agentTitle = resolveAgentLabel(a, paneInfo, tabInfo);

        const badgeW = compact ? 132 : 142;
        const badgeLeft = Math.round((108 - badgeW) / 2);

        plotCard.child(
          div().absolute().left(badgeLeft).top(compact ? 50 : 58).w(badgeW).px(6).py(compact ? 2 : 3).rounded(5)
            .bg(focused ? "#fffceb" : "#1e140edd").border_1().border_color(focused ? "#f59e0b" : "#7c5332")
            .shadow_sm().flex().flex_col().gap(1)
            // Line 1: Space badge + Space/Project name
            .child(
              div().flex().items_center().gap(5)
                .child(div().size(7).rounded(2).flex_none().bg(spaceTileColor(a.space, spaceColors)))
                .child(
                  div().text_size(compact ? 11 : 12).font_bold()
                    .text_color(focused ? "#78350f" : "#f6d09e")
                    .overflow_hidden().whitespace_nowrap().child(spaceName)
                )
            )
            // Line 2: Status indicator + Agent Name / Description
            .child(
              div().flex().items_center().gap(5)
                .child(div().size(7).rounded_full().flex_none().bg(STATUS_COLOR[a.status] ?? "#9aa0aa"))
                .child(
                  div().text_size(compact ? 11 : 12).font_bold()
                    .text_color(focused ? "#1c120a" : "#ffffff")
                    .overflow_hidden().whitespace_nowrap().child(agentTitle)
                )
            )
        );
      } else {
        // Empty plot label
        plotCard.child(
          div().absolute().left(2).top(compact ? 50 : 58).w(104).px(4).py(3).rounded(5).bg("#4f3724dd")
            .border_1().border_color("#7c5332")
            .flex().flex_col().items_center().justify_center().gap(1)
            .child(div().text_size(compact ? 10 : 11).font_bold().text_color("#fce7c8").child(plot.label))
            .child(div().text_size(9).font_bold().text_color("#d4a373").child("disponible"))
        );
      }

      els.push(plotCard);
    }

    // Draw idle farmers relaxing/napping at the Hay Lounge
    idleFarmers.forEach(({ agent, person, pColor, napping }, idx) => {
      const fx = loungeX + 6 + (idx % 3) * (compact ? 26 : 32);
      const fy = groundY - (compact ? 52 : 62) - Math.floor(idx / 3) * 12;
      const idleEl = div().id(`idle-${agent.address}`).absolute().left(fx).top(fy).cursor_pointer()
        .on_click(() => run("pane.focus", { pane: agent.pane }))
        .child(A.farmer(person, "idle", { napping, programColor: pColor }));

      const bubble = napping ? "zZz" : FARM_CHAT[(this.chatIdx + idx) % FARM_CHAT.length];
      idleEl.child(
        div().absolute().left(2).top(compact ? -14 : -16).px(compact ? 6 : 7).py(compact ? 1 : 2).rounded(6).bg("#fffdf8")
          .border_1().border_color("#b89335").text_size(compact ? 10 : 11).font_bold().text_color("#3d2510")
          .whitespace_nowrap().child(bubble)
      );
      els.push(idleEl);
    });

    // Roaming farm dog along the path
    els.push(A.farmDog(Math.min(W - 40, this.dogX), H - (compact ? 4 : 6), this.dogSleep));

    // Gentle night dim veil (placed before interactive overlay panels so clicks reach buttons)
    if (sky.night) {
      els.push(div().absolute().left(0).top(0).w(W).h(H).bg("#0c142e").opacity(0.24));
    }

    // Token Panel rendered after night veil to ensure full clickability and sharp contrast
    if (tokenPanelEl) {
      els.push(tokenPanelEl);
    }

    return div()
      .relative().w_full().h_full().overflow_hidden()
      .on_resize((bounds) => {
        if (Math.abs(bounds.width - this.size.width) > 4 || Math.abs(bounds.height - this.size.height) > 4) {
          this.size = { width: bounds.width, height: bounds.height };
          cx.notify();
        }
      })
      .children(els);
  }
}
