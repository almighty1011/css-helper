/**
 * shadow.js — 阴影生成器逻辑
 *
 * 架构：
 *   state.layers[] → 多个 box-shadow 图层
 *   每个图层独立控制：offsetX/Y, blur, spread, color, alpha, inset
 *   render() → 聚合所有图层，生成 box-shadow CSS
 */

const ShadowGenerator = (() => {

  // ===================== 状态 =====================
  let state = {
    layers: [
      {
        id: 1,
        offsetX: 4,
        offsetY: 8,
        blur: 24,
        spread: 0,
        color: '#000000',
        alpha: 0.35,
        inset: false,
      }
    ],
    previewBg: '#ffffff',
    previewBoxColor: '#6c63ff',
    _nextId: 2,
  };

  // ===================== CSS 生成 =====================

  function layerToCSS(layer) {
    const { offsetX, offsetY, blur, spread, color, alpha, inset } = layer;
    const rgba = Utils.hexToRgba(color, alpha);
    const parts = [
      inset ? 'inset' : null,
      `${offsetX}px`,
      `${offsetY}px`,
      `${blur}px`,
      `${spread}px`,
      rgba,
    ].filter(Boolean);
    return parts.join(' ');
  }

  function buildShadowValue() {
    return state.layers.map(layerToCSS).join(',\n             ');
  }

  function buildFullCSS() {
    const val = state.layers.map(layerToCSS).join(',\n             ');
    return `.element {\n  box-shadow: ${val};\n}`;
  }

  // ===================== 渲染 =====================

  function render() {
    const shadowVal = state.layers.map(layerToCSS).join(', ');

    // 预览盒子
    const previewBox = document.getElementById('shadow-preview-box');
    if (previewBox) {
      previewBox.style.boxShadow = shadowVal;
      previewBox.style.background = state.previewBoxColor;
    }

    const previewCanvas = document.getElementById('shadow-preview-canvas');
    if (previewCanvas) previewCanvas.style.background = state.previewBg;

    // 代码输出
    const codeEl = document.getElementById('shadow-code');
    if (codeEl) codeEl.innerHTML = Utils.highlightCSS(buildFullCSS());

    // 图层列表
    renderLayers();
  }

  function renderLayers() {
    const list = document.getElementById('shadow-list');
    if (!list) return;
    list.innerHTML = '';

    state.layers.forEach((layer, index) => {
      const item = document.createElement('div');
      item.className = 'shadow-item';
      item.dataset.id = layer.id;
      item.innerHTML = `
        <div class="shadow-item__header">
          <span class="shadow-item__title">图层 ${index + 1}</span>
          <div style="display:flex;gap:6px;align-items:center;">
            <label class="toggle" title="内阴影">
              <input type="checkbox" data-action="inset" ${layer.inset ? 'checked' : ''}>
              <span class="toggle__track"><span class="toggle__thumb"></span></span>
              <span>inset</span>
            </label>
            ${state.layers.length > 1
              ? `<button class="btn btn--danger btn--sm" data-action="remove">✕</button>`
              : ''}
          </div>
        </div>
        <div class="control-group">
          ${makeSlider('offsetX', 'X 偏移', layer.offsetX, -100, 100, 'px')}
          ${makeSlider('offsetY', 'Y 偏移', layer.offsetY, -100, 100, 'px')}
          ${makeSlider('blur',    '模糊半径', layer.blur,    0,    150, 'px')}
          ${makeSlider('spread',  '扩散半径', layer.spread,  -50,  100, 'px')}
        </div>
        <div class="control-row" style="margin-top:8px;">
          <span class="control-label">颜色</span>
          <div class="color-input-wrap">
            <input type="color" value="${layer.color}" data-action="color">
            <input type="text" class="color-hex-input" value="${layer.color}" data-action="color-hex" maxlength="7">
          </div>
        </div>
        <div class="control-row" style="margin-top:4px;">
          <span class="control-label">不透明度</span>
          <div style="flex:1;display:flex;align-items:center;gap:8px;">
            <input type="range" min="0" max="1" step="0.01" value="${layer.alpha}" data-action="alpha" style="flex:1;">
            <span class="control-value">${Math.round(layer.alpha * 100)}%</span>
          </div>
        </div>
      `;

      // 绑定所有 range 进度色
      item.querySelectorAll('input[type="range"]').forEach(range => {
        const action = range.dataset.action;
        const min = parseFloat(range.min), max = parseFloat(range.max), val = parseFloat(range.value);
        syncRangeTrack(range, val, min, max);
      });

      list.appendChild(item);
    });
  }

  function makeSlider(action, label, val, min, max, unit) {
    return `
      <div class="control-row">
        <span class="control-label" style="min-width:64px;">${label}</span>
        <input type="range" min="${min}" max="${max}" value="${val}" data-action="${action}" style="flex:1;">
        <span class="control-value" data-val="${action}">${val}${unit}</span>
      </div>`;
  }

  function syncRangeTrack(input, val, min, max) {
    if (!input) return;
    const pct = ((val - min) / (max - min)) * 100;
    input.style.background = `linear-gradient(to right, var(--color-primary) ${pct}%, var(--color-surface-2) ${pct}%)`;
  }

  // ===================== 事件处理 =====================

  function onLayerChange(e) {
    const item = e.target.closest('.shadow-item');
    if (!item) return;
    const layerId = parseInt(item.dataset.id);
    const layer = state.layers.find(l => l.id === layerId);
    if (!layer) return;

    const action = e.target.dataset.action;
    if (!action) return;

    if (['offsetX','offsetY','blur','spread'].includes(action)) {
      const unit = action === 'offsetX' || action === 'offsetY' ? 'px' : 'px';
      layer[action] = parseFloat(e.target.value);
      // 更新值显示
      const valEl = item.querySelector(`[data-val="${action}"]`);
      if (valEl) valEl.textContent = layer[action] + 'px';
      syncRangeTrack(e.target, layer[action], parseFloat(e.target.min), parseFloat(e.target.max));
      render();
    } else if (action === 'alpha') {
      layer.alpha = parseFloat(e.target.value);
      const valEl = e.target.nextElementSibling;
      if (valEl) valEl.textContent = Math.round(layer.alpha * 100) + '%';
      syncRangeTrack(e.target, layer.alpha, 0, 1);
      render();
    } else if (action === 'color') {
      layer.color = e.target.value;
      const hexInput = item.querySelector('[data-action="color-hex"]');
      if (hexInput) hexInput.value = e.target.value;
      render();
    } else if (action === 'color-hex') {
      if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) {
        layer.color = e.target.value;
        const colorInput = item.querySelector('[data-action="color"]');
        if (colorInput) colorInput.value = e.target.value;
        render();
      }
    } else if (action === 'inset') {
      layer.inset = e.target.checked;
      render();
    } else if (action === 'remove') {
      state.layers = state.layers.filter(l => l.id !== layerId);
      render();
    }
  }

  function addLayer() {
    state.layers.push({
      id: state._nextId++,
      offsetX: 0, offsetY: 4, blur: 16, spread: 0,
      color: '#000000', alpha: 0.2, inset: false,
    });
    render();
  }

  function copyCSS() {
    Utils.copyToClipboard(buildFullCSS());
  }

  // ===================== 预设 =====================
  const PRESETS = [
    { name: '柔和浮起', layers: [{ id:1, offsetX:0,  offsetY:4,  blur:16, spread:0,   color:'#000000', alpha:0.15, inset:false }] },
    { name: '深度卡片', layers: [{ id:1, offsetX:0,  offsetY:8,  blur:32, spread:-4,  color:'#000000', alpha:0.3,  inset:false }] },
    { name: '霓虹紫光', layers: [{ id:1, offsetX:0,  offsetY:0,  blur:20, spread:2,   color:'#6c63ff', alpha:0.7,  inset:false }] },
    { name: '内嵌凹槽', layers: [{ id:1, offsetX:3,  offsetY:3,  blur:6,  spread:0,   color:'#000000', alpha:0.2,  inset:true  },
                                   { id:2, offsetX:-3, offsetY:-3, blur:6,  spread:0,   color:'#ffffff', alpha:0.1,  inset:true  }] },
    { name: '多层叠加', layers: [{ id:1, offsetX:0,  offsetY:2,  blur:4,  spread:0,   color:'#000000', alpha:0.1,  inset:false },
                                   { id:2, offsetX:0,  offsetY:8,  blur:16, spread:-2,  color:'#000000', alpha:0.15, inset:false },
                                   { id:3, offsetX:0,  offsetY:20, blur:40, spread:-4,  color:'#000000', alpha:0.1,  inset:false }] },
  ];

  function renderPresets() {
    const container = document.getElementById('shadow-presets');
    if (!container) return;
    PRESETS.forEach(preset => {
      const btn = document.createElement('button');
      btn.className = 'btn btn--ghost btn--sm';
      btn.textContent = preset.name;
      btn.addEventListener('click', () => {
        state.layers = preset.layers.map((l, i) => ({ ...l, id: i + 1 }));
        state._nextId = state.layers.length + 1;
        render();
      });
      container.appendChild(btn);
    });
  }

  // ===================== 初始化 =====================
  function init() {
    document.getElementById('shadow-list')?.addEventListener('input', onLayerChange);
    document.getElementById('shadow-list')?.addEventListener('click', onLayerChange);
    document.getElementById('add-layer')?.addEventListener('click', addLayer);
    document.getElementById('copy-btn')?.addEventListener('click', copyCSS);

    // 预览区背景色
    document.getElementById('preview-bg-color')?.addEventListener('input', e => {
      state.previewBg = e.target.value;
      render();
    });
    document.getElementById('preview-box-color')?.addEventListener('input', e => {
      state.previewBoxColor = e.target.value;
      render();
    });

    renderPresets();
    render();
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', ShadowGenerator.init);
