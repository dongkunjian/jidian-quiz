// 2.1 工程测量技术 —— 合并入口（A/B/C/D 客观题块 + 案例块）
window.S2_1 = {
  id: "2.1",
  name: "工程测量技术",
  source: "2026官方教材 印刷 p23-29 / PDF p31-37",
  points: [].concat(
    window.S2_1_A.points,
    window.S2_1_B.points,
    window.S2_1_C.points,
    window.S2_1_D.points
  ),
  questions: [].concat(
    window.S2_1_A.questions,
    window.S2_1_B.questions,
    window.S2_1_C.questions,
    window.S2_1_D.questions,
    window.S2_1_CASES
  )
};
