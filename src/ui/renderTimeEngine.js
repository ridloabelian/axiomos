import { formatMinutesToClock } from '../core/engine.js';
import { escapeHtml } from '../core/io.js';

const CATEGORY_LABELS = {
  DEEP_TECH: { label: 'Deep Engineering', cls: 'badge-info' },
  CRITICAL_DECISION: { label: 'Keputusan Kritis', cls: 'badge-warn' },
  OPS_SYNC: { label: 'Sinkronisasi Ops', cls: 'badge-secondary' },
  RECOVERY: { label: 'Pemulihan / Istirahat', cls: 'badge-ok' }
};

/**
 * Renders Module 2 (Hulu): 5-Minute Time Blocking & Anti Context-Switching Shield.
 */
export function renderTimeEngineView({ container, state, timeMetrics }) {
  const sortedBlocks = [...state.dailySchedule.blocks].sort(
    (a, b) => (Number(a.startMinute) || 0) - (Number(b.startMinute) || 0)
  );
  const overlappingSet = new Set(timeMetrics.overlappingBlockIds || []);
  const lastBlock = sortedBlocks[sortedBlocks.length - 1];
  const nextStart = lastBlock
    ? (Number(lastBlock.startMinute) || 0) + (Number(lastBlock.durationMinutes) || 0)
    : 420;
  const defaultStartClock = formatMinutesToClock(nextStart);

  container.innerHTML = `
    <div class="kpi-row">
      <div class="kpi-chip">
        <div class="step-stage">Skor Efisiensi Fokus</div>
        <div class="kpi-value" style="color:${timeMetrics.focusEfficiencyScore >= 80 ? 'var(--status-ok)' : 'var(--status-warn)'};">
          ${timeMetrics.focusEfficiencyScore}/100
        </div>
      </div>
      <div class="kpi-chip">
        <div class="step-stage">Deep Work Pagi (07:00-11:00)</div>
        <div class="kpi-value">${timeMetrics.morningDeepWorkMinutes} menit</div>
      </div>
      <div class="kpi-chip">
        <div class="step-stage">Disiplin Presisi 5-Menit</div>
        <div class="kpi-value">${timeMetrics.fiveMinAlignedRatio}% (${timeMetrics.fiveMinuteSlotCount} slot)</div>
      </div>
      <div class="kpi-chip">
        <div class="step-stage">Guardrail Tidur &amp; Konflik</div>
        <div class="kpi-value" style="font-size:14px;">
          ${timeMetrics.sleepHours}j (${timeMetrics.sleepCompliant ? 'Optimal' : '<6j!'}) &middot;
          ${timeMetrics.contextSwitchViolations} switch &middot;
          ${timeMetrics.overlapCount} overlap
        </div>
      </div>
    </div>

    <div class="grid-2">
      <div class="panel-box">
        <div class="step-stage" style="margin-bottom:8px;">Pengaturan Konteks &amp; Guardrail Harian</div>
        <div class="grid-3" style="gap:10px;margin-bottom:12px;">
          <div class="form-row" style="margin-bottom:0;">
            <label for="input-sched-label">Label Hari / Fokus</label>
            <input id="input-sched-label" type="text" value="${escapeHtml(state.dailySchedule.dayLabel)}" />
          </div>
          <div class="form-row" style="margin-bottom:0;">
            <label for="input-sched-context">Konteks Tunggal (1 Hari 1 Fokus)</label>
            <input id="input-sched-context" type="text" value="${escapeHtml(timeMetrics.designatedContext)}" />
          </div>
          <div class="form-row" style="margin-bottom:0;">
            <label for="input-sched-sleep">Tidur (Min 6 Jam)</label>
            <div class="form-inline" style="flex-wrap:nowrap;">
              <input id="input-sched-sleep" type="number" min="0" max="24" step="0.5" value="${Number(timeMetrics.sleepHours) || 0}" />
              <button id="btn-save-schedule" type="button" class="btn btn-secondary">Terapkan</button>
            </div>
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Jam</th><th>Blok 5-Mnt</th><th>Aktivitas &amp; Kategori</th><th>Konteks</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              ${
                sortedBlocks.length > 0
                  ? sortedBlocks
                      .map((b) => {
                        const start = Number(b.startMinute) || 0;
                        const dur = Number(b.durationMinutes) || 0;
                        const isViolation =
                          b.context !== timeMetrics.designatedContext && b.category !== 'RECOVERY';
                        const isOverlap = overlappingSet.has(b.id);
                        const catMeta = CATEGORY_LABELS[b.category] || CATEGORY_LABELS.DEEP_TECH;
                        return `
                          <tr>
                            <td class="mono">${formatMinutesToClock(start)}–${formatMinutesToClock(start + dur)}<br/><span style="font-size:11px;color:var(--text-secondary);">(${dur}m)</span></td>
                            <td class="mono">${Math.floor(dur / 5)}x slot</td>
                            <td>
                              <div>${escapeHtml(b.title)}</div>
                              <span class="badge ${catMeta.cls}" style="margin-top:4px;">${catMeta.label}</span>
                            </td>
                            <td>
                              <span class="badge ${isViolation ? 'badge-danger' : 'badge-ok'}">${escapeHtml(b.context)}</span>
                              ${isOverlap ? '<div style="margin-top:4px;"><span class="badge badge-warn">Overlap!</span></div>' : ''}
                            </td>
                            <td>
                              <button type="button" class="btn btn-sm btn-danger btn-del-tb" data-tb-id="${escapeHtml(b.id)}">
                                Hapus
                              </button>
                            </td>
                          </tr>
                        `;
                      })
                      .join('')
                  : '<tr><td colspan="5" style="color:var(--text-muted);">Belum ada blok waktu 5-menit hari ini.</td></tr>'
              }
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel-box">
        <div class="step-stage" style="margin-bottom:10px;">Tambah Blok Waktu (Kelipatan 5 Menit)</div>
        <div class="form-row">
          <label for="input-tb-title">Nama Aktivitas Spesifik</label>
          <input id="input-tb-title" type="text" placeholder="Contoh: Review arsitektur database" />
        </div>
        <div class="grid-2" style="gap:10px;">
          <div class="form-row">
            <label for="input-tb-start">Jam Mulai</label>
            <input id="input-tb-start" type="time" step="300" value="${defaultStartClock}" />
          </div>
          <div class="form-row">
            <label for="input-tb-duration">Durasi (Kelipatan 5 Menit)</label>
            <select id="input-tb-duration">
              <option value="5">5 Menit (1 slot)</option>
              <option value="10">10 Menit (2 slot)</option>
              <option value="15" selected>15 Menit (3 slot)</option>
              <option value="20">20 Menit (4 slot)</option>
              <option value="25">25 Menit (5 slot)</option>
              <option value="30">30 Menit (6 slot)</option>
              <option value="45">45 Menit (9 slot)</option>
              <option value="60">60 Menit (12 slot)</option>
              <option value="custom">Kustom (Menit)...</option>
            </select>
          </div>
        </div>
        <div id="row-tb-custom-duration" class="form-row" style="display:none;">
          <label for="input-tb-custom-duration">Durasi Kustom (Menit, disarankan kelipatan 5)</label>
          <input id="input-tb-custom-duration" type="number" min="5" step="5" value="35" />
        </div>
        <div class="grid-2" style="gap:10px;">
          <div class="form-row">
            <label for="input-tb-category">Kategori Fokus</label>
            <select id="input-tb-category">
              <option value="DEEP_TECH">Deep Engineering / Produk</option>
              <option value="CRITICAL_DECISION">Keputusan Kritis</option>
              <option value="OPS_SYNC">Sinkronisasi Operasional</option>
              <option value="RECOVERY">Pemulihan / Istirahat (Bebas Context)</option>
            </select>
          </div>
          <div class="form-row">
            <label for="input-tb-context">Konteks Perusahaan/Proyek</label>
            <input id="input-tb-context" type="text" value="${escapeHtml(timeMetrics.designatedContext)}" />
          </div>
        </div>
        <button id="btn-add-timeblock" type="button" class="btn btn-primary" style="width:100%;margin-top:6px;">
          + Jadwalkan Blok 5-Menit
        </button>
        <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--border-subtle);font-size:12px;color:var(--text-secondary);">
          Aturan Elon Musk: Blok kategori <strong>RECOVERY</strong> dikecualikan dari penalti pergantian konteks.
          Aktivitas <strong>Deep Engineering &amp; Keputusan Kritis</strong> di rentang <code>07:00–11:00</code> mendapat bonus efisiensi kognitif.
        </div>
      </div>
    </div>
  `;
}
