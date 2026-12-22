import { t, translateGrade } from '../i18n/i18n.js';

/**
 * Evaluation result modal (<dialog>) & printable A4 evaluation report builder.
 * Supports customizable reportHeader via mount options (neutral open-source default).
 */
export function createEvaluationSheet(dialogEl, printRootEl, options = {}) {
  const reportHeader = options.reportHeader || 'ZDJ9 信号道岔实训考核评定表';
  const orgLabel = options.orgLabel || 'Open ZDJ9 3D Trainer · 开源信号仿真教学平台';

  const populatePrintSheet = (result, curvePngDataUrl, traineeMeta, customHeader) => {
    const activeHeader = customHeader || reportHeader;
    const isMaint = result.mode === 'maintenance';
    const modeLabel = isMaint ? '日常检修模式' : result.mode === 'exam' ? '技能考核模式' : '带徒教学模式';
    const rowsHtml = Object.values(result.breakdown)
      .map(
        (b) => `
          <tr>
            <td>${b.label}</td>
            <td style="text-align:center">${b.max}</td>
            <td style="text-align:center"><strong>${b.score}</strong></td>
          </tr>
        `
      )
      .join('');

    const traceRowsHtml = result.trace
      .map(
        (t) => `
          <tr class="${t.isRedLine ? 'prt-redline-row' : ''}">
            <td>${t.timestamp} (+${t.elapsedSec}s)</td>
            <td>${t.action}</td>
            <td>${t.detail}${t.isRedLine ? `（扣 ${t.penalty} 分）` : ''}</td>
          </tr>
        `
      )
      .join('');

    const today = new Date().toLocaleDateString('zh-CN');

    printRootEl.innerHTML = `
      <div class="prt-sheet">
        <div class="prt-org">${orgLabel}</div>
        <h1 class="prt-title">${activeHeader}</h1>

        <table class="prt-meta">
          <tr>
            <td><strong>学员姓名：</strong>${traineeMeta.name || '________'}</td>
            <td><strong>班组/班级：</strong>${traineeMeta.team || '________'}</td>
            <td><strong>考核日期：</strong>${today}</td>
          </tr>
          <tr>
            <td colspan="2"><strong>实训项目：</strong>${result.scenarioId} · ${result.scenarioTitle}</td>
            <td><strong>模式：</strong>${modeLabel}</td>
          </tr>
        </table>

        <div class="prt-score-hero">
          <div>总评得分：<span class="prt-big-score">${result.finalScore}</span> / 100</div>
          <div>评定等级：<strong>${result.grade}</strong></div>
          <div>安全红线扣分：<strong>${result.totalPenalty > 0 ? '-' + result.totalPenalty : '0'}</strong></div>
        </div>

        <h2 class="prt-h2">一、分项得分明细</h2>
        <table class="prt-table">
          <thead><tr><th>考核维度</th><th style="width:90px">满分</th><th style="width:90px">实得</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>

        ${isMaint ? '' : `
        <h2 class="prt-h2">二、动作电流波形快照（T1–T6 阶段）</h2>
        <div class="prt-curve-box">
          ${curvePngDataUrl ? `<img class="prt-curve-img" src="${curvePngDataUrl}" alt="T1-T6 动作电流波形快照" />` : '<p>（未生成波形快照）</p>'}
        </div>`}

        <h2 class="prt-h2">${isMaint ? '二' : '三'}、综合评语</h2>
        <p class="prt-comment">${result.summaryComment}</p>

        <h2 class="prt-h2">${isMaint ? '三' : '四'}、全流程操作轨迹记录</h2>
        <table class="prt-table prt-trace-table">
          <thead><tr><th style="width:140px">时间</th><th style="width:165px">动作事件</th><th>详情</th></tr></thead>
          <tbody>${traceRowsHtml}</tbody>
        </table>

        <div class="prt-signs">
          <div>学员签字：________________</div>
          <div>指导教师/考评员：________________</div>
        </div>
      </div>
    `;
  };

  const open = (result, curvePngDataUrl, customHeader = null) => {
    const traineeMeta = { name: '', team: '' };
    const breakdownHtml = Object.values(result.breakdown)
      .map(
        (b) => `
          <div class="trn-score-item">
            <span>${b.label}</span>
            <strong>${b.score} / ${b.max}</strong>
          </div>
        `
      )
      .join('');

    const redLineHtml = result.redLineEvents.length > 0
      ? `<div class="trn-eval-redline">安全红线记录：${result.redLineEvents.map((e) => `${e.detail} (-${e.penalty})`).join('；')}</div>`
      : '';

    dialogEl.innerHTML = `
      <div class="trn-eval-shell">
        <div class="trn-eval-head">
          <div>
            <div class="trn-kicker">${orgLabel}</div>
            <h2>${t('考核结算', 'Assessment')} · ${result.scenarioTitle}</h2>
          </div>
          <button type="button" class="trn-icon-btn" id="trn-eval-close" aria-label="${t('关闭', 'Close')}">✕</button>
        </div>

        <div class="trn-eval-hero">
          <div class="trn-eval-score">${result.finalScore}<small>/100</small></div>
          <div>
            <div class="trn-eval-grade">${translateGrade(result.grade)}</div>
            <div class="trn-eval-sub">${t('故障类别', 'Category')}：${result.faultClass} · ${t('操作步数', 'Steps')}：${result.trace.length}</div>
          </div>
        </div>

        <div class="trn-score-grid">${breakdownHtml}</div>
        ${redLineHtml}
        <p class="trn-eval-comment">${result.summaryComment}</p>

        <div class="trn-eval-meta-inputs">
          <input id="trn-meta-name" class="trn-input" type="text" placeholder="${t('学员姓名（用于打印评定表）', 'Trainee Name (for report)')}" />
          <input id="trn-meta-team" class="trn-input" type="text" placeholder="${t('班组 / 班级（用于打印评定表）', 'Team / Class (for report)')}" />
        </div>

        <div class="trn-eval-actions">
          <button type="button" class="trn-btn" id="trn-eval-retry">${t('重新实训', 'Retry')}</button>
          <button type="button" class="trn-btn trn-btn-primary" id="trn-eval-print">${t('打印 / 导出 PDF 评定表', 'Print / Export PDF Report')}</button>
        </div>
      </div>
    `;

    const nameInput = dialogEl.querySelector('#trn-meta-name');
    const teamInput = dialogEl.querySelector('#trn-meta-team');
    const syncPrint = () => {
      traineeMeta.name = nameInput.value.trim();
      traineeMeta.team = teamInput.value.trim();
      populatePrintSheet(result, curvePngDataUrl, traineeMeta, customHeader);
    };
    syncPrint();
    nameInput.addEventListener('input', syncPrint);
    teamInput.addEventListener('input', syncPrint);

    dialogEl.querySelector('#trn-eval-close').addEventListener('click', () => dialogEl.close());
    dialogEl.querySelector('#trn-eval-retry').addEventListener('click', () => {
      dialogEl.close();
      options.onRetry?.();
    });
    dialogEl.querySelector('#trn-eval-print').addEventListener('click', () => {
      syncPrint();
      window.print();
    });

    if (!dialogEl.open) dialogEl.showModal();
  };

  return { open, setLang: () => {} };
}
