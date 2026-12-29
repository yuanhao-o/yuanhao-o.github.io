/* 播报文本展开/还原：点击输入框自动展开，点击外部自动还原，按钮也可切换，动画样式见 tts-expand.css */
const TtsExpand = {
  isExpanded: false,
  initialTop: 0,
  initialHeight: 0,
  wrap: null,
  container: null,
  cardBody: null,
  btn: null,
  textarea: null,
  tipText: '',
  svgExpand: '<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M22 42H6V26" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 6H42V22" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  svgCollapse: '<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M44 20H28V4" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 28H20V44" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',

  init() {
    if (this._inited) return;
    this._inited = true;
    this.wrap = $('ttsTextWrap');
    this.container = $('ttsTextContainer');
    this.cardBody = document.querySelector('.tts-card .card-body');
    this.btn = $('btnTtsExpand');
    this.textarea = $('ttsText');
    if (!this.wrap || !this.btn || !this.textarea) return;

    // 悬浮不显示任何 tooltip / toast
    this.btn.removeAttribute('data-tip');
    this.tipText = this.textarea.getAttribute('data-tip') || '';

    this.btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.isExpanded) this.collapse();
      else this.expand();
    });
    // 点击（聚焦）输入框时自动展开
    const openOnInput = () => {
      if (!this.isExpanded) this.expand();
    };
    this.textarea.addEventListener('focus', openOnInput);
    document.addEventListener('click', (e) => {
      if (this.isExpanded && !this.wrap.contains(e.target) && !this.btn.contains(e.target)) {
        this.collapse();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isExpanded) this.collapse();
    });
  },

  expand() {
    if (this.isExpanded) return;
    this.isExpanded = true;
    // 展开状态下不显示输入框的悬浮提示
    this.textarea.removeAttribute('data-tip');
    try {
      if (typeof Tooltip !== 'undefined' && Tooltip) {
        clearTimeout(Tooltip.showTimer);
        Tooltip.currentTarget = null;
        if (typeof Tooltip.hide === 'function') Tooltip.hide(true);
      }
    } catch (e) {}
    const tipEl = document.getElementById('globalTooltip');
    if (tipEl) tipEl.classList.remove('show');
    const wrapRect = this.wrap.getBoundingClientRect();
    const containerRect = this.container.getBoundingClientRect();
    const cardRect = this.cardBody.getBoundingClientRect();
    this.initialTop = wrapRect.top - containerRect.top;
    this.initialHeight = wrapRect.height;

    const cs = window.getComputedStyle(this.cardBody);
    const padTop = parseFloat(cs.paddingTop) || 12;
    const padBottom = parseFloat(cs.paddingBottom) || 12;

    this.container.style.height = this.initialHeight + 'px';
    this.wrap.style.position = 'absolute';
    this.wrap.style.top = this.initialTop + 'px';
    this.wrap.style.left = '0px';
    this.wrap.style.width = '100%';
    this.wrap.style.height = this.initialHeight + 'px';
    void this.wrap.offsetWidth;

    const top = cardRect.top + padTop - containerRect.top;
    const height = cardRect.height - padTop - padBottom;
    this.wrap.classList.add('expanded');
    this.wrap.style.top = top + 'px';
    this.wrap.style.height = height + 'px';
    this.btn.innerHTML = this.svgCollapse;
    setTimeout(() => this.textarea.focus(), 50);
  },

  collapse() {
    if (!this.isExpanded) return;
    this.isExpanded = false;
    this.wrap.classList.remove('expanded');
    this.wrap.style.top = this.initialTop + 'px';
    this.wrap.style.height = this.initialHeight + 'px';
    setTimeout(() => {
      if (this.isExpanded) return;
      this.wrap.style.position = '';
      this.wrap.style.top = '';
      this.wrap.style.left = '';
      this.wrap.style.width = '';
      this.wrap.style.height = '';
      this.container.style.height = '';
    }, 300);
    this.btn.innerHTML = this.svgExpand;
    this.textarea.blur();
    if (this.tipText && !this.textarea.hasAttribute('data-tip')) {
      this.textarea.setAttribute('data-tip', this.tipText);
    }
  }
};

window.addEventListener('DOMContentLoaded', () => TtsExpand.init());
window.addEventListener('DOMContentLoaded', () => InfoTip.init());
window.addEventListener('beforeunload', () => {
  Scheduler.stop();
  TTS.stop();
});
