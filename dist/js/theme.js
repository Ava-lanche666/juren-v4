import { colorsFromWallpaper } from './wallpaper-colors.js?v=62';
import { normalizePhoto } from './question-image.js?v=55';

/* 界面风格是设备偏好；不写进加密学习数据，也不需要登录即可更换。 */
export const THEMES = [
  { id: 'warm', name: '暖米黄', detail: '柔和纸感，适合日常阅读' },
  { id: 'sky', name: '清爽蓝', detail: '明亮清晰，适合整理计划' },
  { id: 'forest', name: '森林绿', detail: '自然平静，适合长时间学习' },
  { id: 'night', name: '深夜蓝', detail: '低亮度界面，适合夜间使用' },
  { id: 'aurora', name: '极光玻璃', detail: '轻盈的雾紫色与通透层次' },
  { id: 'graphite', name: '石墨黑', detail: '沉稳深灰，精细的薄荷色点缀' },
  { id: 'revolution', name: '东方红', detail: '镰刀锤子、红色版画与继续向前的力量' },
  { id: 'custom', name: '自定义', detail: '上传背景，并从图片自动提取界面配色' },
  { id: 'plum', name: '梅', detail: '飞雪红梅、暖色纸面与冬日的静心' },
];

const KEY = 'juren.ui.theme';
const WALLPAPER_KEY = 'juren.ui.customWallpaper';
const WALL_MODE_KEY = 'juren.ui.wallMode';
const WALL_OPACITY_KEY = 'juren.ui.wallMask';
function readWallOption(key) { try { return localStorage.getItem(key); } catch { return null; } }
function wallpaperMode() {
  const mode = readWallOption(WALL_MODE_KEY);
  return ['light','dark'].includes(mode) ? mode : 'auto';
}
function wallpaperOpacity() {
  const saved = readWallOption(WALL_OPACITY_KEY);
  return saved != null ? Math.max(15, Math.min(85, Number(saved) || 45)) : 45;
}
const FONT_KEY = 'juren.ui.fontSize';
const FRACTURE_KEY = 'juren.ui.glassFracture';
const FRACTURE_OPTIONS = [
  { id: 'off', name: '关闭', detail: '保持完整的液态玻璃' },
  { id: 'hairline', name: '细裂', detail: '柔和细密的釉纹' },
  { id: 'ice', name: '冰裂', detail: '宽阔的冰面切口' },
  { id: 'crystal', name: '开片', detail: '斜切的碎晶与细棱' },
  { id: 'star', name: '星裂', detail: '偏心放射的碎片' },
];
const COLORS = { warm: '#f4eedf', sky: '#eaf3fa', forest: '#e9f2e8', night: '#05091b', aurora: '#eeeaf7', graphite: '#0b0e11', revolution: '#f6ece3', plum: '#f6eee6', custom: '#e9eef3' };
const DARK_THEMES = new Set(['night', 'graphite']);
const valid = (id) => THEMES.some((theme) => theme.id === id);

export function currentTheme() {
  return valid(document.documentElement.dataset.theme) ? document.documentElement.dataset.theme : 'warm';
}

let appliedImage, activePalette;
function applyPalette(colors) {
  const root = document.documentElement;
  const mode = wallpaperMode(), opacity = wallpaperOpacity();
  const dark = mode === 'dark' || (mode === 'auto' && (colors?.light ?? 60) < 40);
  root.dataset.wallTone = dark ? 'dark' : 'light';
  if (currentTheme() === 'custom') {
    root.style.colorScheme = dark ? 'dark' : 'light';
    const warm = document.getElementById('warmStyles');
    if (warm) { warm.disabled = dark; if (warm.sheet) warm.sheet.disabled = dark; }
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', dark ? 'dark' : 'light');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#131923' : COLORS.custom);
  }
  document.querySelectorAll('[data-wallpaper-mode]').forEach(el => { el.value = mode; });
  document.querySelectorAll('[data-wallpaper-mask]').forEach(el => { el.value = opacity; });
  document.querySelectorAll('[data-wallpaper-value]').forEach(el => { el.textContent = opacity + '%'; });
  for (const [key,value] of [
    ['--wall-h',colors?.hue ?? 215],
    ['--wall-s',(colors?.saturation ?? 26)+'%'],
    ['--wall-tint',((colors?.light ?? 60) < 45 ? 92 : 96)+'%'],
    ['--wall-opacity',opacity/100],
  ]) root.style.setProperty(key,String(value));
}
function applyWallpaper() {
  let wallpaper = '';
  try { wallpaper = localStorage.getItem(WALLPAPER_KEY) || ''; } catch { /* optional storage */ }
  const image = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(wallpaper) ? wallpaper : '';
  document.documentElement.toggleAttribute('data-wall-image',Boolean(image));
  document.documentElement.style.setProperty('--custom-wallpaper', image ? 'url("' + image + '")' : 'none');
  for (const button of document.querySelectorAll('[data-wallpaper-remove]')) button.disabled = !image;
  if (appliedImage === image) { applyPalette(activePalette); return; }
  appliedImage = image;
  activePalette = undefined;
  applyPalette(activePalette);
  if (image) colorsFromWallpaper(image).then(colors => {
    if (appliedImage === image) { activePalette = colors; applyPalette(colors); }
  }).catch(() => {});
}

function applyTheme(id) {
  const theme = valid(id) ? id : 'warm';
  document.documentElement.dataset.theme = theme;
  applyWallpaper();
  const warm = document.getElementById('warmStyles');
  if (warm) {
    warm.disabled = DARK_THEMES.has(theme);
    if (warm.sheet) warm.sheet.disabled = DARK_THEMES.has(theme);
  }
  document.documentElement.style.colorScheme = DARK_THEMES.has(theme) ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLORS[theme]);
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', DARK_THEMES.has(theme) ? 'dark' : 'light');
  if (theme === 'custom') applyPalette(activePalette);
  document.querySelectorAll('[data-theme-choice]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.themeChoice === theme));
  });
}

export function setTheme(id) {
  if (!valid(id)) return;
  applyTheme(id);
  try { localStorage.setItem(KEY, id); } catch (_) { /* 无存储权限时仍可本次预览 */ }
}

export function initTheme() {
  let initial = currentTheme();
  try { initial = localStorage.getItem(KEY) || initial; } catch { /* optional storage */ }
  applyTheme(initial);
  try { if (localStorage.getItem(KEY) === 'mono') localStorage.setItem(KEY, 'warm'); } catch (_) { /* 本次仍使用暖米黄 */ }
  try { applyFontSize(Number(localStorage.getItem(FONT_KEY)) || 100); } catch (_) { applyFontSize(100); }
  try { applyGlassFracture(localStorage.getItem(FRACTURE_KEY)); } catch (_) { applyGlassFracture('off'); }
  let wallpaperRequest = 0;
  document.addEventListener('click', (event) => {
    const scale=event.target.closest('[data-size-choice]');
    if(scale)setFontSize(Number(scale.dataset.sizeChoice));
    const button = event.target.closest('[data-theme-choice]');
    if (button) {
      setTheme(button.dataset.themeChoice);
      const details=button.closest('.theme-picker')?.querySelector('.wallpaper-details');
      if(details)details.open=button.dataset.themeChoice==='custom';
    }
    const fractureButton = event.target.closest('[data-fracture-choice]');
    if (fractureButton) setGlassFracture(fractureButton.dataset.fractureChoice);
    if (event.target.closest('[data-wallpaper-remove]')) {
      wallpaperRequest++;
      const status = document.querySelector('[data-wallpaper-status]');
      try {
        localStorage.removeItem(WALLPAPER_KEY);
        applyWallpaper();
        if (status) status.textContent = '已恢复自定义主题的默认背景。';
      } catch { if (status) status.textContent = '浏览器存储不可用，无法移除背景。'; }
    }
  });
  window.addEventListener('storage', (event) => {
    if (event.key === KEY) applyTheme(event.newValue);
    if (event.key === WALLPAPER_KEY) applyWallpaper();
    if (event.key === WALL_MODE_KEY || event.key === WALL_OPACITY_KEY) applyPalette(activePalette);
    if (event.key === FONT_KEY) applyFontSize(Number(event.newValue) || 100);
    if (event.key === FRACTURE_KEY) applyGlassFracture(event.newValue);
  });
  document.addEventListener('change', async event => {
    if (event.target.matches('[data-wallpaper-mode]')) {
      try { localStorage.setItem(WALL_MODE_KEY, event.target.value); } catch { return; }
      setTheme('custom');
      return;
    }
    if (!event.target.matches('[data-wallpaper-input]')) return;
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    const request = ++wallpaperRequest;
    const status = document.querySelector('[data-wallpaper-status]');
    input.value = '';
    if (status) status.textContent = '正在处理图片…';
    try {
      const photo = await normalizePhoto(file);
      if (request !== wallpaperRequest) return;
      localStorage.setItem(WALLPAPER_KEY, photo);
      setTheme('custom');
      if (status) status.textContent = '已应用背景和自动配色，图片保存在本机。';
    } catch {
      if (request === wallpaperRequest && status) status.textContent = '无法保存图片，请换一张较小的 JPG、PNG 或 WebP。';
    }
  });
  document.addEventListener('input', (event) => {
    if (event.target.matches('[data-wallpaper-mask]')) {
      try { localStorage.setItem(WALL_OPACITY_KEY, event.target.value); } catch { return; }
      if (currentTheme() !== 'custom') setTheme('custom'); else applyPalette(activePalette);
    }
    if (event.target?.dataset?.fontSizeInput !== undefined) setFontSize(Number(event.target.value));
  });
}

function applyGlassFracture(id) {
  const effect = FRACTURE_OPTIONS.some((option) => option.id === id) ? id : 'off';
  document.documentElement.dataset.glassFracture = effect;
  document.querySelectorAll('.glaze-controls input,[data-glaze-reset]').forEach(el=>el.disabled=effect==='off');
  document.querySelectorAll('[data-fracture-choice]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.fractureChoice === effect));
  });
}

export function setGlassFracture(id) {
  if (!FRACTURE_OPTIONS.some((option) => option.id === id)) return;
  applyGlassFracture(id);
  try { localStorage.setItem(FRACTURE_KEY, id); } catch (_) { /* 本次仍可预览 */ }
}

export function glassFracturePickerHTML() {
  const selected = document.documentElement.dataset.glassFracture || 'off';
  return `<div class="fracture-control" role="group" aria-label="玻璃开片效果">
    <div class="fracture-heading"><b>玻璃开片效果</b><small>选择纹理后，调节边缘的折射和疏密。正文保持清晰。</small></div>
    <div class="fracture-options">
      ${FRACTURE_OPTIONS.map((option) => `<button class="fracture-option" type="button" data-fracture-choice="${option.id}" aria-pressed="${selected === option.id}" title="${option.detail}"><span class="fracture-sample fracture-sample--${option.id}" aria-hidden="true"></span><span class="fracture-label"><b>${option.name}</b><small>${option.detail}</small></span></button>`).join('')}
    </div>
  </div>`;
}

function applyFontSize(value) {
  const size = Number.isFinite(value) ? Math.min(160, Math.max(90, Math.round(value / 5) * 5)) : 100;
  document.documentElement.style.setProperty('--user-font-scale', String(size / 100));
  document.documentElement.dataset.fontSize = String(size);
  document.querySelectorAll('[data-size-choice]').forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.sizeChoice)===size));
  document.querySelectorAll('[data-font-size-input]').forEach(el=>el.value=size);
  document.querySelectorAll('[data-font-size-output]').forEach((el) => { el.textContent = `${size}%`; });
  return size;
}

export function setFontSize(value) {
  const size = applyFontSize(value);
  try { localStorage.setItem(FONT_KEY, String(size)); } catch (_) { /* 本次预览仍有效 */ }
}

export function fontSizeControlHTML() {
  const size = Number(document.documentElement.dataset.fontSize) || 100;
  return `<div class="font-size-control">
    <div><b>字体大小</b><small>试读这行字，找到舒适的大小。</small></div>
    <div class="size-choices">${[[100,'标准'],[115,'舒适'],[130,'大字']].map(([n,t])=>`<button type="button" data-size-choice="${n}" aria-pressed="${n===size}">${t}</button>`).join('')}</div>
    <label><span>小</span><input type="range" min="90" max="160" step="5" value="${size}" data-font-size-input aria-label="字体大小"><span>大</span><output data-font-size-output>${size}%</output></label>
  </div>`;
}

export function themePickerHTML() {
  return `<div class="theme-picker" role="group" aria-label="选择界面风格">
    <div class="theme-options theme-options--large">
      ${THEMES.map((theme) => `<button class="theme-option" type="button" data-theme-choice="${theme.id}" aria-pressed="${currentTheme() === theme.id}">
        <span class="theme-preview theme-preview--${theme.id}" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="theme-option-copy"><b>${theme.name}</b><small>${theme.detail}</small></span>
        <span class="theme-check" aria-hidden="true">✓</span>
      </button>`).join('')}
    </div>
    <details class="wallpaper-details" ${currentTheme()==='custom'?'open':''}><summary>自定义壁纸与明暗</summary><div class="wallpaper-control">
      <label class="field"><span>上传自定义背景</span><input type="file" data-wallpaper-input accept="image/jpeg,image/png,image/webp,image/heic"></label>
      <label class="field"><span>背景明暗</span><select data-wallpaper-mode>
        ${[['auto','跟随图片'],['light','浅色'],['dark','深色']].map(([id,label]) => `<option value="${id}" ${id === wallpaperMode() ? 'selected' : ''}>${label}</option>`).join('')}
      </select></label>
      <label class="field"><span>背景遮罩强度 <b data-wallpaper-value>${wallpaperOpacity()}%</b></span>
        <input type="range" min="15" max="85" step="5" value="${wallpaperOpacity()}" data-wallpaper-mask>
      </label>
      <button type="button" data-wallpaper-remove ${appliedImage?'':'disabled'} class="btn btn--soft">恢复默认背景</button>
      <p data-wallpaper-status role="status"></p>
    </div></details>
  </div>`;
}
