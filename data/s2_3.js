// 2.3 焊接技术 —— 合并入口（块 A~E + 案例自动拼接）
window.S2_3 = {
  id: "2.3",
  name: "焊接技术",
  source: "2026官方教材 印刷 p44-56 / PDF p52-64",
  points: [].concat(
    window.S2_3_A.points,
    window.S2_3_B.points,
    window.S2_3_C.points,
    window.S2_3_D.points,
    window.S2_3_E.points
  ),
  questions: [].concat(
    window.S2_3_A.questions,
    window.S2_3_B.questions,
    window.S2_3_C.questions,
    window.S2_3_D.questions,
    window.S2_3_E.questions,
    window.S2_3_CASES
  )
};
