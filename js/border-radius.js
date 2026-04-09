/**
 * border-radius.js — 边框圆角生成器逻辑
 *
 * 架构：
 *   state.corners[] → 四个角各自的水平/垂直半径
 *   state.unit      → 'px' | '%'
 *   state.lock      → true 时四角联动
 *   render()        → 生成 border-radius CSS，更新预览和代码
 */

const BorderRadiusGenerator = (() => {

  // ===================== 状态 =====================
  let state = {
    // 顺序: top-left, top-right, bottom-right, bottom-left
    corners: [
      { id: 'tl', label: '左上角', x: 16, y: 16 },
      { id: 'tr', label: '右上角', x: 16, y: 16 },
      { id: 'br', label: '右下角', x: 16, y: 16 },
      { id: 'bl', label: '左下角', x: 16, y: 16 },
    ],
    unit: 'px',
    lock: true,         // 锁定四角
    elliptical: false,  // 是否允许 X/Y 不同
  };

  const MAX = { px: 200, '%': 50 };

  // ===================== CSS 生成 =====================

  function buildValue(corner) {
    const { x, y } = corner;
    const u = state.unit;
    return state.elliptical && x !== y ? `${x}${u} / ${y}${u}` : `${x}${u}`;
  }

  function buildBorderRadius() {
    const [tl, tr, br, bl] = state.corners;
    if (state.elliptical) {
      // border-radius: Xtl Xtr Xbr Xbl / Ytl Ytr Ybr Ybl
      const xs = [tl, tr, br, bl].map(c => `${c.x}${state.unit}`).join(' ');
      const ys = [tl, tr, br, bl].map(c => `${c.y}${state.unit}`).join(' ');
      return `${xs} / ${ys}`;
    } else {
      const vals = [tl, tr, br, bl].map(c => `${c.x}${state.unit}`);
      // 简化：如果四角相同，输出单值
      const unique = [...new Set(vals)];
      if (unique.length === 1) return unique[0];
      return vals.join(' ');
    }
  }

  function buildFullCSS() {
    return `.element {\n  border-radius: ${buildBorderRadius()};\n}`;
  }

  // ===================== 渲染 =====================

  function render() {
    const radVal = buildBorderRadius();

    // 预览盒子
    const previewBox = document.getElementById('radius-preview-box');
    if (previewBox) previewBox.style.borderRadius = radVal;

    // 代码输出
    const codeEl = document.getElementById('radius-code');
    if (codeEl) codeEl.innerHTML = Utils.highlightCSS(buildFullCSS());

    // 更新各角控件
    state.corners.forEach(corner => {
      const xInput = document.querySelector(`[data-corner="${corner.id}"][data-axis="x"]`);
      const yInput = document.querySelector(`[data-corner="${corner.id}"][data-axis="y"]`);
      const xVal   = document.querySelector(`[data-corner-val="${corner.id}-x"]`);
      const yVal   = document.querySelector(`[data-corner-val="${corner.id}-y"]`);
      if (xInput) { xInput.value = corner.x; syncRangeTrack(xInput, corner.x); }
      if (yInput) { yInput.value = corner.y; syncRangeTrack(yInput, corner.y); }
      if (xVal)   xVal.textContent = corner.x + state.unit;
      if (yVal)   yVal.textContent = corner.y + state.unit;

      // 椭圆轴 Y 行显隐
      const yRow = document.querySelector(`[data-yrow="${corner.id}"]`);
      if (yRow) yRow.style.display = state.elliptical ? '' : 'none';
    });

    // 可视化圆角指示器
    renderRadiusVisual();
  }

  function syncRangeTrack(input, val) {
    if (!input) return;
    const max = MAX[state.unit] || 200;
    const pct = (val / max) * 100;
    input.style.background = `linear-gradient(to right, var(--color-primary) ${pct}%, var(--color-surface-2) ${pct}%)`;
  }

  /** 在 SVG 上绘制圆角形状预览 */
  function renderRadiusVisual() {
    const svg = document.getElementById('radius-svg');
    if (!svg) return;
    const W = 200, H = 140;
    const [tl, tr, br, bl] = state.corners;

    // 将半径转为 px (如果单位是 % 则按 W/H 换算)
    const toPx = (v, dim) => state.unit === '%' ? v / 100 * dim : Math.min(v, dim / 2);
    const rtl = Math.min(toPx(tl.x, W), toPx(tl.y, H));
    const rtr = Math.min(toPx(tr.x, W), toPx(tr.y, H));
    const rbr = Math.min(toPx(br.x, W), toPx(br.y, H));
    const rbl = Math.min(toPx(bl.x, W), toPx(bl.y, H));

    const d = [
      `M ${rtl} 0`,
      `L ${W - rtr} 0`,
      `Q ${W} 0 ${W} ${rtr}`,
      `L ${W} ${H - rbr}`,
      `Q ${W} ${H} ${W - rbr} ${H}`,
      `L ${rbl} ${H}`,
      `Q 0 ${H} 0 ${H - rbl}`,
      `L 0 ${rtl}`,
      `Q 0 0 ${rtl} 0`,
      'Z',
    ].join(' ');

    svg.innerHTML = `
      <defs>
        <linearGradient id="svgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#6c63ff"/>
          <stop offset="100%" stop-color="#f093fb"/>
        </linearGradient>
      </defs>
      <path d="${d}" fill="url(#svgGrad)" opacity="0.9"/>
    `;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  }

  // ===================== 事件处理 =====================

  function setCornerValue(cornerId, axis, value) {
    const corner = state.corners.find(c => c.id === cornerId);
    if (!corner) return;
    const max = MAX[state.unit] || 200;
    const clamped = Math.max(0, Math.min(max, value));

    if (state.lock && !state.elliptical) {
      // 联动四角
      state.corners.forEach(c => { c.x = clamped; c.y = clamped; });
    } else if (state.lock && state.elliptical) {
      state.corners.forEach(c => { c[axis] = clamped; });
    } else {
      corner[axis] = clamped;
      if (!state.elliptical) corner.y = corner.x;
    }
    render();
  }

  function onControlsChange(e) {
    const cornerId = e.target.dataset.corner;
    const axis = e.target.dataset.axis || 'x';
    if (!cornerId) return;
    setCornerValue(cornerId, axis, parseFloat(e.target.value));
  }

  function onUnitChange(e) {
    const newUnit = e.target.value;
    // 换算现有值
    if (newUnit !== state.unit) {
      const factor = newUnit === '%' ? 1 / 4 : 4; // 粗略换算
      state.corners.forEach(c => {
        c.x = Math.round(Math.min(c.x * factor, MAX[newUnit]));
        c.y = Math.round(Math.min(c.y * factor, MAX[newUnit]));
      });
      state.unit = newUnit;
      // 更新所有 range 的 max
      document.querySelectorAll('input[type="range"][data-corner]').forEach(r => {
        r.max = MAX[newUnit];
      });
    }
    render();
  }

  function onLockChange(e) {
    state.lock = e.target.checked;
  }

  function onEllipticalChange(e) {
    state.elliptical = e.target.checked;
    render();
  }

  // ===================== 预设 =====================
  const PRESETS = [
    { name: '直角',   corners: [0,0,0,0] },
    { name: '小圆角', corners: [4,4,4,4] },
    { name: '中圆角', corners: [12,12,12,12] },
    { name: '大圆角', corners: [24,24,24,24] },
    { name: '胶囊',   corners: [9999,9999,9999,9999] },
    { name: '叶形',   corners: [0,50,0,50] },
    { name: '不对称', corners: [48,8,48,8] },
    { name: '斜切',   corners: [0,16,0,16] },
  ];

  function renderPresets() {
    const container = document.getElementById('radius-presets');
    if (!container) return;
    PRESETS.forEach(preset => {
      const btn = document.createElement('button');
      btn.className = 'btn btn--ghost btn--sm preset-shape-btn';

      // 小预览
      const maxR = Math.max(...preset.corners);
      const scale = maxR > 100 ? 50 : maxR;
      btn.style.setProperty('--r-tl', Math.min(preset.corners[0], 50) + 'px');
      btn.style.setProperty('--r-tr', Math.min(preset.corners[1], 50) + 'px');
      btn.style.setProperty('--r-br', Math.min(preset.corners[2], 50) + 'px');
      btn.style.setProperty('--r-bl', Math.min(preset.corners[3], 50) + 'px');
      btn.innerHTML = `<span class="preset-shape"></span><span>${preset.name}</span>`;

      btn.addEventListener('click', () => {
        const max = MAX[state.unit];
        state.corners.forEach((c, i) => {
          c.x = Math.min(preset.corners[i], max);
          c.y = Math.min(preset.corners[i], max);
        });
        state.lock = false;
        const lockCb = document.getElementById('lock-corners');
        if (lockCb) lockCb.checked = false;
        render();
      });
      container.appendChild(btn);
    });
  }

  // ===================== 初始化 =====================
  function init() {
    const controlsContainer = document.getElementById('radius-controls');
    controlsContainer?.addEventListener('input', onControlsChange);

    document.getElementById('unit-select')?.addEventListener('change', onUnitChange);
    document.getElementById('lock-corners')?.addEventListener('change', onLockChange);
    document.getElementById('elliptical-toggle')?.addEventListener('change', onEllipticalChange);
    document.getElementById('copy-btn')?.addEventListener('click', () => Utils.copyToClipboard(buildFullCSS()));

    renderPresets();
    render();
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', BorderRadiusGenerator.init);
