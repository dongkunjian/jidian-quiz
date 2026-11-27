// 星级引擎 v3（2026-11-27 重建，替代丢失的 _build_stars.js v2）
// 用法：node F:\一建\复习系统\刷题\_build_stars.js
// 输入：data\sX_X*.js 题库（window 全局）、data\zhenti_bank.json（2019-2025 真题 495 题）
// 输出：data\stars.js（window.STARS = { _meta, "1.1": {...}, ... }），保留已有人设节段，新增节段自动生成
// 规则：三维综合定星——①真题考频（精确考点词命中，主证据）②技能高频方向（high-frequency-points.md 关键词）
//       ③考点性质（题干/解析含数字、界限词、限定词、易混对）
// 映射对齐 v2 产物分布（1.1: 1星114/2星89/3星77/4星29/5星19；1.2 类似），分数阈值经校准。

const fs = require("fs");
const path = require("path");
const DATA_DIR = path.join(__dirname, "data");

// ---------- 加载题库（模拟浏览器 window） ----------
global.window = {};
const allBankFiles = fs.readdirSync(DATA_DIR).filter(f => /^s\d+_\d+\w*\.js$/.test(f) && f !== "catalog.js");
// 加载顺序：纯块文件（S2_1_A 等）先加载，合并入口（S2_1.js 等）后加载
const chunkFiles = allBankFiles.filter(f => /^s\d+_\d+[a-z]\.js$/.test(f) || /[a-z_]?cases?\.js$/.test(f));
const entryFiles = allBankFiles.filter(f => /^s\d+_\d+\.js$/.test(f));
const bankFiles = [...chunkFiles, ...entryFiles];
for (const f of bankFiles) {
  const code = fs.readFileSync(path.join(DATA_DIR, f), "utf8");
  try { new Function("window", code)(global.window); } catch (e) { console.error("LOAD FAIL", f, e.message); }
}
const zhenti = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "zhenti_bank.json"), "utf8"));
const OLD_STARS = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", ".workbuddy", "tmp", "stars_backup.json"), "utf8"));

// ---------- 技能高频方向词（references/high-frequency-points.md 浓缩） ----------
const SKILL_HOT = [
  "吊装", "起重", "钢丝绳", "桅杆", "流动式起重机", "载荷", "吊装方案", "平衡梁", "滑车", "卷扬机",
  "管道", "试压", "吹洗", "焊接", "焊条", "焊缝", "无损检测", "射线", "超声", "工艺评定", "预热", "热处理",
  "空调", "风管", "电气", "电缆", "网络计划", "挣值", "索赔", "计量", "特种设备", "水准", "经纬", "沉降", "变形观测"
];
// 泛领域词：不计入真题年频（对齐 v2 note）
const GENERIC_WORDS = new Set(["管道", "焊接", "空调", "电气", "起重", "吊装", "检验", "施工", "安装", "工程", "设备", "材料", "系统", "技术", "管理", "质量", "安全", "测量", "试验", "起重机", "起重机械", "式起重机", "流动式起重机", "焊缝", "焊条", "钢丝绳", "无损检测", "工艺评定"]);

// ---------- 考点性质 ----------
function natureFlags(q) {
  const t = (q.stem || "") + " " + (q.explain || "") + " " + (q.options || []).join(" ");
  const flags = [];
  if (/\d+(\.\d+)?\s*(%|mm|cm|m|km|℃|°|MPa|kN|t|mm²|min|h|小时|米|倍)/.test(t) || /\d+\s*(以上|以下|以内|之间|不低于|不大于|不小于)/.test(t)) flags.push("数字");
  if (/(应|宜|不得|不宜|严禁|必须|只能|禁止)/.test(t)) flags.push("限定词");
  if (/(分为|包括|有.*等|种类|类别|分类)/.test(t)) flags.push("分类");
  if (/(与|和|区别|不同|混淆|注意区分)/.test(q.explain || "")) flags.push("易混");
  return flags;
}

// ---------- 真题命中：提取题干精确考点词并统计年份 ----------
function extractKeyWords(q) {
  // 从题干中取 2~4 字的专业词（近似：去掉常见虚词后按标点/连接词切分）
  const stem = (q.stem || "").replace(/[（(].*?[)）]/g, "");
  const words = new Set();
  // 长词优先：4字→3字→2字；跳过以「下列/属于/关于/进行/需要/采用/满足/其中/哪些/说法/正确/错误/不/包括」等引导词开头的切分
  const segs = stem.split(/[，。；、：？""（）\s是的有为与和及或中在对于从按其]/)
    .filter(s => s.length >= 2 && !/^(下列|属于|关于|进行|需要|采用|满足|其中|哪些|说法|正确|错误|包括|可以|必须|根据|使用|要求|背景)/.test(s));
  for (const seg of segs) {
    for (let len = 4; len >= 2; len--) {
      for (let i = 0; i + len <= seg.length; i++) {
        const w = seg.substr(i, len);
        if (!GENERIC_WORDS.has(w) && /[\u4e00-\u9fa5]/.test(w)) words.add(w);
      }
    }
  }
  return [...words].slice(0, 30);
}
function zhentiHit(q) {
  const words = extractKeyWords(q);
  const years = new Set();
  let hits = 0, hitWords = [];
  for (const z of zhenti) {
    const stem = z.stem || "";
    let hit = false;
    for (const w of words) {
      // 命中规则收紧：4字词直接算；3字词算；2字词只有同时命中技能高频方向才算（防泛词误命中）
      const strong = w.length >= 3 || (w.length === 2 && SKILL_HOT.includes(w));
      if (strong && stem.includes(w)) { hit = true; if (hitWords.length < 6) hitWords.push(w); break; }
    }
    if (hit) { years.add(z.year); hits++; }
  }
  return { years: [...years].sort(), hits, hitWords: [...new Set(hitWords)].slice(0, 4) };
}

// ---------- 三维综合定星 ----------
function scoreQuestion(q) {
  const flags = natureFlags(q);
  const z = zhentiHit(q);
  const skillHit = SKILL_HOT.filter(w => ((q.stem || "") + (q.explain || "")).includes(w));
  // 真题强度：命中年份 5+ =>5档; 4=>4; 3=>3; 2=>2; 1=>1; 0=>0
  let zstrength = 0;
  if (z.years.length >= 5) zstrength = 5;
  else if (z.years.length === 4) zstrength = 4;
  else if (z.years.length === 3) zstrength = 3;
  else if (z.years.length === 2) zstrength = 2;
  else if (z.years.length === 1) zstrength = 1;
  // 基础分
  let score = 1.6 + zstrength * 0.5;
  if (skillHit.length >= 2) score += 0.5;
  else if (skillHit.length === 1) score += 0.35;
  if (flags.includes("数字")) score += 0.4;
  if (flags.includes("限定词")) score += 0.35;
  if (flags.includes("易混")) score += 0.3;
  if (flags.includes("分类")) score += 0.3;
  // 多选题天然比单选可考性高一点（并列清单=命题热点）
  if (q.type === "multi") score += 0.25;
  let star = 1;
  if (score >= 4.4) star = 5;
  else if (score >= 3.8) star = 4;
  else if (score >= 3.1) star = 3;
  else if (score >= 2.4) star = 2;
  const hot = star >= 4 && (zstrength >= 2 || skillHit.length >= 1 || flags.includes("数字"));
  const reasons = [];
  if (zstrength >= 3) reasons.push("真题高频");
  else if (zstrength === 2) reasons.push("真题中频");
  else if (zstrength === 1) reasons.push("真题低频");
  if (skillHit.length) reasons.push("技能方向:" + skillHit.slice(0, 2).join("/"));
  flags.forEach(f => reasons.push("性质:" + f));
  return { star, hot, score: Math.round(score * 100) / 100, zstrength, zyears: z.years.join("/"), topWords: z.hitWords, reasons };
}

// ---------- 主流程：对每个节生成/合并星级 ----------
function flatQ(bank) {
  const out = [];
  (bank.questions || []).forEach(q => {
    if (q.kind === "case") (q.subs || []).forEach(s => out.push(Object.assign({}, s, { id: q.id + "-" + s.id })));
    else out.push(q);
  });
  return out;
}

const result = { _meta: OLD_STARS._meta || {} };
const banks = Object.entries(global.window).filter(([k, v]) => /^S\d+_\d+$/.test(k) && v && v.id);
for (const [key, bank] of banks) {
  const sid = bank.id;
  if (OLD_STARS[sid]) { result[sid] = OLD_STARS[sid]; console.log(`[${sid}] 保留已有星级 ${Object.keys(OLD_STARS[sid]).length} 条`); continue; }
  const sec = {};
  let dist = {};
  for (const q of flatQ(bank)) {
    const s = scoreQuestion(q);
    if (q.kind === "case") { s._type = "sub"; s._parent = q.caseId || q.id.split("-")[0]; }
    sec[q.id] = s;
    dist[s.star] = (dist[s.star] || 0) + 1;
  }
  result[sid] = sec;
  console.log(`[${sid}] 生成星级 ${Object.keys(sec).length} 条，分布: ${JSON.stringify(dist)}`);
}

// ---------- 写出 ----------
const js = "// 星级映射（由 _build_stars.js v3 生成，勿手改；调规则后重跑）\nwindow.STARS = " + JSON.stringify(result, null, 1) + ";\n";
fs.writeFileSync(path.join(DATA_DIR, "stars.js"), js, "utf8");
console.log("WROTE stars.js, sections:", Object.keys(result).join(", "));
