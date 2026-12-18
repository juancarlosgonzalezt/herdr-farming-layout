// Farm art primitives built with native gpui-kit elements:
// chibi farmers, crop beds (bancales), livestock pens (corrales), barn, windmill,
// hay-bale lounge, farm dog, trees, clouds, and helper animals.
import { div } from "gpui-kit";

export const FARMERS = [
  { name: "Mateo", skin: "#f6c9a5", hair: "#5a3825", shirt: "#e0604c", overalls: "#3d6b99", ribbon: "#d94f4f" },
  { name: "Clara", skin: "#f2bfa0", hair: "#8a4b2a", shirt: "#f2c14e", overalls: "#4a7c59", ribbon: "#58a868" },
  { name: "Bruno", skin: "#d99b72", hair: "#2f2523", shirt: "#7ab3d4", overalls: "#6d513b", ribbon: "#e08b3d" },
  { name: "Alba",  skin: "#fae0c8", hair: "#c77d3e", shirt: "#e88da3", overalls: "#4f6d8c", ribbon: "#c95b7a" },
  { name: "Nico",  skin: "#e8b48c", hair: "#3d2c24", shirt: "#88c999", overalls: "#586f8c", ribbon: "#3d8be0" },
  { name: "Vera",  skin: "#c7865e", hair: "#241d1c", shirt: "#f5a462", overalls: "#3f6958", ribbon: "#e05252" },
  { name: "Leo",   skin: "#f5cdb0", hair: "#6b472d", shirt: "#b89ae0", overalls: "#476985", ribbon: "#8b66c4" },
  { name: "Sol",   skin: "#e5ac84", hair: "#472c20", shirt: "#f7d469", overalls: "#7d543e", ribbon: "#d97757" },
];

export const PLOTS = [
  { kind: "crop", type: "tomates",    label: "Tomates",    badge: "#e05252" },
  { kind: "crop", type: "lechugas",   label: "Lechugas",   badge: "#4fae5a" },
  { kind: "crop", type: "girasoles",  label: "Girasoles",  badge: "#e8b423" },
  { kind: "crop", type: "berenjenas", label: "Berenjenas", badge: "#7b4b94" },
  { kind: "crop", type: "zanahorias", label: "Zanahorias", badge: "#e87a2e" },
  { kind: "crop", type: "pimientos",  label: "Pimientos",  badge: "#e04545" },
  { kind: "crop", type: "calabazas",  label: "Calabazas",  badge: "#e06d2b" },
  { kind: "crop", type: "remolachas", label: "Remolachas", badge: "#a83256" },
  { kind: "crop", type: "fresas",     label: "Fresas",     badge: "#d94364" },
  { kind: "crop", type: "sandias",    label: "Sandías",    badge: "#2d8a4e" },
  { kind: "crop", type: "maiz",       label: "Maíz",       badge: "#e0b43d" },
  { kind: "crop", type: "lavanda",    label: "Lavanda",    badge: "#8b72be" },
];

export const HELPERS = [
  { kind: "pollito", body: "#ffe066", accent: "#e8832a", ear: "#ffd23f" },
  { kind: "cordero", body: "#fffaf0", accent: "#4a403a", ear: "#e6d8c8" },
  { kind: "cerdito", body: "#f7b2c4", accent: "#d97790", ear: "#f29ab0" },
  { kind: "patito",  body: "#ffdf59", accent: "#eb8a2f", ear: "#ffdf59" },
  { kind: "conejo",  body: "#e8dfd5", accent: "#f2a7b8", ear: "#d4c7b8" },
  { kind: "ternero", body: "#ffffff", accent: "#3b3532", ear: "#f2b8c6" },
];

export function hashOf(str) {
  let n = 2166136261;
  for (const ch of str) n = Math.imul(n ^ ch.charCodeAt(0), 16777619) >>> 0;
  return n;
}

export const plotFor = (index, address, seed = 0) => {
  if (address) {
    const n = hashOf(`${address}:${seed}`);
    return PLOTS[n % PLOTS.length];
  }
  return PLOTS[(index + seed) % PLOTS.length];
};

export const helperFor = (address) => HELPERS[hashOf(address) % HELPERS.length];

// Draw a cozy chibi farmer (44x56 px box, feet on bottom).
// action: "water" (watering can) | "shovel" (digging with shovel) | "hoe" (tilling soil)
// broken: true if tool is snapped/broken
export function farmer(person, status, { facingLeft = false, napping = false, programColor = "#58b368", action = "water", broken = false } = {}) {
  const working = status === "working";
  const blocked = status === "blocked";
  const done = status === "done";
  const isBroken = broken || blocked;

  const bob = working
    ? (isBroken
      ? { from: 0, to: -2, period: 280 }
      : action === "shovel"
        ? { from: 0, to: -4, period: 500 }
        : action === "hoe"
          ? { from: 0, to: -4, period: 550 }
          : { from: 0, to: -3, period: 650 })
    : done
      ? { from: 0, to: -8, period: 420 }
      : blocked
        ? { from: 0, to: -5, period: 340 }
        : null;

  const body = div().relative().w(44).h(56);

  // Ground shadow
  body.child(div().absolute().left(10).top(50).w(24).h(5).rounded_full().bg("#000000").opacity(0.18));

  const fig = div().absolute().left(0).top(0).w(44).h(54);
  if (bob) fig.loop("top", bob);

  // Boots (alternating walking step animation when working)
  const leftBoot = div().absolute().left(14).w(6).h(6).rounded(2).bg("#593a24").border_1().border_color("#3b2516");
  const rightBoot = div().absolute().left(24).w(6).h(6).rounded(2).bg("#593a24").border_1().border_color("#3b2516");

  if (working && !isBroken) {
    leftBoot.top(46).loop("top", { from: 46, to: 43, period: 340 });
    rightBoot.top(43).loop("top", { from: 43, to: 46, period: 340 });
  } else {
    leftBoot.top(46);
    rightBoot.top(46);
  }
  fig.child(leftBoot);
  fig.child(rightBoot);

  // Overalls & shirt torso
  fig.child(div().absolute().left(13).top(31).w(18).h(16).rounded(4).bg(person.shirt).border_1().border_color("#3d2b22"));
  fig.child(div().absolute().left(14).top(36).w(16).h(11).rounded_b(4).bg(person.overalls));
  // Overall straps & brass buttons
  fig.child(div().absolute().left(16).top(31).w(3).h(7).bg(person.overalls));
  fig.child(div().absolute().left(25).top(31).w(3).h(7).bg(person.overalls));
  fig.child(div().absolute().left(17).top(36).size(2).rounded_full().bg("#f6d98a"));
  fig.child(div().absolute().left(25).top(36).size(2).rounded_full().bg("#f6d98a"));

  // Arms and Tools
  if (done) {
    // Joyful celebration arms raised
    fig.child(div().absolute().left(7).top(23).w(6).h(11).rounded(3).bg(person.shirt).border_1().border_color("#3d2b22"));
    fig.child(div().absolute().left(31).top(23).w(6).h(11).rounded(3).bg(person.shirt).border_1().border_color("#3d2b22"));
    fig.child(div().absolute().left(8).top(21).size(4).rounded_full().bg(person.skin));
    fig.child(div().absolute().left(32).top(21).size(4).rounded_full().bg(person.skin));
  } else if (!working && !blocked) {
    // Idle posture
    fig.child(div().absolute().left(8).top(33).w(5).h(9).rounded(3).bg(person.shirt).border_1().border_color("#3d2b22"));
    fig.child(div().absolute().left(31).top(33).w(5).h(9).rounded(3).bg(person.shirt).border_1().border_color("#3d2b22"));
    if (!napping) {
      // Warm cider mug
      fig.child(div().absolute().left(33).top(36).w(6).h(6).rounded(2).bg(programColor).border_1().border_color("#3b2516"));
    }
  } else if (isBroken) {
    // BROKEN TOOL STATE (either blocked or accidental tool snap while working)
    // Farmer in shock: left arm on head in dismay, right arm clutching broken handle/stump
    fig.child(div().absolute().left(7).top(21).w(6).h(11).rounded(3).bg(person.shirt).border_1().border_color("#3d2b22"));
    fig.child(div().absolute().left(8).top(18).size(4).rounded_full().bg(person.skin));
    fig.child(div().absolute().left(28).top(30).w(7).h(7).rounded(2).bg(person.shirt).border_1().border_color("#3d2b22"));
    fig.child(div().absolute().left(32).top(32).size(4).rounded_full().bg(person.skin));

    if (action === "shovel") {
      // Pala rota: snapped wooden shaft in hand, metal blade stuck against a rock with crack spark
      fig.child(div().absolute().left(31).top(26).w(7).h(4).rounded(2).bg("#593a24").border_1().border_color("#3d2516"));
      fig.child(div().absolute().left(33).top(29).w(3).h(8).bg("#8a5a2e").border_1().border_color("#593a24"));
      fig.child(div().absolute().left(32).top(36).w(5).h(2).bg("#d9822b")); // wood splinters
      // Stubborn rock
      fig.child(div().absolute().left(29).top(47).w(8).h(5).rounded(2).bg("#71777d").border_1().border_color("#45494d"));
      // Blade stuck in ground
      fig.child(div().absolute().left(33).top(45).w(9).h(8).rounded_b(4).bg("#8c9ba6").border_1().border_color("#475560"));
      // Snapped lower stick
      fig.child(div().absolute().left(36).top(40).w(3).h(6).bg("#8a5a2e").border_1().border_color("#593a24"));
      fig.child(div().absolute().left(35).top(39).w(5).h(2).bg("#d9822b"));
      // Break crack effect
      fig.child(div().absolute().left(32).top(36).text_size(9).child("💥"));
    } else if (action === "hoe") {
      // Azadón roto: iron head popped off, bare wooden stick with frayed splinters
      fig.child(div().absolute().left(31).top(28).w(4).h(10).bg("#9c7442").border_1().border_color("#5c4021"));
      fig.child(div().absolute().left(30).top(37).w(6).h(2).bg("#db9146")); // splinters
      // Detached iron hoe head lying in the furrow
      fig.child(div().absolute().left(38).top(48).w(7).h(5).rounded(2).bg("#47525a").border_1().border_color("#22282c"));
      // Spark
      fig.child(div().absolute().left(34).top(36).text_size(8).child("⚡"));
    } else {
      // Regadera rota / fuga: dented watering can tipped over, broken spout, spilled puddle
      fig.child(div().absolute().left(32).top(43).w(10).h(7).rounded(2).bg(programColor).border_1().border_color("#2e2420"));
      fig.child(div().absolute().left(44).top(47).w(5).h(3).rounded(1).bg(programColor).border_1().border_color("#2e2420"));
      fig.child(div().absolute().left(28).top(49).w(20).h(4).rounded_full().bg("#6ec6ff").opacity(0.8)); // puddle
      fig.child(div().absolute().left(34).top(39).text_size(9).child("💥"));
    }
  } else {
    // NORMAL WORKING ACTIVITIES (water, shovel, hoe)
    if (action === "shovel") {
      // PALA: digging rhythmically with flying soil particles
      fig.child(div().absolute().left(8).top(33).w(5).h(9).rounded(3).bg(person.shirt).border_1().border_color("#3d2b22"));
      fig.child(div().absolute().left(28).top(31).w(7).h(7).rounded(2).bg(person.shirt).border_1().border_color("#3d2b22"));
      fig.child(div().absolute().left(32).top(32).size(4).rounded_full().bg(person.skin));
      // Shovel D-grip
      fig.child(div().absolute().left(31).top(26).w(7).h(4).rounded(2).bg("#593a24").border_1().border_color("#3d2516"));
      // Wooden shaft
      fig.child(div().absolute().left(33).top(29).w(3).h(16).bg("#8a5a2e").border_1().border_color("#593a24"));
      // Steel shovel blade
      fig.child(div().absolute().left(32).top(44).w(9).h(8).rounded_b(4).bg("#8c9ba6").border_1().border_color("#475560"));
      fig.child(div().absolute().left(34).top(45).w(2).h(6).bg("#dce6ed"));
      // Small soil mound
      fig.child(div().absolute().left(30).top(50).w(12).h(3).rounded_t(2).bg("#472d16"));
      // Flying dirt particles
      fig.child(
        div().absolute().left(37).top(43).size(3).rounded_full().bg("#613b19")
          .loop("top", { from: 46, to: 38, period: 480 })
          .loop("left", { from: 35, to: 41, period: 480 })
          .loop("opacity", { from: 1, to: 0.1, period: 480 })
      );
      fig.child(
        div().absolute().left(34).top(44).size(2).rounded_full().bg("#40240d")
          .loop("top", { from: 48, to: 41, period: 520 })
          .loop("opacity", { from: 1, to: 0.2, period: 520 })
      );
    } else if (action === "hoe") {
      // AZADÓN / ARANDO: tilling furrows with dust puffs
      fig.child(div().absolute().left(8).top(33).w(5).h(9).rounded(3).bg(person.shirt).border_1().border_color("#3d2b22"));
      fig.child(div().absolute().left(28).top(31).w(7).h(7).rounded(2).bg(person.shirt).border_1().border_color("#3d2b22"));
      fig.child(div().absolute().left(32).top(33).size(4).rounded_full().bg(person.skin));
      // Ash wood shaft
      fig.child(div().absolute().left(32).top(29).w(4).h(15).bg("#9c7442").border_1().border_color("#5c4021"));
      // Forged iron joint & blade
      fig.child(div().absolute().left(34).top(43).w(4).h(3).bg("#363d42"));
      fig.child(div().absolute().left(36).top(44).w(7).h(7).rounded_b(2).bg("#47525a").border_1().border_color("#22282c"));
      // Tilled furrow groove
      fig.child(div().absolute().left(33).top(50).w(14).h(3).rounded(1).bg("#38210d"));
      // Dust puffs
      fig.child(
        div().absolute().left(40).top(44).size(3).rounded_full().bg("#c2a378")
          .loop("top", { from: 46, to: 39, period: 540 })
          .loop("opacity", { from: 0.8, to: 0.1, period: 540 })
      );
      fig.child(
        div().absolute().left(37).top(45).size(2).rounded_full().bg("#d6be9a")
          .loop("top", { from: 47, to: 41, period: 590 })
          .loop("opacity", { from: 0.7, to: 0.1, period: 590 })
      );
    } else {
      // REGADERA: watering crops with drops
      fig.child(div().absolute().left(8).top(33).w(5).h(9).rounded(3).bg(person.shirt).border_1().border_color("#3d2b22"));
      fig.child(div().absolute().left(30).top(32).w(6).h(8).rounded(2).bg(person.shirt).border_1().border_color("#3d2b22"));
      fig.child(div().absolute().left(33).top(34).size(4).rounded_full().bg(person.skin));
      const canX = facingLeft ? 1 : 34;
      fig.child(
        div().absolute().left(canX).top(35).w(10).h(8).rounded(2).bg(programColor).border_1().border_color("#2e2420")
          .child(div().absolute().left(facingLeft ? -4 : 9).top(2).w(5).h(2).bg(programColor))
      );
      // Can handle
      fig.child(div().absolute().left(canX - 1).top(32).w(6).h(4).rounded_t(2).border_1().border_color("#2e2420"));
      // Animated water droplets
      const dropX = facingLeft ? -2 : 44;
      fig.child(
        div().absolute().left(dropX).top(40).size(3).rounded_full().bg("#6ec6ff")
          .loop("top", { from: 40, to: 50, period: 550 })
          .loop("opacity", { from: 1, to: 0.1, period: 550 })
      );
      fig.child(
        div().absolute().left(dropX + 3).top(43).size(2).rounded_full().bg("#9fe0ff")
          .loop("top", { from: 42, to: 52, period: 620 })
          .loop("opacity", { from: 1, to: 0.1, period: 620 })
      );
    }
  }

  // Head
  const head = div().absolute().left(11).top(13).w(22).h(19).rounded(9).bg(person.skin).border_1().border_color("#4a3328");
  // Hair fringe
  head.child(div().absolute().left(2).top(0).w(18).h(5).rounded_t(6).bg(person.hair));
  // Rosy cheeks
  head.child(div().absolute().left(3).top(11).w(4).h(2).rounded_full().bg("#f28b9a").opacity(0.65));
  head.child(div().absolute().left(15).top(11).w(4).h(2).rounded_full().bg("#f28b9a").opacity(0.65));

  // Eyes
  if (napping) {
    head.child(div().absolute().left(5).top(9).w(4).h(1).bg("#3d2b22"));
    head.child(div().absolute().left(13).top(9).w(4).h(1).bg("#3d2b22"));
  } else if (done) {
    head.child(div().absolute().left(5).top(8).w(4).h(2).rounded_t(2).bg("#3d2b22"));
    head.child(div().absolute().left(13).top(8).w(4).h(2).rounded_t(2).bg("#3d2b22"));
  } else if (isBroken) {
    // Alarmed / stunned wide eyes
    head.child(div().absolute().left(5).top(7).size(4).rounded_full().bg("#2b1f1a"));
    head.child(div().absolute().left(13).top(7).size(4).rounded_full().bg("#2b1f1a"));
    head.child(div().absolute().left(6).top(8).size(1).bg("#ffffff"));
    head.child(div().absolute().left(14).top(8).size(1).bg("#ffffff"));
  } else {
    head.child(div().absolute().left(6).top(8).size(3).rounded_full().bg("#2b1f1a"));
    head.child(div().absolute().left(13).top(8).size(3).rounded_full().bg("#2b1f1a"));
  }

  // Mouth
  if (isBroken) {
    // Agonized / shocked "O" mouth
    head.child(div().absolute().left(9).top(12).w(4).h(4).rounded_full().bg("#a83232"));
  } else {
    head.child(div().absolute().left(9).top(13).w(4).h(2).rounded_b(2).bg("#8a4b3a"));
  }
  fig.child(head);

  // Animated sweat drop when broken or blocked
  if (isBroken) {
    fig.child(
      div().absolute().left(facingLeft ? 6 : 33).top(10).w(3).h(5).rounded_full().bg("#52b7ff")
        .loop("top", { from: 9, to: 15, period: 520 })
        .loop("opacity", { from: 1, to: 0.2, period: 520 })
    );
  }

  // Straw sun hat
  fig.child(div().absolute().left(5).top(11).w(34).h(5).rounded_full().bg("#f0cf7b").border_1().border_color("#a88339"));
  fig.child(div().absolute().left(12).top(4).w(20).h(9).rounded_t(6).bg("#f6dc92").border_1().border_color("#a88339"));
  fig.child(div().absolute().left(12).top(10).w(20).h(3).bg(person.ribbon));

  body.child(fig);
  return body;
}
// Draw a raised wooden crop bed (bancal, 108x54 px).
// stage: 0 = empty/soil, 1 = sprouts, 2 = half-grown, 3 = full/harvest
export function cropBed(type, status, stage = 3) {
  const working = status === "working";
  const done = status === "done";
  const blocked = status === "blocked";
  const box = div().relative().w(108).h(54);

  // Wooden frame + rich soil
  const soilColor = blocked ? "#9e7c58" : "#6b4423";
  const plankColor = blocked ? "#a8704c" : "#b87f4b";
  box.child(div().absolute().left(4).top(24).w(100).h(26).rounded(5).bg(plankColor).border_2().border_color("#6e4624"));
  box.child(div().absolute().left(8).top(27).w(92).h(17).rounded(3).bg(soilColor));
  // Soil furrows
  box.child(div().absolute().left(12).top(32).w(84).h(2).rounded(1).bg("#4f3016").opacity(0.6));
  box.child(div().absolute().left(12).top(38).w(84).h(2).rounded(1).bg("#4f3016").opacity(0.6));

  // Stage 0: empty soil, no plants
  if (stage === 0) {
    // Little seed mounds / moisture dots
    if (working) {
      box.child(div().absolute().left(20).top(33).size(3).rounded_full().bg("#38200e"));
      box.child(div().absolute().left(44).top(34).size(3).rounded_full().bg("#38200e"));
      box.child(div().absolute().left(68).top(33).size(3).rounded_full().bg("#38200e"));
      box.child(div().absolute().left(86).top(34).size(3).rounded_full().bg("#38200e"));
      box.child(
        div().absolute().left(48).top(0).text_size(9).text_color("#5ec4ff").child("💧")
          .loop("top", { from: 0, to: 10, period: 900 })
          .loop("opacity", { from: 1, to: 0.1, period: 900 })
      );
    }
    return box;
  }

  // Stage 1: tiny green sprouts popping up
  if (stage === 1) {
    const cols = [18, 38, 58, 78];
    for (let i = 0; i < cols.length; i++) {
      const cx = cols[i];
      const sprout = div().absolute().left(cx).top(22).w(14).h(12);
      if (working) sprout.loop("top", { from: 22, to: 20, period: 900 + i * 150 });
      // Little twin green leaves
      sprout.child(div().absolute().left(5).top(4).w(2).h(6).bg("#4ca64c"));
      sprout.child(div().absolute().left(2).top(2).w(4).h(3).rounded_full().bg("#5ec45e"));
      sprout.child(div().absolute().left(6).top(1).w(5).h(4).rounded_full().bg("#5ec45e"));
      box.child(sprout);
    }
    if (working) {
      box.child(
        div().absolute().left(48).top(0).text_size(9).text_color("#5ec4ff").child("💧")
          .loop("top", { from: 0, to: 10, period: 900 })
          .loop("opacity", { from: 1, to: 0.1, period: 900 })
      );
    }
    return box;
  }

  // Stage 2 (half-grown) & Stage 3 (full harvest)
  const cols = [16, 36, 56, 76];
  for (let i = 0; i < cols.length; i++) {
    const cx = cols[i];
    const topOffset = stage === 2 ? 14 : 8;
    const plant = div().absolute().left(cx).top(topOffset).w(18).h(26);
    if (working || done) {
      plant.loop("top", { from: topOffset, to: done ? topOffset - 4 : topOffset - 2, period: 900 + i * 140 });
    }
    if (type === "tomates") {
      const leafy = stage === 2 ? 10 : 14;
      plant.child(div().absolute().left(2).top(stage === 2 ? 12 : 8).w(leafy).h(leafy).rounded_full().bg(blocked ? "#9ea65b" : "#3f8f47").border_1().border_color("#285e2e"));
      if (stage === 2) {
        // Small green/yellow unripened cherry tomatoes
        plant.child(div().absolute().left(4).top(15).size(4).rounded_full().bg("#9ec45e"));
      } else {
        // Full ripe red tomatoes
        plant.child(div().absolute().left(4).top(12).size(5).rounded_full().bg("#e63e3e"));
        plant.child(div().absolute().left(10).top(15).size(4).rounded_full().bg("#f25546"));
        if (done) plant.child(div().absolute().left(7).top(7).size(4).rounded_full().bg("#ff5252"));
      }
    } else if (type === "girasoles") {
      if (stage === 2) {
        plant.child(div().absolute().left(8).top(15).w(2).h(10).bg("#3f8f47"));
        plant.child(div().absolute().left(5).top(9).size(8).rounded_full().bg("#e8be38").border_1().border_color("#c9971c"));
        plant.child(div().absolute().left(7).top(11).size(4).rounded_full().bg("#5e3c1f"));
      } else {
        plant.child(div().absolute().left(8).top(11).w(2).h(14).bg("#3f8f47"));
        plant.child(div().absolute().left(3).top(3).size(12).rounded_full().bg("#f7c948").border_1().border_color("#c9971c"));
        plant.child(div().absolute().left(6).top(6).size(6).rounded_full().bg("#5e3c1f"));
      }
    } else if (type === "zanahorias") {
      if (stage === 2) {
        plant.child(div().absolute().left(5).top(14).w(7).h(7).rounded_t(4).bg(blocked ? "#a6ad5a" : "#4ca64c"));
        plant.child(div().absolute().left(7).top(20).w(4).h(4).rounded_b(2).bg("#f07c29"));
      } else {
        plant.child(div().absolute().left(4).top(10).w(10).h(10).rounded_t(5).bg(blocked ? "#a6ad5a" : "#4ca64c"));
        plant.child(div().absolute().left(6).top(18).w(6).h(6).rounded_b(3).bg("#f07c29").border_1().border_color("#b85514"));
      }
    } else if (type === "calabazas") {
      if (stage === 2) {
        plant.child(div().absolute().left(3).top(18).w(10).h(4).rounded_full().bg("#3e8744"));
        plant.child(div().absolute().left(5).top(15).w(8).h(6).rounded_full().bg("#c9a232"));
      } else {
        plant.child(div().absolute().left(2).top(16).w(14).h(4).rounded_full().bg("#3e8744"));
        plant.child(div().absolute().left(3).top(12).w(12).h(10).rounded_full().bg("#eb7724").border_1().border_color("#a84d10"));
        plant.child(div().absolute().left(8).top(9).w(2).h(4).bg("#3e6e2e"));
      }
    } else if (type === "fresas") {
      if (stage === 2) {
        plant.child(div().absolute().left(3).top(16).w(10).h(8).rounded_full().bg("#3d9448"));
        plant.child(div().absolute().left(5).top(18).size(3).rounded_full().bg("#ffffff"));
      } else {
        plant.child(div().absolute().left(2).top(12).w(14).h(11).rounded_full().bg("#3d9448"));
        plant.child(div().absolute().left(4).top(16).size(4).rounded_full().bg("#e63956"));
        plant.child(div().absolute().left(10).top(14).size(4).rounded_full().bg("#e63956"));
        plant.child(div().absolute().left(7).top(11).size(3).rounded_full().bg("#ffffff"));
      }
    } else if (type === "lechugas") {
      if (stage === 2) {
        plant.child(div().absolute().left(4).top(16).size(8).rounded_full().bg("#64c464").border_1().border_color("#398a39"));
      } else {
        plant.child(div().absolute().left(2).top(11).size(13).rounded_full().bg("#52b852").border_1().border_color("#2e752e"));
        plant.child(div().absolute().left(5).top(13).size(7).rounded_full().bg("#72d672"));
      }
    } else if (type === "berenjenas") {
      if (stage === 2) {
        plant.child(div().absolute().left(4).top(14).w(8).h(8).rounded(3).bg("#529949"));
        plant.child(div().absolute().left(6).top(18).w(5).h(6).rounded(2).bg("#5c386e"));
      } else {
        plant.child(div().absolute().left(3).top(10).w(10).h(6).rounded_t(3).bg("#478c3f"));
        plant.child(div().absolute().left(4).top(14).w(9).h(13).rounded_b(5).bg("#632a7a").border_1().border_color("#3d144d"));
        plant.child(div().absolute().left(6).top(16).size(3).rounded_full().bg("#8c47a8"));
      }
    } else if (type === "pimientos") {
      if (stage === 2) {
        plant.child(div().absolute().left(4).top(14).w(8).h(7).rounded(3).bg("#4ea844"));
        plant.child(div().absolute().left(5).top(18).w(6).h(6).rounded(2).bg("#a3b83b"));
      } else {
        plant.child(div().absolute().left(3).top(10).w(10).h(6).rounded_t(3).bg("#428f38"));
        plant.child(div().absolute().left(4).top(14).w(8).h(11).rounded(3).bg("#d93838").border_1().border_color("#8a1e1e"));
      }
    } else if (type === "remolachas") {
      if (stage === 2) {
        plant.child(div().absolute().left(5).top(14).w(7).h(7).rounded_t(3).bg("#78a847"));
        plant.child(div().absolute().left(6).top(19).w(5).h(5).rounded_full().bg("#7a2241"));
      } else {
        plant.child(div().absolute().left(3).top(9).w(11).h(9).rounded_t(4).bg("#6e9e38"));
        plant.child(div().absolute().left(5).top(17).w(8).h(9).rounded_full().bg("#96264e").border_1().border_color("#57122a"));
      }
    } else if (type === "sandias") {
      if (stage === 2) {
        plant.child(div().absolute().left(3).top(17).w(10).h(5).rounded_full().bg("#3d9448"));
        plant.child(div().absolute().left(4).top(15).w(8).h(7).rounded_full().bg("#5aa867"));
      } else {
        plant.child(div().absolute().left(2).top(16).w(14).h(5).rounded_full().bg("#388541"));
        plant.child(div().absolute().left(2).top(11).w(14).h(12).rounded_full().bg("#2d8a4e").border_1().border_color("#1b5931"));
        plant.child(div().absolute().left(5).top(12).w(2).h(10).bg("#1b5931"));
        plant.child(div().absolute().left(10).top(12).w(2).h(10).bg("#1b5931"));
      }
    } else if (type === "lavanda") {
      if (stage === 2) {
        plant.child(div().absolute().left(6).top(14).w(4).h(10).rounded(2).bg("#73a85b"));
        plant.child(div().absolute().left(5).top(10).w(6).h(7).rounded(2).bg("#9c88c7"));
      } else {
        plant.child(div().absolute().left(7).top(12).w(3).h(13).rounded(2).bg("#62944d"));
        plant.child(div().absolute().left(4).top(4).w(9).h(12).rounded(4).bg("#856bb8").border_1().border_color("#574182"));
        plant.child(div().absolute().left(6).top(3).size(5).rounded_full().bg("#b099db"));
      }
    } else {
      // Maiz
      if (stage === 2) {
        plant.child(div().absolute().left(8).top(11).w(3).h(14).rounded(2).bg("#4ca64c"));
        plant.child(div().absolute().left(5).top(15).w(4).h(5).rounded(2).bg("#d4bd3b"));
      } else {
        plant.child(div().absolute().left(7).top(4).w(4).h(21).rounded(2).bg("#4ca64c"));
        plant.child(div().absolute().left(3).top(11).w(5).h(8).rounded(2).bg("#f7cf46").border_1().border_color("#b8931a"));
        plant.child(div().absolute().left(10).top(9).w(5).h(8).rounded(2).bg("#f7cf46").border_1().border_color("#b8931a"));
      }
    }
    box.child(plant);
  }

  // Sparkle / watering drop when working
  if (working) {
    box.child(
      div().absolute().left(48).top(0).text_size(9).text_color("#5ec4ff").child("💧")
        .loop("top", { from: 0, to: 10, period: 900 })
        .loop("opacity", { from: 1, to: 0.1, period: 900 })
    );
  }
  return box;
}

// Draw a wooden livestock corral with cute animals (108x54 px).
// stage: 0 = empty pasture, 1 = 1 baby animal, 2 = 1 growing animal, 3 = full animals + rich pasture
export function livestockPen(type, status, stage = 3) {
  const working = status === "working";
  const done = status === "done";
  const box = div().relative().w(108).h(54);

  // Pasture ground inside corral
  box.child(div().absolute().left(6).top(20).w(96).h(28).rounded(5).bg("#a8cf74").border_1().border_color("#7ea64e"));
  // Hay pile in corner
  box.child(div().absolute().left(78).top(24).w(18).h(10).rounded(4).bg("#f0cb65").border_1().border_color("#b89335"));

  // Back fence rail
  box.child(div().absolute().left(4).top(18).w(100).h(3).rounded(1).bg("#b57d4a").border_1().border_color("#734926"));

  // Stage 0: empty corral, only fresh green grass & hay
  if (stage === 0) {
    for (const px of [4, 36, 68, 99]) {
      box.child(div().absolute().left(px).top(36).w(5).h(14).rounded(1).bg("#9c6838").border_1().border_color("#5e3c1e"));
    }
    box.child(div().absolute().left(4).top(40).w(100).h(3).rounded(1).bg("#bd8551").border_1().border_color("#734926"));
    box.child(div().absolute().left(4).top(46).w(100).h(3).rounded(1).bg("#bd8551").border_1().border_color("#734926"));
    return box;
  }

  // Animals: stage 1 = 1 animal, stage >= 2 = 2 animals
  const positions = stage === 1 ? [36] : [18, 52];
  for (let i = 0; i < positions.length; i++) {
    const ax = positions[i];
    const anim = div().absolute().left(ax).top(20).w(28).h(22);
    if (working || done) {
      anim.loop("top", { from: 20, to: done ? 14 : 18, period: 750 + i * 220 });
    }
    if (type === "vacas") {
      anim.child(div().absolute().left(4).top(6).w(18).h(12).rounded(5).bg("#ffffff").border_1().border_color("#3d3532"));
      anim.child(div().absolute().left(9).top(8).w(6).h(5).rounded(2).bg("#36312f"));
      anim.child(div().absolute().left(18).top(4).w(9).h(9).rounded(4).bg("#ffffff").border_1().border_color("#3d3532"));
      anim.child(div().absolute().left(22).top(9).w(6).h(4).rounded(2).bg("#f5b8c6"));
      anim.child(div().absolute().left(21).top(6).size(2).rounded_full().bg("#1f1b1a"));
      anim.child(div().absolute().left(6).top(17).w(3).h(4).bg("#3d3532"));
      anim.child(div().absolute().left(16).top(17).w(3).h(4).bg("#3d3532"));
    } else if (type === "ovejas") {
      anim.child(div().absolute().left(4).top(6).w(18).h(12).rounded_full().bg("#fffaf2").border_1().border_color("#c4b7a6"));
      anim.child(div().absolute().left(18).top(6).w(8).h(8).rounded_full().bg("#4a403a"));
      anim.child(div().absolute().left(22).top(8).size(2).rounded_full().bg("#ffffff"));
      anim.child(div().absolute().left(7).top(17).w(3).h(4).bg("#4a403a"));
      anim.child(div().absolute().left(15).top(17).w(3).h(4).bg("#4a403a"));
    } else if (type === "gallinas") {
      const feather = i === 0 ? "#ffffff" : "#e39652";
      anim.child(div().absolute().left(7).top(9).w(13).h(10).rounded_full().bg(feather).border_1().border_color("#6e4c34"));
      anim.child(div().absolute().left(15).top(5).size(7).rounded_full().bg(feather).border_1().border_color("#6e4c34"));
      anim.child(div().absolute().left(17).top(3).w(4).h(3).rounded_full().bg("#e04545"));
      anim.child(div().absolute().left(21).top(8).w(4).h(2).bg("#f2a93b"));
    } else if (type === "cerdos") {
      anim.child(div().absolute().left(4).top(7).w(18).h(12).rounded(6).bg("#f7b2c4").border_1().border_color("#b8697d"));
      anim.child(div().absolute().left(19).top(9).w(7).h(6).rounded(3).bg("#f294ad").border_1().border_color("#b8697d"));
      anim.child(div().absolute().left(18).top(8).size(2).rounded_full().bg("#2b1f1a"));
      anim.child(div().absolute().left(6).top(18).w(3).h(3).bg("#b8697d"));
      anim.child(div().absolute().left(16).top(18).w(3).h(3).bg("#b8697d"));
    } else if (type === "cabras") {
      anim.child(div().absolute().left(5).top(7).w(17).h(11).rounded(4).bg("#ede0cf").border_1().border_color("#856d57"));
      anim.child(div().absolute().left(19).top(4).w(8).h(8).rounded(3).bg("#ede0cf").border_1().border_color("#856d57"));
      anim.child(div().absolute().left(20).top(1).w(2).h(4).bg("#6b5340"));
      anim.child(div().absolute().left(24).top(1).w(2).h(4).bg("#6b5340"));
      anim.child(div().absolute().left(23).top(6).size(2).rounded_full().bg("#2b1f1a"));
      anim.child(div().absolute().left(7).top(17).w(2).h(4).bg("#6b5340"));
      anim.child(div().absolute().left(17).top(17).w(2).h(4).bg("#6b5340"));
    } else {
      // Patos
      anim.child(div().absolute().left(3).top(14).w(22).h(7).rounded_full().bg("#7cc4f5").opacity(0.75));
      anim.child(div().absolute().left(7).top(8).w(13).h(9).rounded_full().bg("#ffe066").border_1().border_color("#b8931a"));
      anim.child(div().absolute().left(16).top(4).size(7).rounded_full().bg("#ffe066").border_1().border_color("#b8931a"));
      anim.child(div().absolute().left(22).top(7).w(4).h(2).bg("#eb832a"));
    }
    box.child(anim);
  }

  // Front fence posts + rails
  for (const px of [4, 36, 68, 99]) {
    box.child(div().absolute().left(px).top(36).w(5).h(14).rounded(1).bg("#9c6838").border_1().border_color("#5e3c1e"));
  }
  box.child(div().absolute().left(4).top(40).w(100).h(3).rounded(1).bg("#bd8551").border_1().border_color("#734926"));
  box.child(div().absolute().left(4).top(46).w(100).h(3).rounded(1).bg("#bd8551").border_1().border_color("#734926"));

  if (working) {
    box.child(
      div().absolute().left(48).top(2).text_size(9).text_color("#e85d75").child("♥")
        .loop("top", { from: 10, to: 0, period: 1100 })
        .loop("opacity", { from: 1, to: 0.1, period: 1100 })
    );
  }
  return box;
}

// Tiny helper animal for sub-agents (24x24 px).
export function helperAnimal(helper, working) {
  const el = div().relative().w(24).h(24);
  const body = div().absolute().left(4).top(6).w(16).h(14).rounded_full().bg(helper.body).border_1().border_color("#4a3a2e");
  body.child(div().absolute().left(3).top(4).size(2).rounded_full().bg("#241d1c"));
  body.child(div().absolute().left(10).top(4).size(2).rounded_full().bg("#241d1c"));
  body.child(div().absolute().left(6).top(7).w(4).h(2).rounded(1).bg(helper.accent));
  // Tiny straw bandana
  body.child(div().absolute().left(4).top(10).w(8).h(3).rounded(1).bg("#e05252"));
  if (working) body.loop("top", { from: 6, to: 3, period: 500 });
  el.child(body);
  return el;
}

// Cozy red barn on the left with rustic wood siding planks, clock & lantern.
export function barn(x, bottom, clockText, night, compact = false) {
  if (compact) {
    const el = div().absolute().left(x).top(bottom - 78).w(80).h(78);
    // Roof eaves & gambrel shingles
    el.child(div().absolute().left(2).top(11).w(76).h(16).rounded_t(9).bg("#852020").border_2().border_color("#541313"));
    el.child(div().absolute().left(11).top(4).w(58).h(13).rounded_t(8).bg("#9c2b2b").border_2().border_color("#541313"));
    // Main red wooden wall with vertical wood planks
    const barnWall = div().absolute().left(8).top(24).w(64).h(54).rounded_b(4).bg("#b83737").border_2().border_color("#6b1e1e");
    // Vertical wood plank grooves
    for (let px = 8; px < 64; px += 8) {
      barnWall.child(div().absolute().left(px).top(0).w(1).h(54).bg("#8a2323").opacity(0.45));
    }
    el.child(barnWall);

    // Rustic wooden clock loft frame
    el.child(
      div().absolute().left(10).top(24).w(60).h(20).rounded(4).bg("#fff8ea").border_2().border_color("#6b1e1e")
        .flex().items_center().justify_center().text_size(13).font_bold().text_color("#2d180c").child(clockText)
    );
    // Double barn doors with wood cross bracing (X)
    const door = div().absolute().left(22).top(46).w(36).h(32).rounded_t(3).bg("#592a19").border_1().border_color("#ecd5b0");
    door.child(div().absolute().left(17).top(0).w(1).h(32).bg("#ecd5b0"));
    door.child(div().absolute().left(2).top(2).w(15).h(28).border_1().border_color("#3d1c10").opacity(0.7));
    door.child(div().absolute().left(19).top(2).w(15).h(28).border_1().border_color("#3d1c10").opacity(0.7));
    el.child(door);

    // Warm lantern glow
    el.child(
      div().absolute().left(37).top(41).size(6).rounded_full()
        .bg(night ? "#ffe066" : "#d9b45a").border_1().border_color("#4a2e12")
    );
    if (night) {
      el.child(div().absolute().left(27).top(33).size(26).rounded_full().bg("#ffe066").opacity(0.22));
    }
    return el;
  }

  const el = div().absolute().left(x).top(bottom - 110).w(106).h(110);
  // Roof eaves & gambrel shingles
  el.child(div().absolute().left(3).top(16).w(100).h(22).rounded_t(12).bg("#852020").border_2().border_color("#541313"));
  el.child(div().absolute().left(15).top(6).w(76).h(18).rounded_t(10).bg("#9c2b2b").border_2().border_color("#541313"));

  // Main red wooden wall with vertical wood planks
  const barnWall = div().absolute().left(10).top(34).w(86).h(76).rounded_b(4).bg("#b83737").border_2().border_color("#6b1e1e");
  // Vertical wood plank grooves
  for (let px = 10; px < 86; px += 10) {
    barnWall.child(div().absolute().left(px).top(0).w(1).h(76).bg("#8a2323").opacity(0.45));
  }
  el.child(barnWall);

  // Rustic wooden clock loft frame
  el.child(
    div().absolute().left(18).top(35).w(70).h(24).rounded(4).bg("#fff8ea").border_2().border_color("#6b1e1e")
      .flex().items_center().justify_center().text_size(14).font_bold().text_color("#2d180c").child(clockText)
  );

  // Double barn doors with wood cross bracing (X)
  const door = div().absolute().left(28).top(66).w(50).h(44).rounded_t(4).bg("#592a19").border_2().border_color("#ecd5b0");
  door.child(div().absolute().left(24).top(0).w(2).h(44).bg("#ecd5b0"));
  door.child(div().absolute().left(3).top(3).w(20).h(38).border_1().border_color("#3d1c10").opacity(0.7));
  door.child(div().absolute().left(27).top(3).w(20).h(38).border_1().border_color("#3d1c10").opacity(0.7));
  el.child(door);

  // Warm lantern glow
  el.child(
    div().absolute().left(49).top(59).size(8).rounded_full()
      .bg(night ? "#ffe066" : "#d9b45a").border_1().border_color("#4a2e12")
  );
  if (night) {
    el.child(div().absolute().left(36).top(48).size(34).rounded_full().bg("#ffe066").opacity(0.22));
  }
  return el;
}

// Cozy hay-bale break lounge on the right (110x70 px, or 92x58 px in compact mode).
export function hayLounge(x, bottom, compact = false) {
  if (compact) {
    const el = div().absolute().left(x).top(bottom - 58).w(92).h(58);
    // Wooden sign "DESCANSO"
    el.child(div().absolute().left(38).top(6).w(3).h(28).bg("#7d512d"));
    el.child(
      div().absolute().left(8).top(2).w(64).h(17).rounded(3).bg("#f6d98a").border_1().border_color("#9e722e")
        .flex().items_center().justify_center().text_size(10).font_bold().text_color("#4a2e12").child("DESCANSO")
    );
    // Stacked golden hay bales
    el.child(div().absolute().left(6).top(32).w(36).h(22).rounded(4).bg("#f0c859").border_2().border_color("#b38a29"));
    el.child(div().absolute().left(6).top(38).w(36).h(2).bg("#b38a29").opacity(0.6));
    el.child(div().absolute().left(6).top(45).w(36).h(2).bg("#b38a29").opacity(0.6));
    el.child(div().absolute().left(44).top(35).w(34).h(19).rounded(4).bg("#e6bc4e").border_2().border_color("#b38a29"));
    el.child(div().absolute().left(44).top(42).w(34).h(2).bg("#b38a29").opacity(0.6));
    // Cider barrel
    el.child(div().absolute().left(76).top(28).w(14).h(18).rounded(3).bg("#8c5630").border_1().border_color("#4f2d16"));
    el.child(div().absolute().left(76).top(33).w(14).h(2).bg("#4a4a55"));
    el.child(div().absolute().left(76).top(40).w(14).h(2).bg("#4a4a55"));
    return el;
  }

  const el = div().absolute().left(x).top(bottom - 70).w(110).h(70);
  // Wooden sign "DESCANSO"
  el.child(div().absolute().left(46).top(8).w(4).h(34).bg("#7d512d"));
  el.child(
    div().absolute().left(12).top(3).w(74).h(20).rounded(3).bg("#f6d98a").border_1().border_color("#9e722e")
      .flex().items_center().justify_center().text_size(11).font_bold().text_color("#4a2e12").child("DESCANSO")
  );
  // Stacked golden hay bales
  el.child(div().absolute().left(8).top(40).w(44).h(26).rounded(4).bg("#f0c859").border_2().border_color("#b38a29"));
  el.child(div().absolute().left(8).top(48).w(44).h(2).bg("#b38a29").opacity(0.6));
  el.child(div().absolute().left(8).top(56).w(44).h(2).bg("#b38a29").opacity(0.6));
  el.child(div().absolute().left(56).top(44).w(42).h(22).rounded(4).bg("#e6bc4e").border_2().border_color("#b38a29"));
  el.child(div().absolute().left(56).top(52).w(42).h(2).bg("#b38a29").opacity(0.6));
  // Cider barrel
  el.child(div().absolute().left(92).top(34).w(16).h(22).rounded(4).bg("#8c5630").border_1().border_color("#4f2d16"));
  el.child(div().absolute().left(92).top(40).w(16).h(2).bg("#4a4a55"));
  el.child(div().absolute().left(92).top(49).w(16).h(2).bg("#4a4a55"));
  return el;
}

// Orchard apple tree (56x82 px, or 38x54 px in compact mode).
export function appleTree(x, bottom, compact = false) {
  if (compact) {
    const el = div().absolute().left(x).top(bottom - 54).w(38).h(54);
    el.child(div().absolute().left(15).top(30).w(8).h(24).rounded(2).bg("#7d4f2a").border_1().border_color("#4f3016"));
    el.child(div().absolute().left(4).top(6).w(30).h(28).rounded_full().bg("#4da34d").border_2().border_color("#2e6b32"));
    el.child(div().absolute().left(9).top(2).w(20).h(16).rounded_full().bg("#62b85c"));
    el.child(div().absolute().left(10).top(15).size(4).rounded_full().bg("#e04545"));
    el.child(div().absolute().left(21).top(11).size(4).rounded_full().bg("#e04545"));
    el.child(div().absolute().left(17).top(22).size(4).rounded_full().bg("#e04545"));
    return el;
  }

  const el = div().absolute().left(x).top(bottom - 82).w(56).h(82);
  el.child(div().absolute().left(23).top(46).w(10).h(36).rounded(2).bg("#7d4f2a").border_1().border_color("#4f3016"));
  el.child(div().absolute().left(6).top(10).w(44).h(42).rounded_full().bg("#4da34d").border_2().border_color("#2e6b32"));
  el.child(div().absolute().left(14).top(4).w(28).h(24).rounded_full().bg("#62b85c"));
  el.child(div().absolute().left(16).top(24).size(5).rounded_full().bg("#e04545"));
  el.child(div().absolute().left(32).top(18).size(5).rounded_full().bg("#e04545"));
  el.child(div().absolute().left(26).top(34).size(5).rounded_full().bg("#e04545"));
  return el;
}

// Wandering farm dog (26x20 px).
export function farmDog(x, bottom, sleeping) {
  const el = div().id("farm-dog").absolute().left(x).top(bottom - 20).w(26).h(20)
    .transition("left", { duration: 1600, easing: "ease-in-out" });
  el.child(div().absolute().left(3).top(8).w(16).h(9).rounded(4).bg("#c98a4b").border_1().border_color("#6e4620"));
  el.child(div().absolute().left(16).top(4).w(9).h(8).rounded(4).bg("#c98a4b").border_1().border_color("#6e4620"));
  el.child(div().absolute().left(16).top(5).w(3).h(5).rounded(1).bg("#6e4620"));
  el.child(div().absolute().left(22).top(7).size(2).rounded_full().bg("#1f1b1a"));
  if (sleeping) {
    el.child(div().absolute().left(18).top(-6).text_size(7).font_bold().text_color("#ffffff").child("zzz"));
  } else {
    el.child(div().absolute().left(1).top(6).w(4).h(3).rounded(1).bg("#c98a4b").loop("top", { from: 5, to: 8, period: 350 }));
  }
  return el;
}
