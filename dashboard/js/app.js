// ============================================================================
// dashboard/js/app.js
// 台灣薪資背離、生活成本壓迫與人口死亡交叉大趨勢戰情室
// 包含：五大趨勢分頁 ECharts 視覺化 + 1980-2026 出生斷崖時間推進模擬器
// ============================================================================

let chartGrandCross, chartWage, chartBirthDomino, chartTornado, chartGlobal;
let isTornadoPlaying = false;
let currentDominoSimYear = 2026;

// ----------------------------------------------------
// 頂部四大 KPI 數值滾動動畫 (0 ➔ 目標值)
// ----------------------------------------------------
function animateCounters() {
  const counters = [
    { id: 'stat-wage-ratio', target: 68.4, decimals: 1, prefix: '', suffix: '%' },
    { id: 'stat-real-wage', target: 1.2, decimals: 1, prefix: '+', suffix: '%' },
    { id: 'stat-housing-ratio', target: 3.8, decimals: 1, prefix: '', suffix: ' 倍' },
    { id: 'stat-tfr', target: 0.87, decimals: 2, prefix: '', suffix: '' }
  ];

  const duration = 1400;
  const startTime = performance.now();

  function step(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const ease = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);

    counters.forEach(c => {
      const el = document.getElementById(c.id);
      if (!el) return;
      const currentVal = (c.target * ease).toFixed(c.decimals);
      el.innerText = `${c.prefix}${currentVal}${c.suffix}`;
    });

    if (progress < 1) {
      requestAnimationFrame(step);
    }
  }

  requestAnimationFrame(step);
}

// ----------------------------------------------------
// Tab 分頁切換邏輯（5 個分頁）
// ----------------------------------------------------
function switchTab(index) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('text-slate-950', 'bg-amber-400', 'border-amber-300', 'shadow-md', 'font-bold');
    btn.classList.add('text-slate-200', 'border-transparent', 'font-semibold');
  });

  const targetSection = document.getElementById(`tab-${index}`);
  if (targetSection) targetSection.classList.add('active');

  const activeBtn = document.getElementById(`tab-btn-${index}`);
  if (activeBtn) {
    activeBtn.classList.remove('text-slate-200', 'border-transparent', 'font-semibold');
    activeBtn.classList.add('text-slate-950', 'bg-amber-400', 'border-amber-300', 'shadow-md', 'font-bold');
  }

  setTimeout(() => {
    if (index === 0 && chartGrandCross) chartGrandCross.resize();
    if (index === 1 && chartWage) chartWage.resize();
    if (index === 2 && chartBirthDomino) chartBirthDomino.resize();
    if (index === 3 && chartTornado) chartTornado.resize();
    if (index === 4 && chartGlobal) chartGlobal.resize();
  }, 80);
}

// ----------------------------------------------------
// 1. Tab 0：終局死亡交叉 (白話改版：累計漲幅 % vs 出生/死亡人數)
// ----------------------------------------------------
function initGrandCross() {
  const dom = document.getElementById('chart-grand-cross');
  if (!dom) return;
  chartGrandCross = echarts.init(dom);

  const yearsMacro = ['2000', '2004', '2008', '2012', '2016', '2020', '2024', '2025', '2026(推估)'];

  const option = {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(15, 23, 42, 0.95)',
      borderColor: '#f59e0b',
      textStyle: { color: '#f8fafc', fontSize: 14 }
    },
    legend: {
      data: ['房價累計漲幅（比2000年）', '實質薪資累計漲幅（扣通膨後）', '每年出生人數 (萬人)', '每年死亡人數 (萬人)'],
      bottom: 0,
      textStyle: { fontSize: 13, fontWeight: 'bold', color: '#1e293b' },
      itemWidth: 26,
      itemHeight: 14
    },
    grid: { left: '7%', right: '7%', top: '12%', bottom: '16%' },
    xAxis: {
      type: 'category',
      data: yearsMacro,
      axisLine: { lineStyle: { color: '#64748b', width: 1.5 } },
      axisLabel: { color: '#0f172a', fontSize: 13, fontWeight: 'bold' }
    },
    yAxis: [
      {
        type: 'value',
        name: '2000年以來累計漲幅 (%)',
        min: -20,
        max: 240,
        nameTextStyle: { color: '#0f172a', fontSize: 14, fontWeight: 'bold' },
        axisLabel: {
          color: '#1e293b',
          fontSize: 13,
          fontWeight: 'bold',
          formatter: val => (val > 0 ? `+${val}%` : `${val}%`)
        },
        splitLine: { lineStyle: { color: '#e2e8f0' } }
      },
      {
        type: 'value',
        name: '每年出生 / 死亡 (萬人)',
        min: 5,
        max: 35,
        nameTextStyle: { color: '#0f172a', fontSize: 14, fontWeight: 'bold' },
        axisLabel: { color: '#1e293b', fontSize: 13, fontWeight: 'bold', formatter: '{value} 萬' },
        splitLine: { show: false }
      }
    ],
    series: [
      {
        name: '房價累計漲幅（比2000年）',
        type: 'line',
        data: [0, 18, 62, 115, 135, 182, 218, 220, 220],
        itemStyle: { color: '#e11d48' },
        lineStyle: { width: 4 },
        symbolSize: 8,
        smooth: true,
        tooltip: { valueFormatter: val => `+${val}%` }
      },
      {
        name: '實質薪資累計漲幅（扣通膨後）',
        type: 'line',
        data: [0, 1.5, -0.2, -1.6, 0.8, 1.4, 1.2, 1.2, 1.2],
        itemStyle: { color: '#0284c7' },
        lineStyle: { width: 4 },
        symbolSize: 8,
        smooth: true,
        tooltip: { valueFormatter: val => (val >= 0 ? `+${val}%` : `${val}%`) }
      },
      {
        name: '每年出生人數 (萬人)',
        type: 'line',
        yAxisIndex: 1,
        data: [30.5, 21.6, 19.8, 22.9, 20.8, 16.5, 13.49, 10.78, 9.44],
        itemStyle: { color: '#334155' },
        lineStyle: { width: 3.5, type: 'dashed' },
        symbolSize: 8,
        smooth: true,
        tooltip: { valueFormatter: val => `${val} 萬人` },
        markPoint: {
          data: [
            {
              name: '死亡交叉點位',
              coord: ['2020', 16.5],
              symbol: 'circle',
              symbolSize: 13,
              itemStyle: { color: '#e11d48', borderColor: '#fff', borderWidth: 3, shadowBlur: 6, shadowColor: 'rgba(225,29,72,0.4)' },
              label: {
                show: true,
                position: 'bottom',
                distance: 10,
                formatter: '▲ 2020 死亡交叉\n出生 16.5萬 ＜ 死亡 17.3萬',
                color: '#be123c',
                fontSize: 13,
                fontWeight: 'bold',
                lineHeight: 18,
                backgroundColor: 'rgba(255, 255, 255, 0.96)',
                borderColor: '#e11d48',
                borderWidth: 1.5,
                borderRadius: 8,
                padding: [6, 10],
                shadowBlur: 8,
                shadowColor: 'rgba(15, 23, 42, 0.12)'
              }
            },
            {
              name: '跌破十萬點位',
              coord: ['2026(推估)', 9.44],
              symbol: 'circle',
              symbolSize: 13,
              itemStyle: { color: '#b91c1c', borderColor: '#fff', borderWidth: 3, shadowBlur: 6, shadowColor: 'rgba(185,28,28,0.4)' },
              label: {
                show: true,
                position: 'top',
                distance: 10,
                offset: [-18, 0],
                formatter: '▼ 2026 推估僅 9.44 萬人',
                color: '#991b1b',
                fontSize: 13,
                fontWeight: 'bold',
                backgroundColor: 'rgba(255, 255, 255, 0.96)',
                borderColor: '#dc2626',
                borderWidth: 1.5,
                borderRadius: 8,
                padding: [5, 10],
                shadowBlur: 8,
                shadowColor: 'rgba(15, 23, 42, 0.12)'
              }
            }
          ]
        },
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { color: '#e11d48', type: 'dotted', width: 2.5 },
          data: [{
            xAxis: '2020',
            label: {
              rotate: 0,
              formatter: '2020 出生低於死亡轉折點',
              position: 'insideEndTop',
              distance: 8,
              color: '#be123c',
              fontSize: 13,
              fontWeight: 'bold',
              backgroundColor: 'rgba(255, 241, 242, 0.95)',
              borderColor: '#fda4af',
              borderWidth: 1,
              borderRadius: 6,
              padding: [4, 8]
            }
          }]
        }
      },
      {
        name: '每年死亡人數 (萬人)',
        type: 'line',
        yAxisIndex: 1,
        data: [12.6, 13.5, 14.3, 15.4, 17.2, 17.3, 20.2, 20.5, 20.8],
        itemStyle: { color: '#64748b' },
        lineStyle: { width: 2.5, type: 'dotted' },
        symbolSize: 6,
        smooth: true,
        tooltip: { valueFormatter: val => `${val} 萬人` }
      }
    ]
  };

  chartGrandCross.setOption(option);
}

// ----------------------------------------------------
// 2. Tab 1：薪資大背離與購買力停滯 (Salary Disconnect)
// ----------------------------------------------------
function initWageDisconnect() {
  const dom = document.getElementById('chart-wage-disconnect');
  if (!dom) return;
  chartWage = echarts.init(dom);

  const wageYears = ['2005', '2008', '2011', '2014', '2017', '2020', '2023', '2025'];
  const avgWage = [39500, 41200, 43500, 46100, 49800, 54100, 57500, 59200];
  const medWage = [34000, 35100, 36200, 37800, 39500, 41500, 43800, 44600];
  const gapBand = avgWage.map((a, idx) => a - medWage[idx]);
  const realPurchasingLine = [37200, 36100, 36200, 36300, 36900, 37800, 37600, 37650];
  const ratioSeries = [86.0, 85.1, 83.2, 82.0, 79.3, 76.7, 76.1, 68.4];

  const option = {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(15, 23, 42, 0.95)',
      borderColor: '#f59e0b',
      textStyle: { color: '#f8fafc', fontSize: 14 },
      formatter: params => {
        const idx = params[0].dataIndex;
        const yr = wageYears[idx];
        const avg = avgWage[idx].toLocaleString();
        const med = medWage[idx].toLocaleString();
        const gap = gapBand[idx].toLocaleString();
        const real = realPurchasingLine[idx].toLocaleString();
        const ratio = ratioSeries[idx];
        return `
          <div style="font-weight:800;font-size:15px;margin-bottom:6px;color:#fcd34d;">${yr} 年薪資與購買力結構</div>
          <div><span style="color:#f59e0b;">●</span> 名目平均總薪資：<b>NT$ ${avg}</b></div>
          <div><span style="color:#38bdf8;">●</span> 名目中位數薪資：<b>NT$ ${med}</b></div>
          <div><span style="color:#fb7185;">■</span> 體感貧窮區夾層差距：<b>NT$ ${gap} / 月</b></div>
          <div><span style="color:#34d399;">●</span> 扣除 CPI 實質購買力平減線：<b>NT$ ${real}</b></div>
          <div><span style="color:#f43f5e;">●</span> 中位數佔平均數比例：<b>${ratio}%</b></div>
        `;
      }
    },
    legend: {
      data: ['名目平均總薪資', '名目中位數薪資', '體感貧窮區 (平均與中位數夾層)', '扣除 CPI 實質購買力平減線', '中位數佔平均數比例 (%)'],
      bottom: 0,
      textStyle: { fontSize: 13, fontWeight: 'bold', color: '#1e293b' }
    },
    grid: { left: '8%', right: '7%', top: '12%', bottom: '16%' },
    xAxis: {
      type: 'category',
      data: wageYears,
      axisLine: { lineStyle: { color: '#64748b', width: 1.5 } },
      axisLabel: { color: '#0f172a', fontSize: 14, fontWeight: 'bold' }
    },
    yAxis: [
      {
        type: 'value',
        name: '月薪 (NT$)',
        min: 28000,
        max: 64000,
        nameTextStyle: { color: '#0f172a', fontSize: 14, fontWeight: 'bold' },
        axisLabel: { color: '#1e293b', fontSize: 13, fontWeight: 'bold' },
        splitLine: { lineStyle: { color: '#e2e8f0' } }
      },
      {
        type: 'value',
        name: '比例 (%)',
        min: 60,
        max: 95,
        nameTextStyle: { color: '#0f172a', fontSize: 14, fontWeight: 'bold' },
        axisLabel: { color: '#1e293b', fontSize: 13, fontWeight: 'bold' },
        splitLine: { show: false }
      }
    ],
    series: [
      {
        name: '_base_median',
        type: 'line',
        stack: 'poverty-gap',
        data: medWage,
        lineStyle: { opacity: 0 },
        symbol: 'none',
        silent: true,
        tooltip: { show: false }
      },
      {
        name: '體感貧窮區 (平均與中位數夾層)',
        type: 'line',
        stack: 'poverty-gap',
        data: gapBand,
        lineStyle: { opacity: 0 },
        symbol: 'none',
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(244, 63, 94, 0.35)' },
            { offset: 1, color: 'rgba(244, 63, 94, 0.10)' }
          ])
        },
        markPoint: {
          symbol: 'rect',
          symbolSize: [135, 30],
          data: [
            {
              coord: ['2020', 48500],
              value: '體感貧窮區擴大',
              itemStyle: { color: 'rgba(190, 18, 60, 0.92)' },
              label: { color: '#fff', fontSize: 13, fontWeight: 'bold' }
            }
          ]
        },
        smooth: true
      },
      {
        name: '名目平均總薪資',
        type: 'line',
        data: avgWage,
        itemStyle: { color: '#d97706' },
        lineStyle: { width: 4 },
        symbolSize: 8,
        smooth: true
      },
      {
        name: '名目中位數薪資',
        type: 'line',
        data: medWage,
        itemStyle: { color: '#0284c7' },
        lineStyle: { width: 4 },
        symbolSize: 8,
        smooth: true
      },
      {
        name: '扣除 CPI 實質購買力平減線',
        type: 'line',
        data: realPurchasingLine,
        itemStyle: { color: '#0f766e' },
        lineStyle: { width: 3.5, type: 'dashed' },
        symbolSize: 7,
        smooth: true
      },
      {
        name: '中位數佔平均數比例 (%)',
        type: 'line',
        yAxisIndex: 1,
        data: ratioSeries,
        itemStyle: { color: '#e11d48' },
        lineStyle: { width: 3, type: 'dotted' },
        symbolSize: 7
      }
    ]
  };

  chartWage.setOption(option);
}

// ----------------------------------------------------
// 3. Tab 2：1980–2026 出生人數斷崖 ✕ 產業骨牌與時間推進器
// ----------------------------------------------------
const birthHistory = [
  { year: 1980, births: 413881 }, { year: 1981, births: 414069 }, { year: 1982, births: 405263 },
  { year: 1983, births: 383439 }, { year: 1984, births: 371008 }, { year: 1985, births: 346208 },
  { year: 1986, births: 309230 }, { year: 1987, births: 314024 }, { year: 1988, births: 342031 },
  { year: 1989, births: 315299 }, { year: 1990, births: 335618 }, { year: 1991, births: 321932 },
  { year: 1992, births: 321632 }, { year: 1993, births: 325613 }, { year: 1994, births: 322938 },
  { year: 1995, births: 329581 }, { year: 1996, births: 325545 }, { year: 1997, births: 326002 },
  { year: 1998, births: 271450 }, { year: 1999, births: 283661 }, { year: 2000, births: 305312 },
  { year: 2001, births: 260354 }, { year: 2002, births: 247530 }, { year: 2003, births: 227070 },
  { year: 2004, births: 216419 }, { year: 2005, births: 205854 }, { year: 2006, births: 204459 },
  { year: 2007, births: 204414 }, { year: 2008, births: 198733 }, { year: 2009, births: 191310 },
  { year: 2010, births: 166886 }, { year: 2011, births: 196627 }, { year: 2012, births: 229481 },
  { year: 2013, births: 199113 }, { year: 2014, births: 210383 }, { year: 2015, births: 213598 },
  { year: 2016, births: 208440 }, { year: 2017, births: 193844 }, { year: 2018, births: 181601 },
  { year: 2019, births: 177767 }, { year: 2020, births: 165249 }, { year: 2021, births: 153820 },
  { year: 2022, births: 138986 }, { year: 2023, births: 135571 }, { year: 2024, births: 134856 },
  { year: 2025, births: 107812 }, { year: 2026, births: 94373 }
];

const dominoMetaByYear = {
  2026: {
    buyersCount: '351 萬人',
    buyersDelta: '基準年份',
    buyersDeltaClass: 'bg-sky-200/80 text-sky-900',
    buyersDesc: '由 1986–1996 年出生世代撐場（每年出生 31～34 萬人），是目前房市最後一波大剛需。',
    seniorsCount: '315 萬人',
    seniorsRatio: '老人 / 買房主力 ≈ 0.9 倍',
    seniorsDesc: '青壯買房人數還略多於 60–70 歲退休族群，社會還能勉強撐住扶養與房市接盤。',
    impactDesc: '【月中、婦產科、幼稚園】2024 年 13.5 萬 ➔ 2025 年 10.8 萬 ➔ 2026 年僅約 9.4 萬人，兩年業績直接蒸發 3 成！',
    tornadoIdx: 4 // 2025
  },
  2036: {
    buyersCount: '247 萬人',
    buyersDelta: '比 2026 年少 30% (-104 萬)',
    buyersDeltaClass: 'bg-amber-200 text-amber-950',
    buyersDesc: '輪到 1996–2006 年出生的人（每年剩 20～30 萬），買房主力直接少掉近三分之一！',
    seniorsCount: '372 萬人',
    seniorsRatio: '老人 / 買房主力 ≈ 1.5 倍',
    seniorsDesc: '當年 40～50 歲世代開始大量步入退休，60–70 歲老人反超買房主力 125 萬人。',
    impactDesc: '【國高中、大學、補教與工讀生市場】少子化海嘯正式灌進大學與服務業打工族，私校退場與餐飲缺工全面爆發。',
    tornadoIdx: 5 // 2035推估
  },
  2046: {
    buyersCount: '220 萬人',
    buyersDelta: '比 2026 年少 37% (-131 萬)',
    buyersDeltaClass: 'bg-rose-200 text-rose-950',
    buyersDesc: '輪到 2006–2016 年出生的人當 30–40 歲（每年約 19～21 萬），剛需規模較今日縮水近四成。',
    seniorsCount: '382 萬人',
    seniorsRatio: '老人 / 買房主力 ≈ 1.7 倍',
    seniorsDesc: '現在的 40 歲（1986 世代，31～41 萬人/年）已經全部變成 60 歲退休老人，照護與賣房壓力劇增。',
    impactDesc: '【科技業新鮮人與房地產首購族】職場新血枯竭，沒有足夠年輕人接盤老房，蛋白與蛋殼區房市進入長期緩崩。',
    tornadoIdx: 6 // 2045推估
  },
  2056: {
    buyersCount: '154 萬人',
    buyersDelta: '比 2026 年暴減 56% (-197 萬)',
    seniorsRatio: '老人 / 買房主力 ≈ 2.3 倍',
    buyersDeltaClass: 'bg-rose-600 text-white',
    buyersDesc: '輪到 2016–2026 年出生的人買房！當年 30 歲族群就是 2026 年出生的 9.4 萬人，比現在少掉超過一半！',
    seniorsCount: '351 萬人',
    seniorsDesc: '現在 30–40 歲的 351 萬人全部變成 60–70 歲老人，退休族群是年輕買房主力的兩倍以上！',
    impactDesc: '【全體產業與房地產終局考驗】今天婦產科少掉的 3 成嬰兒，正式變成 30 年後買房主力腰斬的現實。',
    tornadoIdx: 6 // 2045推估
  }
};

function getIndustryTag(birthYear, simYear) {
  const age = simYear - birthYear;
  if (age <= 4) return '月中、婦產科、幼稚園';
  if (age <= 17) return '小學／國高中／補教遊樂園';
  if (age <= 21) return '大學／工讀生';
  if (age <= 29) return '新鮮の肝（初入職場）';
  if (age <= 40) return '🔥 30～40歲買房成家主力';
  if (age <= 59) return '職場中堅／三明治世代';
  return '👴 60歲以上退休高齡族';
}

function initBirthDomino() {
  const dom = document.getElementById('chart-birth-domino');
  if (!dom) return;
  chartBirthDomino = echarts.init(dom);
  renderBirthDominoChart(currentDominoSimYear);
}

function renderBirthDominoChart(simYear) {
  if (!chartBirthDomino) return;

  const buyerStart = simYear - 40;
  const buyerEnd = simYear - 30;
  const seniorStart = simYear - 70;
  const seniorEnd = simYear - 60;

  const categories = birthHistory.map(d => (d.year === 2026 ? '2026(推估)' : `${d.year}`));
  const seriesData = birthHistory.map(d => {
    let color = '#60a5fa';
    if (d.year >= buyerStart && d.year <= buyerEnd) {
      color = '#0284c7'; // 該年份 30-40 歲買房主力：深天藍高亮
    } else if (d.year >= seniorStart && d.year <= seniorEnd) {
      color = '#d97706'; // 該年份 60-70 歲退休族群：琥珀金高亮
    } else if (d.year >= 2022) {
      color = '#e11d48'; // 2022-2026 近五年斷崖：玫瑰紅
    } else if (d.year >= 2010 && d.year < 2022) {
      color = '#93c5fd';
    }
    return {
      value: d.births,
      itemStyle: { color, borderRadius: [3, 3, 0, 0] }
    };
  });

  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: 'rgba(15, 23, 42, 0.95)',
      borderColor: '#f59e0b',
      textStyle: { color: '#f8fafc', fontSize: 14 },
      formatter: params => {
        const idx = params[0].dataIndex;
        const row = birthHistory[idx];
        const ageInSim = simYear - row.year;
        const tag = getIndustryTag(row.year, simYear);
        return `
          <div style="font-weight:800;font-size:15px;color:#fcd34d;margin-bottom:5px;">
            ${row.year === 2026 ? '2026 年 (推估)' : `${row.year} 年出生世代`}
          </div>
          <div>當年出生人數：<b>${row.births.toLocaleString()} 人</b>（約 ${(row.births / 10000).toFixed(2)} 萬人）</div>
          <div>在 <b>${simYear} 年</b> 時的年齡：<b>${ageInSim} 歲</b></div>
          <div style="margin-top:4px;color:#38bdf8;font-weight:bold;">對應階段：${tag}</div>
        `;
      }
    },
    grid: { left: '7%', right: '4%', top: '14%', bottom: '15%' },
    xAxis: {
      type: 'category',
      data: categories,
      axisLine: { lineStyle: { color: '#64748b', width: 1.5 } },
      axisLabel: {
        color: '#0f172a',
        fontSize: 12,
        fontWeight: 'bold',
        interval: 2
      }
    },
    yAxis: {
      type: 'value',
      name: '每年出生人數 (人)',
      min: 60000,
      max: 440000,
      nameTextStyle: { color: '#0f172a', fontSize: 14, fontWeight: 'bold' },
      axisLabel: {
        color: '#1e293b',
        fontSize: 12,
        fontWeight: 'bold',
        formatter: val => `${(val / 10000).toFixed(0)} 萬`
      },
      splitLine: { lineStyle: { color: '#e2e8f0' } }
    },
    series: [
      {
        name: '每年出生人數',
        type: 'bar',
        data: seriesData,
        barMaxWidth: 18,
        markLine: {
          silent: true,
          symbol: ['none', 'arrow'],
          symbolSize: 12,
          lineStyle: { color: '#e11d48', width: 3, type: 'solid' },
          data: [
            [
              { coord: ['2002', 270000] },
              {
                coord: ['2010', 195000],
                label: {
                  show: true,
                  position: 'middle',
                  formatter: '第 1 次崩跌',
                  color: '#be123c',
                  fontSize: 14,
                  fontWeight: 'bold',
                  backgroundColor: 'rgba(255,255,255,0.88)',
                  padding: [3, 6],
                  borderRadius: 4
                }
              }
            ],
            [
              { coord: ['2017', 220000] },
              {
                coord: ['2026(推估)', 125000],
                label: {
                  show: true,
                  position: 'middle',
                  formatter: '第 2 次加速崩跌',
                  color: '#be123c',
                  fontSize: 14,
                  fontWeight: 'bold',
                  backgroundColor: 'rgba(255,255,255,0.88)',
                  padding: [3, 6],
                  borderRadius: 4
                }
              }
            ]
          ]
        }
      }
    ]
  };

  chartBirthDomino.setOption(option, true);
}

function setDominoYear(simYear) {
  currentDominoSimYear = simYear;
  const meta = dominoMetaByYear[simYear];
  if (!meta) return;

  // 更新按鈕外觀
  document.querySelectorAll('.domino-yr-btn').forEach(btn => {
    btn.classList.remove('bg-sky-600', 'text-white', 'shadow-sm');
    btn.classList.add('text-slate-700');
  });
  const activeBtn = document.getElementById(`domino-yr-${simYear}`);
  if (activeBtn) {
    activeBtn.classList.remove('text-slate-700');
    activeBtn.classList.add('bg-sky-600', 'text-white', 'shadow-sm');
  }

  // 更新三張對照摘要卡
  document.getElementById('domino-sim-year-label').innerText = `${simYear} 年`;
  document.getElementById('domino-buyers-count').innerText = meta.buyersCount;
  const deltaEl = document.getElementById('domino-buyers-delta');
  deltaEl.innerText = meta.buyersDelta;
  deltaEl.className = `text-xs sm:text-sm font-bold px-2 py-0.5 rounded ${meta.buyersDeltaClass}`;
  document.getElementById('domino-buyers-desc').innerText = meta.buyersDesc;
  document.getElementById('domino-seniors-count').innerText = meta.seniorsCount;
  document.getElementById('domino-seniors-ratio').innerText = meta.seniorsRatio;
  document.getElementById('domino-seniors-desc').innerText = meta.seniorsDesc;
  document.getElementById('domino-impact-desc').innerText = meta.impactDesc;

  // 更新下方 6 格產業骨牌的年齡推移（+0 / +10 / +20 / +30 歲）
  const offset = simYear - 2026;
  const strip = document.getElementById('domino-industry-strip');
  if (strip) {
    const cohorts = [
      { born: '1980–1986 生', baseMin: 40, baseMax: 46, bg: 'bg-purple-50 border-purple-200', titleColor: 'text-purple-800', badgeBg: 'bg-purple-600' },
      { born: '1987–1996 生', baseMin: 30, baseMax: 39, bg: 'bg-indigo-50 border-indigo-200', titleColor: 'text-indigo-800', badgeBg: 'bg-indigo-600' },
      { born: '1997–2004 生', baseMin: 22, baseMax: 29, bg: 'bg-slate-100 border-slate-300', titleColor: 'text-slate-700', badgeBg: 'bg-slate-700' },
      { born: '2005–2008 生', baseMin: 18, baseMax: 21, bg: 'bg-amber-50 border-amber-300', titleColor: 'text-amber-800', badgeBg: 'bg-amber-600' },
      { born: '2009–2021 生', baseMin: 5, baseMax: 17, bg: 'bg-emerald-50 border-emerald-300', titleColor: 'text-emerald-800', badgeBg: 'bg-emerald-600' },
      { born: '2022–2026 生', baseMin: 0, baseMax: 4, bg: 'bg-rose-50 border-2 border-rose-400', titleColor: 'text-rose-800', badgeBg: 'bg-rose-600' }
    ];
    strip.innerHTML = cohorts.map(c => {
      const aMin = c.baseMin + offset;
      const aMax = c.baseMax + offset;
      let role = '職場中堅';
      if (aMax <= 4) role = '月中／婦產／幼教';
      else if (aMax <= 17) role = '補教業／遊樂園';
      else if (aMax <= 21) role = '大學／工讀生';
      else if (aMax <= 29) role = '新鮮の肝／職場';
      else if (aMax <= 40) role = '🔥 買房剛需主力';
      else if (aMin >= 60) role = '👴 退休高齡族';
      else if (aMax >= 60) role = '初老／退休交接';
      return `
        <div class="${c.bg} border rounded-xl p-3 text-center">
          <div class="text-xs font-extrabold ${c.titleColor}">${c.born}</div>
          <div class="text-sm font-black text-slate-900 mt-0.5">${aMin}～${aMax} 歲</div>
          <div class="mt-1 text-xs font-bold ${c.badgeBg} text-white rounded px-2 py-0.5 inline-block">${role}</div>
        </div>
      `;
    }).join('');
  }

  renderBirthDominoChart(simYear);
}

function jumpToMatchingTornado() {
  const meta = dominoMetaByYear[currentDominoSimYear];
  switchTab(3);
  if (chartTornado && meta) {
    setTimeout(() => {
      chartTornado.dispatchAction({
        type: 'timelineChange',
        currentIndex: meta.tornadoIdx
      });
    }, 150);
  }
}

// ----------------------------------------------------
// 4. Tab 3：年齡結構動態變形：龍捲風動態金字塔 (1990–2045)
// ----------------------------------------------------
function initPopulationTornado() {
  const dom = document.getElementById('chart-population-tornado');
  if (!dom) return;
  chartTornado = echarts.init(dom);

  const ageGroups = [
    '0-4', '5-9', '10-14', '15-19', '20-24', '25-29',
    '30-34', '35-39', '40-44', '45-49', '50-54', '55-59',
    '60-64', '65-69', '70-74', '75-79', '80-84', '85-89', '90-94', '95-99', '100+'
  ];
  const timelineYears = ['1990', '2000', '2010', '2020', '2025', '2035推估', '2045推估'];

  const medianAgeMeta = {
    '1990':     { age: 27.0, groupIdx: '25-29', shape: '穩固正金字塔', prime30s: '333 萬人', senior60s: '111 萬人' },
    '2000':     { age: 32.1, groupIdx: '30-34', shape: '標準鐘型過渡', prime30s: '365 萬人', senior60s: '126 萬人' },
    '2010':     { age: 37.4, groupIdx: '35-39', shape: '青壯中階膨脹', prime30s: '396 萬人', senior60s: '171 萬人' },
    '2020':     { age: 42.7, groupIdx: '40-44', shape: '少子化底座收縮', prime30s: '359 萬人', senior60s: '261 萬人' },
    '2025':     { age: 44.8, groupIdx: '40-44', shape: '洋蔥型劇烈凹陷', prime30s: '325 萬人', senior60s: '296 萬人' },
    '2035推估': { age: 51.2, groupIdx: '50-54', shape: '頭重腳輕失衡', prime30s: '243 萬人', senior60s: '322 萬人' },
    '2045推估': { age: 57.1, groupIdx: '55-59', shape: '懸空倒三角龍捲風', prime30s: '182 萬人', senior60s: '340 萬人' }
  };

  const pyramidData = {
    '1990': {
      male:   [-88, -95, -102, -108, -105, -98, -92, -84, -68, -52, -45, -40, -32, -25, -18, -12, -5.5, -2.0, -0.4, -0.08, -0.01],
      female: [ 82,  89,   96,  102,   99,  93,  87,  80,  64,  49,  43,  38,  30,  24,  18,  13,  7.0,  3.1,  0.8,  0.15,  0.03]
    },
    '2000': {
      male:   [-75, -82, -89, -98, -104, -102, -96, -91, -85, -67, -50, -42, -36, -28, -20, -14, -7.2, -3.2, -0.8, -0.15, -0.03],
      female: [ 70,  77,  84,  93,   98,   97,  91,  87,  81,  64,  48,  41,  35,  27,  21,  16,  9.0,  4.5,  1.3,  0.28,  0.06]
    },
    '2010': {
      male:   [-52, -58, -69, -80, -88, -97, -102, -100, -94, -89, -82, -64, -48, -38, -28, -18, -9.8, -4.6, -1.4, -0.25, -0.05],
      female: [ 48,  54,  65,  76,  83,  92,   98,   96,  90,  86,  79,  62,  47,  38,  29,  21, 12.2,  6.5,  2.4,  0.48,  0.10]
    },
    '2020': {
      male:   [-44, -48, -52, -59, -73, -83, -89, -96, -98, -92, -87, -81, -73, -56, -38, -24, -14.5, -7.5, -2.5, -0.45, -0.09],
      female: [ 41,  45,  49,  56,  68,  77,  83,  91,  94,  89,  85,  80,  74,  58,  41,  28,  18.5, 10.2,  3.8,  0.82,  0.18]
    },
    '2025': {
      male:   [-36, -42, -47, -51, -58, -71, -80, -87, -94, -96, -90, -85, -78, -68, -48, -31, -18.5, -9.8, -3.8, -0.75, -0.15],
      female: [ 34,  39,  44,  48,  54,  66,  75,  83,  90,  93,  88,  84,  79,  71,  52,  36,  24.0, 13.5,  5.5,  1.25,  0.28]
    },
    '2035推估': {
      male:   [-24, -28, -34, -40, -46, -50, -56, -69, -78, -85, -92, -93, -86, -78, -69, -48, -26.5, -13.2, -5.2, -1.10, -0.25],
      female: [ 22,  26,  32,  38,  43,  47,  53,  65,  74,  82,  89,  91,  86,  80,  73,  55,  34.0,  18.5,  7.8,  1.85,  0.45]
    },
    '2045推估': {
      male:   [-18, -20, -23, -27, -33, -39, -44, -49, -54, -66, -75, -82, -88, -85, -76, -65, -34.5, -18.2, -7.5, -1.60, -0.40],
      female: [ 16,  18,  21,  25,  31,  37,  42,  47,  52,  64,  72,  80,  87,  87,  81,  74,  44.5,  24.5, 11.2,  2.75,  0.72]
    }
  };

  const options = timelineYears.map(year => {
    const meta = medianAgeMeta[year];
    return {
      title: {
        text: `${year} 台灣人口金字塔（${meta.shape}）`,
        subtext: `年齡中位數：${meta.age} 歲 ｜ 單位：萬人（左：男性 / 右：女性，0 歲至 100+ 歲）`,
        left: 'center',
        top: 4,
        textStyle: { fontSize: 18, fontWeight: 'bold', color: '#0f172a' },
        subtextStyle: { fontSize: 14, fontWeight: 'bold', color: '#334155' }
      },
      series: [
        {
          name: '男性人口',
          type: 'bar',
          stack: 'total',
          data: pyramidData[year].male,
          itemStyle: { color: '#0284c7', borderRadius: [3, 0, 0, 3] },
          markLine: {
            symbol: ['none', 'none'],
            silent: true,
            lineStyle: { color: '#e11d48', width: 2.5, type: 'dashed' },
            label: {
              show: true,
              position: 'insideEndTop',
              formatter: `▲ 年齡中位數標註線：${meta.age} 歲 (${meta.groupIdx}歲組)`,
              color: '#be123c',
              fontWeight: 'bold',
              fontSize: 13,
              backgroundColor: 'rgba(255,228,230,0.95)',
              padding: [4, 8],
              borderRadius: 4
            },
            data: [{ yAxis: meta.groupIdx }]
          }
        },
        {
          name: '女性人口',
          type: 'bar',
          stack: 'total',
          data: pyramidData[year].female,
          itemStyle: { color: '#ec4899', borderRadius: [0, 3, 3, 0] }
        }
      ]
    };
  });

  const baseOption = {
    timeline: {
      axisType: 'category',
      autoPlay: false,
      playInterval: 2000,
      currentIndex: 4,
      data: timelineYears,
      left: '8%',
      right: '8%',
      bottom: '2%',
      label: { color: '#0f172a', fontSize: 13, fontWeight: 'bold' },
      checkpointStyle: { color: '#0284c7', borderColor: '#bae6fd', symbolSize: 14 },
      controlStyle: { itemSize: 22, color: '#0284c7', borderColor: '#0284c7' }
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: 'rgba(15, 23, 42, 0.95)',
      borderColor: '#f59e0b',
      textStyle: { color: '#f8fafc', fontSize: 14 },
      formatter: params => {
        const age = params[0].name;
        const male = Math.abs(params[0].value);
        const female = params[1].value;
        return `
          <div style="font-weight:800;font-size:15px;margin-bottom:4px;color:#fcd34d;">年齡層：${age} 歲</div>
          <div><span style="color:#38bdf8;">■</span> 男性人口：<b>${male.toFixed(2)} 萬人</b></div>
          <div><span style="color:#f472b6;">■</span> 女性人口：<b>${female.toFixed(2)} 萬人</b></div>
          <div>合計：<b>${(male + female).toFixed(2)} 萬人</b></div>
        `;
      }
    },
    legend: {
      data: ['男性人口', '女性人口'],
      top: 54,
      textStyle: { fontSize: 14, fontWeight: 'bold', color: '#1e293b' }
    },
    grid: { left: '10%', right: '10%', top: '18%', bottom: '16%' },
    xAxis: {
      type: 'value',
      name: '萬人',
      min: -120,
      max: 120,
      nameTextStyle: { color: '#0f172a', fontSize: 14, fontWeight: 'bold' },
      axisLabel: { formatter: val => Math.abs(val), color: '#1e293b', fontSize: 13, fontWeight: 'bold' },
      splitLine: { lineStyle: { color: '#e2e8f0' } }
    },
    yAxis: {
      type: 'category',
      data: ageGroups,
      axisTick: { show: false },
      axisLabel: { fontSize: 12, fontWeight: 'bold', color: '#1e293b' }
    }
  };

  chartTornado.setOption({ baseOption, options });

  chartTornado.on('timelinechanged', params => {
    const activeYear = timelineYears[params.currentIndex];
    const meta = medianAgeMeta[activeYear];
    const displaySpan = document.getElementById('current-timeline-year');
    const medianSpan = document.getElementById('current-median-age');
    const primeSpan = document.getElementById('tornado-cohort-prime');
    const seniorSpan = document.getElementById('tornado-cohort-senior');
    if (displaySpan) displaySpan.innerText = `${activeYear} 年`;
    if (medianSpan && meta) medianSpan.innerText = `${meta.age} 歲`;
    if (primeSpan && meta) primeSpan.innerText = meta.prime30s;
    if (seniorSpan && meta) seniorSpan.innerText = meta.senior60s;
  });

  chartTornado.on('timelineplaychanged', params => {
    isTornadoPlaying = params.playState;
    updatePlayBtnUI();
  });
}

function toggleTornadoPlay() {
  if (!chartTornado) return;
  isTornadoPlaying = !isTornadoPlaying;
  chartTornado.dispatchAction({
    type: 'timelinePlayChange',
    playState: isTornadoPlaying
  });
  updatePlayBtnUI();
}

function updatePlayBtnUI() {
  const btn = document.getElementById('btn-tornado-play');
  if (!btn) return;
  if (isTornadoPlaying) {
    btn.innerText = '⏸ 暫停動態演進';
    btn.classList.remove('bg-sky-600', 'hover:bg-sky-700');
    btn.classList.add('bg-rose-600', 'hover:bg-rose-700');
  } else {
    btn.innerText = '▶ 自動播放演進';
    btn.classList.remove('bg-rose-600', 'hover:bg-rose-700');
    btn.classList.add('bg-sky-600', 'hover:bg-sky-700');
  }
}

// ----------------------------------------------------
// 5. Tab 4：東亞掉速競技場 (白話改版：平均每位女性一生生幾個小孩)
// ----------------------------------------------------
function initGlobalTFR() {
  const dom = document.getElementById('chart-global-tfr');
  if (!dom) return;
  chartGlobal = echarts.init(dom);

  const tfrYears = ['2000', '2005', '2010', '2015', '2020', '2024/25'];

  const economies = [
    { name: '台灣 (焦點)', short: '台灣', color: '#e11d48', width: 4.5, type: 'solid', symbolSize: 9, z: 10, data: [1.68, 1.12, 0.90, 1.18, 0.99, 0.87], highlight: true },
    { name: '韓國',        short: '韓國', color: '#7c3aed', width: 3.5, type: 'solid', symbolSize: 7, z: 5,  data: [1.48, 1.09, 1.23, 1.24, 0.84, 0.72] },
    { name: '新加坡',      short: '新加坡', color: '#0891b2', width: 2.5, type: 'dashed', symbolSize: 6, z: 4, data: [1.60, 1.26, 1.15, 1.24, 1.10, 0.97] },
    { name: '香港',        short: '香港', color: '#d97706', width: 2.5, type: 'dashed', symbolSize: 6, z: 4, data: [1.03, 0.96, 1.13, 1.20, 0.87, 0.75] },
    { name: '日本',        short: '日本', color: '#475569', width: 3,   type: 'solid', symbolSize: 7, z: 4,  data: [1.36, 1.26, 1.39, 1.45, 1.33, 1.20] },
    { name: '中國大陸',    short: '中國大陸', color: '#dc2626', width: 2.5, type: 'solid', symbolSize: 6, z: 4, data: [1.62, 1.61, 1.63, 1.67, 1.28, 1.00] },
    { name: '美國',        short: '美國', color: '#0284c7', width: 2.8, type: 'dotted', symbolSize: 6, z: 4, data: [2.06, 2.05, 1.93, 1.84, 1.64, 1.62] },
    { name: 'OECD平均',    short: 'OECD平均', color: '#059669', width: 2.5, type: 'dotted', symbolSize: 6, z: 4, data: [1.65, 1.63, 1.74, 1.68, 1.59, 1.50] }
  ];

  const series = economies.map(ec => {
    const s = {
      name: ec.name,
      type: 'line',
      data: ec.data,
      itemStyle: { color: ec.color },
      lineStyle: { width: ec.width, type: ec.type },
      symbol: 'circle',
      symbolSize: ec.symbolSize,
      smooth: true,
      z: ec.z,
      endLabel: {
        show: true,
        distance: 10,
        formatter: params => `{dot|●} {txt|${ec.short} ${params.value}}`,
        rich: {
          dot: { color: ec.color, fontSize: ec.highlight ? 15 : 13, fontWeight: 'bold' },
          txt: {
            color: ec.highlight ? '#be123c' : '#0f172a',
            fontSize: ec.highlight ? 14 : 13,
            fontWeight: 'bold',
            backgroundColor: ec.highlight ? '#ffe4e6' : 'rgba(255,255,255,0.88)',
            borderColor: ec.highlight ? '#fb7185' : '#e2e8f0',
            borderWidth: 1,
            borderRadius: 12,
            padding: [3, 8]
          }
        }
      },
      labelLayout: {
        moveOverlap: 'shiftY'
      }
    };

    if (ec.highlight) {
      s.markLine = {
        silent: true,
        symbol: 'none',
        lineStyle: { color: '#475569', type: 'dotted', width: 2 },
        data: [
          {
            yAxis: 2.1,
            lineStyle: { color: '#059669', width: 2.5, type: 'dashed' },
            label: {
              formatter: '1 對夫妻至少要生 2 個小孩，人口才不會變少（2.1 人平衡線）',
              position: 'insideStartTop',
              color: '#065f46',
              fontSize: 13,
              fontWeight: 'bold'
            }
          },
          {
            yAxis: 1.0,
            lineStyle: { color: '#e11d48', width: 2.5, type: 'dashed' },
            label: {
              formatter: '生不到 1 個小孩（每過一代人口直接腰斬！）',
              position: 'insideStartBottom',
              color: '#be123c',
              fontSize: 13,
              fontWeight: 'bold'
            }
          }
        ]
      };
    }

    return s;
  });

  const option = {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(15, 23, 42, 0.95)',
      borderColor: '#f59e0b',
      textStyle: { color: '#f8fafc', fontSize: 14 },
      valueFormatter: val => `平均生 ${val} 個小孩`
    },
    legend: {
      data: economies.map(e => e.name),
      bottom: 0,
      textStyle: { fontSize: 13, fontWeight: 'bold', color: '#1e293b' }
    },
    grid: { left: '7%', right: '16%', top: '12%', bottom: '16%' },
    xAxis: {
      type: 'category',
      data: tfrYears,
      boundaryGap: false,
      axisLine: { lineStyle: { color: '#64748b', width: 1.5 } },
      axisLabel: { color: '#0f172a', fontSize: 14, fontWeight: 'bold' }
    },
    yAxis: {
      type: 'value',
      name: '平均每位女性生幾個小孩',
      min: 0.5,
      max: 2.3,
      nameTextStyle: { color: '#0f172a', fontSize: 14, fontWeight: 'bold' },
      axisLabel: { color: '#1e293b', fontSize: 13, fontWeight: 'bold', formatter: '{value} 個' },
      splitLine: { lineStyle: { type: 'dashed', color: '#cbd5e1' } }
    },
    series
  };

  chartGlobal.setOption(option);
}

// ----------------------------------------------------
// 啟動初始化與視窗自適應重繪
// ----------------------------------------------------
window.addEventListener('DOMContentLoaded', () => {
  animateCounters();
  initGrandCross();
  initWageDisconnect();
  initBirthDomino();
  initPopulationTornado();
  initGlobalTFR();

  window.addEventListener('resize', () => {
    if (chartGrandCross) chartGrandCross.resize();
    if (chartWage) chartWage.resize();
    if (chartBirthDomino) chartBirthDomino.resize();
    if (chartTornado) chartTornado.resize();
    if (chartGlobal) chartGlobal.resize();
  });
});
