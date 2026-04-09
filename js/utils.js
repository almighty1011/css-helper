/**
 * utils.js — 共享工具函数
 * 职责：剪贴板、Toast 通知、颜色格式转换
 */

const Utils = (() => {

  // ---- Toast 通知 ----
  let toastTimer = null;
  function showToast(msg = '已复制!') {
    let el = document.getElementById('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2000);
  }

  // ---- 复制到剪贴板 ----
  function copyToClipboard(text) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => showToast('已复制到剪贴板!'));
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('已复制到剪贴板!');
    }
  }

  // ---- 颜色工具 ----

  /** hex (#rrggbb) → { r, g, b } */
  function hexToRgb(hex) {
    const m = hex.replace('#', '').match(/.{2}/g);
    return m
      ? { r: parseInt(m[0], 16), g: parseInt(m[1], 16), b: parseInt(m[2], 16) }
      : { r: 0, g: 0, b: 0 };
  }

  /** { r, g, b } → hex */
  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  }

  /** hex + alpha (0-1) → rgba(...) 字符串 */
  function hexToRgba(hex, alpha = 1) {
    const { r, g, b } = hexToRgb(hex);
    return alpha >= 1
      ? `rgb(${r}, ${g}, ${b})`
      : `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  // ---- 代码高亮（简单 token 替换）----
  /**
   * 将 CSS 属性值字符串转换为带高亮 span 的 HTML
   * 支持: 属性名、rgb/rgba/linear-gradient 函数、颜色关键字、数值+单位
   */
  function highlightCSS(css) {
    return css
      .replace(/^(\s*)([\w-]+)(\s*:\s*)/gm, (_, sp, prop, colon) =>
        `${sp}<span class="token-prop">${prop}</span>${colon}`)
      .replace(/(rgba?|hsl|linear-gradient|radial-gradient|box-shadow|border-radius)(?=\s*\()/g,
        m => `<span class="token-func">${m}</span>`)
      .replace(/(#[0-9a-fA-F]{3,8})/g,
        m => `<span class="token-color">${m}</span>`)
      .replace(/(-?\d+\.?\d*)(px|%|deg|turn|rem|em|vh|vw)/g,
        (_, n, u) => `<span class="token-value">${n}</span><span class="token-unit">${u}</span>`);
  }

  // ---- 构建可读的 CSS 代码块 ----
  /** 生成 .selector { prop: value; } 格式 */
  function buildCSSBlock(selector, declarations) {
    const lines = declarations.map(([p, v]) => `  ${p}: ${v};`).join('\n');
    return `${selector} {\n${lines}\n}`;
  }

  // ---- 暴露公共 API ----
  return { showToast, copyToClipboard, hexToRgb, rgbToHex, hexToRgba, highlightCSS, buildCSSBlock };
})();
