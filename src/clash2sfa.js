import { renderSVG } from 'uqr';
import './styles/tokens.css';
import './styles/clash2sfa.css';
import { THEME_KEY, isLightTheme } from './constants.js';

const toast = document.getElementById('toast');
let timer;

function showToast(text) {
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(timer);
  timer = setTimeout(() => toast.classList.remove('show'), 1400);
}

document.getElementById('theme-toggle').addEventListener('click', () => {
  const next = isLightTheme() ? 'dark' : 'light';
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // ignore storage errors
  }
});

const c2sInput = document.getElementById('c2s-url');
const c2sTs = document.getElementById('c2s-ts');
const c2sRefresh = document.getElementById('c2s-refresh');
const c2sScheme = document.getElementById('c2s-scheme');
const c2sName = document.getElementById('c2s-name');
const c2sOut = document.getElementById('c2s-out');
const c2sCopy = document.getElementById('c2s-copy');
const c2sQrBtn = document.getElementById('c2s-qr-btn');
const c2sQrBox = document.getElementById('c2s-qr-box');
const c2sQrSvg = document.getElementById('c2s-qr-svg');
const c2sQrTitle = document.getElementById('c2s-qr-title');
const c2sQrInfo = document.getElementById('c2s-qr-info');
const c2sOpen = document.getElementById('c2s-open');

const c2sBase = `${window.location.origin}/tools/clash2sfa`;
let currentSfaUrl = '';
let currentRawParsed = null;
let qrVisible = false;

function suggestProfileName(parsed) {
  const seg = parsed.pathname.split('/').filter(Boolean).pop() || '';
  const clean = seg.replace(/\.(yaml|yml|json|txt)$/i, '');
  return clean || parsed.hostname;
}

function renderQr() {
  if (!qrVisible || !currentSfaUrl || !currentRawParsed) {
    c2sQrBox.classList.remove('show');
    c2sQrSvg.innerHTML = '';
    return;
  }
  const useScheme = c2sScheme.checked;
  const profileName = c2sName.value.trim() || suggestProfileName(currentRawParsed);
  const payload = useScheme
    ? `sing-box://import-remote-profile?url=${encodeURIComponent(currentSfaUrl)}#${encodeURIComponent(profileName)}`
    : currentSfaUrl;

  try {
    c2sQrSvg.innerHTML = renderSVG(payload, { ecc: 'M', border: 0 });
    c2sQrTitle.textContent = useScheme ? 'SFA 一键导入码（sing-box://）' : '纯 HTTPS 订阅链接';
    c2sQrInfo.textContent = `${useScheme ? `配置名：${profileName} · ` : ''}长度：${payload.length} 字符 · 本地打包零 CDN`;
    c2sQrBox.classList.add('show');
  } catch {
    c2sQrBox.classList.remove('show');
    showToast('二维码生成失败（请检查链接长度）');
  }
}

function updateC2S() {
  const raw = c2sInput.value.trim();
  let parsed = null;
  let valid = false;
  try {
    parsed = new URL(raw);
    valid = parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    valid = false;
  }
  if (!valid) {
    currentSfaUrl = '';
    currentRawParsed = null;
    c2sOut.textContent = '粘贴 http:// 或 https:// 链接后自动生成编码地址';
    c2sOut.classList.add('empty');
    c2sCopy.disabled = true;
    c2sQrBtn.disabled = true;
    c2sOpen.classList.add('disabled');
    c2sOpen.setAttribute('href', '#');
    renderQr();
    return;
  }
  let out = `${c2sBase}?url=${encodeURIComponent(raw)}`;
  if (!c2sTs.checked) out += '&ts=0';
  if (c2sRefresh.checked) out += '&refresh=1';
  currentSfaUrl = out;
  currentRawParsed = parsed;
  c2sOut.textContent = out;
  c2sOut.classList.remove('empty');
  c2sCopy.disabled = false;
  c2sQrBtn.disabled = false;
  c2sOpen.classList.remove('disabled');
  c2sOpen.setAttribute('href', out);
  renderQr();
}

c2sInput.addEventListener('input', updateC2S);
c2sTs.addEventListener('change', updateC2S);
c2sRefresh.addEventListener('change', updateC2S);
c2sScheme.addEventListener('change', renderQr);
c2sName.addEventListener('input', renderQr);

c2sQrBtn.addEventListener('click', () => {
  if (!currentSfaUrl) return;
  qrVisible = !qrVisible;
  c2sQrBtn.textContent = qrVisible ? '隐藏二维码' : '生成二维码';
  renderQr();
});

c2sCopy.addEventListener('click', async () => {
  if (!currentSfaUrl) return;
  try {
    await navigator.clipboard.writeText(currentSfaUrl);
    showToast('已复制 SFA 订阅链接');
  } catch {
    showToast('复制失败，请手动选中上方链接');
  }
});
