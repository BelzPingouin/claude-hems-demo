const STEPS = [
  {
    name: '1st Step',
    phases: [
      {
        title: '契約時',
        icon: '📋',
        description: '施主が太陽光パネル・HEMSの導入と同時に、カーボンクレジット創出への参加に同意します。',
        steps: [
          { title: '承諾書の提出', desc: '各施主がハウスメーカーに承諾書を提出。施主の基本情報（氏名・住所）とクレジット創出への同意を含む。一度きりの手続き。' },
          { title: '承諾書データの送信', desc: '全施主の承諾書が揃った後、ハウスメーカーからファシリティメーカーへ承諾書データを一括送信。' },
        ],
      },
      {
        title: '年間運用',
        icon: '📊',
        description: 'HEMSが日々のエネルギーデータを収集し、施主からファシリティメーカーへ継続的にデータが送信されます。',
        steps: [
          { title: 'HEMSデータ送信', desc: '施主宅のHEMSが太陽光発電量・消費電力などのエネルギーデータを自動収集。ファシリティメーカーへ定期的にバッチ送信。' },
          { title: 'データ突合・連携', desc: 'ファシリティメーカーがHEMSデータと承諾書情報を突合し、APIでITベンダーにデータ連携。' },
          { title: 'データ蓄積', desc: 'ITベンダー側でデータが蓄積され、クレジット創出に必要な年間データが整備される。' },
        ],
      },
      {
        title: 'クレジット創出',
        icon: '🏆',
        description: '年に一度、蓄積されたデータからカーボンクレジットが創出され、還付金が各者に分配されます。',
        steps: [
          { title: '年次データ送信', desc: 'ITベンダーからクレジット事務局へ、年間のエネルギーデータが自動送信される。' },
          { title: '審査・バリデーション', desc: 'クレジット事務局がデータを検証。基本は自動バリデーション、一部は担当者による目視審査。' },
          { title: 'クレジット発行', desc: '審査通過後、クレジット事務局からファシリティメーカーに対してカーボンクレジットが発行される。' },
          { title: '還付金の分配', desc: 'ファシリティメーカーからハウスメーカーへ還付金が支払われ、ハウスメーカーから施主へその一部が還元される。' },
        ],
      },
    ],
  },
  {
    name: '2nd Step',
    phases: [
      {
        title: '契約時',
        icon: '📋',
        description: 'ハウスメーカー経由と銀行・自治体経由の2ルートで、施主のカーボンクレジット創出への参加を促進します。',
        steps: [
          { title: '承諾書の提出', desc: '施主A・Bはハウスメーカーに、施主C・D・Eは銀行・自治体に承諾書を提出。施主の基本情報（氏名・住所）とクレジット創出への同意を含む。' },
          { title: '承諾書データの送信', desc: 'ハウスメーカー・銀行・自治体それぞれからファシリティメーカーへ承諾書データを一括送信。' },
        ],
      },
      {
        title: '年間運用',
        icon: '📊',
        description: 'HEMSが日々のエネルギーデータを収集し、施主からファシリティメーカーへ継続的にデータが送信されます。',
        steps: [
          { title: 'HEMSデータ送信', desc: '施主宅のHEMSが太陽光発電量・消費電力などのエネルギーデータを自動収集。ファシリティメーカーへ定期的にバッチ送信。' },
          { title: 'データ突合・連携', desc: 'ファシリティメーカーがHEMSデータと承諾書情報を突合し、APIでITベンダーにデータ連携。' },
          { title: 'データ蓄積', desc: 'ITベンダー側でデータが蓄積され、クレジット創出に必要な年間データが整備される。' },
        ],
      },
      {
        title: 'クレジット創出',
        icon: '🏆',
        description: '年に一度、蓄積されたデータからカーボンクレジットが創出され、還付金が各者に分配されます。',
        steps: [
          { title: '年次データ送信', desc: 'ITベンダーからクレジット事務局へ、年間のエネルギーデータが自動送信される。' },
          { title: '審査・バリデーション', desc: 'クレジット事務局がデータを検証。基本は自動バリデーション、一部は担当者による目視審査。' },
          { title: 'クレジット発行', desc: '審査通過後、クレジット事務局からファシリティメーカーに対してカーボンクレジットが発行される。' },
          { title: '還付金の分配', desc: 'ファシリティメーカーからハウスメーカー・銀行・自治体へ還付金が支払われ、それぞれから施主へその一部が還元される。' },
        ],
      },
    ],
  },
  {
    name: '3rd Step',
    phases: [
      {
        title: 'DERMS市場参画',
        icon: '⚡',
        description: 'ファシリティメーカーがアグリゲーターとして各施主宅の電力を制御・集約し、DERMS市場に参画します。',
        steps: [
          { title: '電力データ収集', desc: '各施主宅のHEMSが電力使用・発電データを継続的にファシリティメーカーへ送信。' },
          { title: '制御指令の送信', desc: 'ファシリティメーカーが需給状況に応じて各施主宅のHEMSへ制御指令を送信。蓄電池の充放電や電力使用の最適化を行う。' },
          { title: 'データ集約・最適化', desc: 'ファシリティメーカーが複数世帯の電力データを束ね、ITベンダーの基盤支援のもとDERMS市場向けに最適化。' },
          { title: 'DERMS市場への参画', desc: '集約した電力調整力をDERMS市場に提供し、需給調整に貢献。対価として収益を得る。' },
        ],
      },
    ],
  },
];

let currentStep = 0;
let currentPhase = 0;

function setActiveStep(stepIndex) {
  currentStep = stepIndex;
  currentPhase = 0;

  // Stepボタンのactive class切り替え
  document.querySelectorAll('.step-btn').forEach((btn, i) => {
    btn.classList.toggle('active', i === stepIndex);
  });

  // フェーズバーを更新（Stepに応じてフェーズボタンの数と名前を変更）
  updatePhaseBar(STEPS[stepIndex].phases);

  // FlowDiagramのStep切り替え
  window.FlowDiagram.setStep(stepIndex);

  // サイドパネル更新
  updateSidePanel(STEPS[stepIndex].phases[0]);
}

function updatePhaseBar(phases) {
  const bar = document.getElementById('phase-bar');
  bar.innerHTML = '';
  phases.forEach((phase, i) => {
    if (i > 0) {
      const conn = document.createElement('div');
      conn.className = 'phase-connector';
      bar.appendChild(conn);
    }
    const btn = document.createElement('button');
    btn.className = 'phase-btn' + (i === 0 ? ' active' : '');
    btn.dataset.phase = i;
    btn.innerHTML = '<span class="phase-num">0' + (i + 1) + '</span><span class="phase-label">' + phase.title + '</span>';
    btn.addEventListener('click', () => setActivePhase(i));
    bar.appendChild(btn);
  });
}

function setActivePhase(index) {
  currentPhase = index;

  document.querySelectorAll('.phase-btn').forEach((btn, i) => {
    btn.classList.toggle('active', i === index);
  });

  // 同じフェーズでも再クリックでアニメーションリスタート
  window.FlowDiagram.setPhase(index, true);
  updateSidePanel(STEPS[currentStep].phases[index]);
}

function updateSidePanel(phase) {
  document.getElementById('phase-icon').textContent = phase.icon;
  document.getElementById('phase-title').textContent = phase.title;
  document.getElementById('phase-description').textContent = phase.description;

  const dataItems = document.getElementById('data-items');
  dataItems.innerHTML = phase.steps
    .map(
      (step, i) => `
      <div class="data-item" style="animation-delay: ${i * 0.15}s">
        <div class="data-item-header">
          <span class="step-number" style="font-size:0.7em;color:#00d4ff;letter-spacing:0.1em;display:block;margin-bottom:4px">STEP ${i + 1}</span>
          <strong>${step.title}</strong>
        </div>
        <p>${step.desc}</p>
      </div>`
    )
    .join('');
}

document.addEventListener('DOMContentLoaded', () => {
  window.FlowDiagram.init(document.getElementById('flow-svg'));

  // Step ボタン
  document.querySelectorAll('.step-btn').forEach((btn, i) => {
    btn.addEventListener('click', () => setActiveStep(i));
  });

  // キーボード操作
  document.addEventListener('keydown', (e) => {
    const maxPhase = STEPS[currentStep].phases.length - 1;
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        if (currentPhase < maxPhase) setActivePhase(currentPhase + 1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        if (currentPhase > 0) setActivePhase(currentPhase - 1);
        break;
      case '1': setActivePhase(0); break;
      case '2': if (maxPhase >= 1) setActivePhase(1); break;
      case '3': if (maxPhase >= 2) setActivePhase(2); break;
    }
  });

  setActiveStep(0);
});
