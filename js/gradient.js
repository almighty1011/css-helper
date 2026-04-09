/**
 * gradient.js — 渐变生成器逻辑
 *
 * 架构：
 *   state  → 单一数据源，描述当前渐变的所有参数
 *   render → 纯函数，依据 state 计算 CSS，更新 DOM
 *   事件绑定 → 修改 state，再调用 render
 */

const GradientGenerator = (() => {

  // ===================== 状态 =====================
  let state = {
    type: 'linear',       // 'linear' | 'radial'
    angle: 135,           // linear 方向角 (deg)
    radialShape: 'ellipse',  // 'circle' | 'ellipse'
    radialSize: 'farthest-corner', // radial 大小关键字
    stops: [
      { id: 1, color: '#6c63ff', position: 0 },
      { id: 2, color: '#f093fb', position: 100 },
    ],
    _nextId: 3,
  };

  // ===================== CSS 生成 =====================

  function buildGradientCSS() {
    const sorted = [...state.stops].sort((a, b) => a.position - b.position);
    const stopsStr = sorted.map(s => `${s.color} ${s.position}%`).join(', ');

    if (state.type === 'linear') {
      return `linear-gradient(${state.angle}deg, ${stopsStr})`;
    } else {
      return `radial-gradient(${state.radialShape} ${state.radialSize} at center, ${stopsStr})`;
    }
  }

  function buildFullCSS() {
    const grad = buildGradientCSS();
    return `.element {\n  background: ${grad};\n}`;
  }

  // ===================== 渲染 =====================

  function render() {
    const gradVal = buildGradientCSS();

    // 更新预览盒子
    const preview = document.getElementById('gradient-preview');
    if (preview) preview.style.background = gradVal;

    // 更新代码输出
    const codeEl = document.getElementById('gradient-code');
    if (codeEl) codeEl.innerHTML = Utils.highlightCSS(buildFullCSS());

    // 显示/隐藏角度控件
    const angleGroup = document.getElementById('angle-group');
    const radialGroup = document.getElementById('radial-group');
    if (angleGroup) angleGroup.style.display = state.type === 'linear' ? '' : 'none';
    if (radialGroup) radialGroup.style.display = state.type === 'radial' ? '' : 'none';

    // 更新角度值显示
    const angleVal = document.getElementById('angle-value');
    if (angleVal) angleVal.textContent = state.angle + '°';

    // 更新角度范围 track 进度色
    syncRangeTrack(document.getElementById('angle-range'), state.angle, 0, 360);

    renderStops();
  }

  /** 渲染色标列表 */
  function renderStops() {
    const list = document.getElementById('stop-list');
    if (!list) return;

    list.innerHTML = '';
    state.stops.forEach((stop) => {
      const item = document.createElement('div');
      item.className = 'stop-item';
      item.dataset.id = stop.id;
      item.innerHTML = `
        <div class="color-input-wrap">
          <input type="color" value="${stop.color}" data-action="stop-color" data-id="${stop.id}">
          <input type="text" class="color-hex-input" value="${stop.color}" data-action="stop-hex" data-id="${stop.id}" maxlength="7">
        </div>
        <div style="flex:1; display:flex; align-items:center; gap:8px;">
          <input type="range" min="0" max="100" value="${stop.position}"
            data-action="stop-pos" data-id="${stop.id}" style="flex:1;">
          <span class="control-value" style="min-width:36px;">${stop.position}%</span>
        </div>
        ${state.stops.length > 2
          ? `<button class="btn btn--danger btn--sm" data-action="remove-stop" data-id="${stop.id}" title="删除">✕</button>`
          : ''}
      `;
      list.appendChild(item);
      syncRangeTrack(item.querySelector('[data-action="stop-pos"]'), stop.position, 0, 100);
    });
  }

  /** 同步 range 滑块进度背景色 */
  function syncRangeTrack(input, val, min, max) {
    if (!input) return;
    const pct = ((val - min) / (max - min)) * 100;
    input.style.background = `linear-gradient(to right, var(--color-primary) ${pct}%, var(--color-surface-2) ${pct}%)`;
  }

  // ===================== 事件处理 =====================

  function onTypeChange(e) {
    state.type = e.target.value;
    render();
  }

  function onAngleChange(e) {
    state.angle = parseInt(e.target.value);
    render();
  }

  function onRadialShapeChange(e) {
    state.radialShape = e.target.value;
    render();
  }

  function onRadialSizeChange(e) {
    state.radialSize = e.target.value;
    render();
  }

  function onStopListChange(e) {
    const { action, id } = e.target.dataset;
    if (!action) return;
    const stopId = parseInt(id);
    const stop = state.stops.find(s => s.id === stopId);
    if (!stop) return;

    if (action === 'stop-color') {
      stop.color = e.target.value;
      // 同步 hex 输入
      const hexInput = e.target.closest('.stop-item').querySelector('[data-action="stop-hex"]');
      if (hexInput) hexInput.value = e.target.value;
      render();
    } else if (action === 'stop-hex') {
      const hex = e.target.value.trim();
      if (/^#[0-9a-fA-F]{6}$/.test(hex)) {
        stop.color = hex;
        const colorInput = e.target.closest('.stop-item').querySelector('[data-action="stop-color"]');
        if (colorInput) colorInput.value = hex;
        render();
      }
    } else if (action === 'stop-pos') {
      stop.position = parseInt(e.target.value);
      const valSpan = e.target.nextElementSibling;
      if (valSpan) valSpan.textContent = stop.position + '%';
      syncRangeTrack(e.target, stop.position, 0, 100);
      render();
    } else if (action === 'remove-stop') {
      state.stops = state.stops.filter(s => s.id !== stopId);
      render();
    }
  }

  function addStop() {
    // 在现有色标中间插入一个新色标
    const last = state.stops[state.stops.length - 1] || { position: 100, color: '#ffffff' };
    const pos = Math.min(last.position + 10, 100);
    state.stops.push({ id: state._nextId++, color: '#45b7d1', position: pos });
    render();
  }

  function copyCSS() {
    Utils.copyToClipboard(buildFullCSS());
  }

  // ===================== 预设 =====================
  const PRESETS = [
    { name: '紫粉', stops: [{ id:1, color:'#6c63ff', position:0 }, { id:2, color:'#f093fb', position:100 }], angle: 135 },
    { name: '日落', stops: [{ id:1, color:'#f7971e', position:0 }, { id:2, color:'#ffd200', position:50 }, { id:3, color:'#f7971e', position:100 }], angle: 90 },
    { name: '海洋', stops: [{ id:1, color:'#2193b0', position:0 }, { id:2, color:'#6dd5ed', position:100 }], angle: 180 },
    { name: '极光', stops: [{ id:1, color:'#0f3443', position:0 }, { id:2, color:'#34e89e', position:100 }], angle: 45 },
    { name: '粉红', stops: [{ id:1, color:'#ee0979', position:0 }, { id:2, color:'#ff6a00', position:100 }], angle: 120 },
    { name: '星空', stops: [{ id:1, color:'#1a1a2e', position:0 }, { id:2, color:'#16213e', position:50 }, { id:3, color:'#0f3460', position:100 }], angle: 160 },
  ];

  function renderPresets() {
    const container = document.getElementById('preset-list');
    if (!container) return;
    PRESETS.forEach((preset, i) => {
      const stopsStr = preset.stops.map(s => `${s.color} ${s.position}%`).join(', ');
      const btn = document.createElement('button');
      btn.className = 'preset-btn';
      btn.title = preset.name;
      btn.style.cssText = `background: linear-gradient(${preset.angle}deg, ${stopsStr});`;
      btn.addEventListener('click', () => applyPreset(preset));
      container.appendChild(btn);
    });
  }

  function applyPreset(preset) {
    state.stops = preset.stops.map((s, i) => ({ ...s, id: i + 1 }));
    state._nextId = state.stops.length + 1;
    state.angle = preset.angle;
    state.type = 'linear';
    document.getElementById('gradient-type').value = 'linear';
    document.getElementById('angle-range').value = state.angle;
    render();
  }

  // ===================== 初始化 =====================
  function init() {
    // 类型选择（监听整个 radio group）
    document.querySelectorAll('input[name="grad-type"]').forEach(radio => {
      radio.addEventListener('change', e => {
        state.type = e.target.value;
        render();
      });
    });
    // 角度
    document.getElementById('angle-range')?.addEventListener('input', onAngleChange);
    // Radial
    document.getElementById('radial-shape')?.addEventListener('change', onRadialShapeChange);
    document.getElementById('radial-size')?.addEventListener('change', onRadialSizeChange);
    // 色标列表（事件委托）
    document.getElementById('stop-list')?.addEventListener('input', onStopListChange);
    document.getElementById('stop-list')?.addEventListener('click', onStopListChange);
    // 添加色标
    document.getElementById('add-stop')?.addEventListener('click', addStop);
    // 复制
    document.getElementById('copy-btn')?.addEventListener('click', copyCSS);
    // 预设
    renderPresets();
    // 初始渲染
    render();
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', GradientGenerator.init);
