import { mountZdj9Trainer } from './core/mountZdj9Trainer.js';

const rootEl = document.getElementById('app');
const initialId = new URLSearchParams(window.location.search).get('scenario') || undefined;

const api = mountZdj9Trainer(rootEl, {
  title: 'Open ZDJ9 3D Trainer',
  subtitle: '电动转辙机三维拆解 · T1–T6 动作电流曲线联动 · 排故实训与考核',
  orgLabel: 'Open ZDJ9 3D Trainer · 开源信号仿真教学平台',
  reportHeader: 'ZDJ9 信号道岔排故实训考核评定表',
  initialScenarioId: initialId
});

window.__OPEN_ZDJ9_TRAINER__ = api;
