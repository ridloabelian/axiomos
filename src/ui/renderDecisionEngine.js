import { calculateWalkOutSavings, computeDecisionGrade } from '../core/engine.js';
import { escapeHtml } from '../core/io.js';

const GRADE_BADGE_CLASS = {
  S: 'badge-ok',
  A: 'badge-info',
  B: 'badge-warn',
  C: 'badge-danger'
};

/**
 * Renders Module 4 (Hilir): Anti-Meeting Gatekeeper, Walk-Out Protocol & Decision Velocity.
 */
export function renderDecisionEngineView({
  container,
  state,
  meetingValidation,
  decisionMetrics,
  meetingTimerInterval,
  meetingElapsedSeconds,
  meetingAccruedCost,
  walkOutLog
}) {
  const activeMeeting = state.meetingsAndDecisions.activeMeeting;
  const decisions = state.meetingsAndDecisions.decisions;
  const totalWalkOutSaved = activeMeeting.participants.reduce((acc, p) => {
    if (!p.walkedOut) return acc;
    const saved = calculateWalkOutSavings(activeMeeting, p.walkOutMinute ?? 0, p.hourlyRateCost);
    return acc + saved.costSaved;
  }, 0);

  container.innerHTML = `
    <div class="grid-2">
      <div class="panel-box">
        <div class="step-stage">Live Anti-Meeting Gatekeeper &amp; Walk-Out Protocol</div>
        <h3 style="margin-bottom:4px;">${escapeHtml(activeMeeting.title)}</h3>
        <p style="font-size:12px;color:var(--text-secondary);margin-bottom:10px;">
          Target Keputusan (${Number(activeMeeting.durationMinutes)} mnt):
          <strong>${escapeHtml(activeMeeting.expectedDecision)}</strong>
        </p>

        ${
          meetingValidation.approved
            ? `<div class="alert-box alert-ok">
                <strong>LOLOS GATEKEEPER:</strong> Rapat fokus &amp; efisien.
                Burn-rate aktif: <span class="mono">${meetingValidation.activeBurnRatePerMinute.toFixed(2)}/mnt</span>
                (${meetingValidation.activeParticipantCount} peserta aktif).
              </div>`
            : `<div class="alert-box alert-danger">
                <strong>DITOLAK GATEKEEPER (${meetingValidation.issues.length} Pelanggaran):</strong>
                <ul>
                  ${meetingValidation.issues.map((issue) => `<li>${escapeHtml(issue)}</li>`).join('')}
                </ul>
              </div>`
        }

        <details class="meeting-editor-box">
          <summary>Edit Parameter Rapat &amp; Uji Aturan Gatekeeper</summary>
          <div style="margin-top:10px;">
            <div class="form-row">
              <label for="input-mtg-title">Judul Rapat</label>
              <input id="input-mtg-title" type="text" value="${escapeHtml(activeMeeting.title)}" />
            </div>
            <div class="form-row">
              <label for="input-mtg-decision">Target Keputusan Konkret (Min 10 Karakter)</label>
              <input id="input-mtg-decision" type="text" value="${escapeHtml(activeMeeting.expectedDecision)}" />
            </div>
            <div class="form-inline">
              <div class="form-row" style="flex:1;margin-bottom:0;">
                <label for="input-mtg-duration">Durasi Rapat (Maks 30 Menit)</label>
                <input id="input-mtg-duration" type="number" min="1" value="${Number(activeMeeting.durationMinutes) || 15}" />
              </div>
              <button id="btn-save-meeting" type="button" class="btn btn-secondary">Simpan Parameter</button>
            </div>
          </div>
        </details>

        <div class="burn-box">
          <div>
            <div style="font-size:11px;color:var(--text-secondary);">BIAYA RAPAT TERBAKAR (REAL-TIME)</div>
            <div id="live-burn-display" class="mono" style="font-size:22px;font-weight:700;color:var(--status-warn);">
              ${meetingAccruedCost.toFixed(2)}
            </div>
            <div id="live-elapsed-display" class="mono" style="font-size:11px;color:var(--text-secondary);">
              ${meetingElapsedSeconds} dtk (${meetingValidation.activeBurnRatePerMinute.toFixed(2)}/mnt &middot; ${meetingValidation.activeParticipantCount} aktif)
            </div>
            ${
              totalWalkOutSaved > 0
                ? `<div class="mono" style="font-size:11px;color:var(--status-ok);margin-top:2px;">
                    Penghematan Walk-Out: ${totalWalkOutSaved.toLocaleString()}
                  </div>`
                : ''
            }
          </div>
          <div class="inline-actions">
            <button id="btn-toggle-timer" type="button" class="btn btn-primary btn-sm">
              ${meetingTimerInterval ? 'Jeda Rapat' : 'Mulai Timer'}
            </button>
            <button id="btn-reset-timer" type="button" class="btn btn-ghost btn-sm">
              Reset Timer
            </button>
            <button id="btn-finish-meeting-decision" type="button" class="btn btn-secondary btn-sm">
              Selesaikan &amp; Catat Keputusan &rarr;
            </button>
          </div>
        </div>

        <div class="table-wrap" style="margin-bottom:12px;">
          <table class="data-table">
            <thead>
              <tr><th>Peserta</th><th>Kontribusi &amp; Tarif/Jam</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              ${
                activeMeeting.participants.length > 0
                  ? activeMeeting.participants
                      .map((p, idx) => {
                        if (p.walkedOut) {
                          const saved = calculateWalkOutSavings(
                            activeMeeting,
                            p.walkOutMinute ?? 0,
                            p.hourlyRateCost
                          );
                          return `
                            <tr class="row-muted">
                              <td>
                                <strong>${escapeHtml(p.name)}</strong>
                                <span class="badge badge-ok" style="margin-left:4px;">Walk-Out</span>
                              </td>
                              <td>
                                ${escapeHtml(p.contributionRole)}
                                <div class="mono" style="font-size:11px;color:var(--status-ok);">
                                  Hemat ${saved.minutesSaved} mnt (${saved.costSaved.toLocaleString()})
                                </div>
                              </td>
                              <td>
                                <div class="inline-actions">
                                  <button type="button" class="btn btn-sm btn-secondary btn-rejoin-participant" data-index="${idx}">
                                    Kembalikan
                                  </button>
                                  <button type="button" class="btn btn-sm btn-danger btn-del-participant" data-index="${idx}">
                                    Hapus
                                  </button>
                                </div>
                              </td>
                            </tr>
                          `;
                        }
                        return `
                          <tr>
                            <td>
                              <strong>${escapeHtml(p.name)}</strong>
                              ${p.isSpectator ? '<span class="badge badge-danger" style="margin-left:4px;">Spectator!</span>' : ''}
                            </td>
                            <td>
                              <div>${escapeHtml(p.contributionRole || '(Tanpa Peran!)')}</div>
                              <div class="mono" style="font-size:11px;color:var(--text-secondary);">Tarif: ${Number(p.hourlyRateCost).toLocaleString()}/jam</div>
                            </td>
                            <td>
                              <div class="inline-actions">
                                <button type="button" class="btn btn-sm btn-warn btn-walkout" data-index="${idx}">
                                  Walk Out
                                </button>
                                <button type="button" class="btn btn-sm btn-danger btn-del-participant" data-index="${idx}">
                                  Hapus
                                </button>
                              </div>
                            </td>
                          </tr>
                        `;
                      })
                      .join('')
                  : '<tr><td colspan="3" style="color:var(--text-muted);">Belum ada peserta rapat.</td></tr>'
              }
            </tbody>
          </table>
        </div>

        <div style="border-top:1px solid var(--border-subtle);padding-top:12px;margin-bottom:10px;">
          <div class="step-stage" style="margin-bottom:8px;">+ Tambah Peserta Rapat</div>
          <div class="grid-2" style="gap:8px;">
            <div class="form-row" style="margin-bottom:6px;">
              <label for="input-part-name">Nama Peserta</label>
              <input id="input-part-name" type="text" placeholder="Contoh: Lead QA" />
            </div>
            <div class="form-row" style="margin-bottom:6px;">
              <label for="input-part-role">Peran Kontribusi Langsung</label>
              <input id="input-part-role" type="text" placeholder="Contoh: Data Uji Tekanan" />
            </div>
          </div>
          <div class="form-inline">
            <div class="form-row" style="flex:1;margin-bottom:0;">
              <label for="input-part-rate">Biaya Waktu / Jam</label>
              <input id="input-part-rate" type="number" min="0" step="any" value="200" />
            </div>
            <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text-secondary);padding-bottom:8px;">
              <input id="input-part-spectator" type="checkbox" />
              Penonton Pasif?
            </label>
            <button id="btn-add-participant" type="button" class="btn btn-secondary">
              + Tambah Peserta
            </button>
          </div>
        </div>

        <div id="walkout-feedback" style="font-size:12px;color:var(--status-ok);">
          ${walkOutLog.slice(-2).map((entry) => escapeHtml(entry)).join(' | ')}
        </div>
      </div>

      <div class="panel-box">
        <div class="step-stage">High-Velocity Decision Log (Speed is Everything)</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px;">
          <span class="badge badge-ok">Grade Kecepatan: ${escapeHtml(decisionMetrics.velocityGrade)}</span>
          <span class="badge badge-info">Rata-rata: ${decisionMetrics.averageHoursToDecide} jam</span>
          <span class="badge badge-info">Cepat (&le;24j): ${decisionMetrics.fastDecisionRatioPercent}%</span>
        </div>

        <div class="table-wrap" style="margin-bottom:14px;">
          <table class="data-table">
            <thead>
              <tr><th>Keputusan &amp; DRI</th><th>Basis Data First-Principles</th><th>Waktu &amp; Status</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              ${
                decisions.length > 0
                  ? decisions
                      .map((d) => {
                        const rowGrade = computeDecisionGrade(d.hoursToDecide);
                        const gradeCls = GRADE_BADGE_CLASS[rowGrade] || 'badge-info';
                        const isValidated = d.status === 'VALIDATED';
                        return `
                          <tr>
                            <td>
                              <strong>${escapeHtml(d.title)}</strong>
                              <div style="font-size:11px;color:var(--text-secondary);margin-top:2px;">
                                DRI: <span class="mono">${escapeHtml(d.driName || 'DRI')}</span> &middot; ${escapeHtml(d.outcome)}
                              </div>
                            </td>
                            <td style="font-size:12px;">${escapeHtml(d.dataBasis)}</td>
                            <td class="mono">
                              ${Number(d.hoursToDecide)} jam
                              <div style="margin-top:4px;display:flex;gap:4px;flex-wrap:wrap;">
                                <span class="badge ${gradeCls}">Grade ${rowGrade}</span>
                                <span class="badge ${isValidated ? 'badge-ok' : 'badge-info'}">${isValidated ? 'VALIDATED' : 'DECIDED'}</span>
                              </div>
                            </td>
                            <td>
                              <div class="inline-actions">
                                <button type="button" class="btn btn-sm btn-secondary btn-toggle-dec-status" data-dec-id="${escapeHtml(d.id)}">
                                  ${isValidated ? 'Reopen' : 'Validasi'}
                                </button>
                                <button type="button" class="btn btn-sm btn-danger btn-del-dec" data-dec-id="${escapeHtml(d.id)}">
                                  Hapus
                                </button>
                              </div>
                            </td>
                          </tr>
                        `;
                      })
                      .join('')
                  : '<tr><td colspan="4" style="color:var(--text-muted);">Belum ada catatan keputusan.</td></tr>'
              }
            </tbody>
          </table>
        </div>

        <div style="border-top:1px solid var(--border-subtle);padding-top:12px;">
          <div class="step-stage" style="margin-bottom:8px;">+ Catat Keputusan Cepat Baru</div>
          <div class="form-row">
            <label for="input-dec-title">Keputusan yang Diambil</label>
            <input id="input-dec-title" type="text" placeholder="Keputusan baru yang diambil hari ini..." />
          </div>
          <div class="grid-2" style="gap:10px;">
            <div class="form-row">
              <label for="input-dec-dri">DRI Pengambil Keputusan</label>
              <input id="input-dec-dri" type="text" placeholder="Contoh: Chief Engineer" />
            </div>
            <div class="form-row">
              <label for="input-dec-hours">Waktu Putus (Jam)</label>
              <input id="input-dec-hours" type="number" min="0.1" step="0.5" value="2" />
            </div>
          </div>
          <div class="form-row">
            <label for="input-dec-data">Fakta / Data First-Principles Pendukung</label>
            <input id="input-dec-data" type="text" placeholder="Data telemetri, biaya komoditas, atau uji eksperimen..." />
          </div>
          <div class="form-row">
            <label for="input-dec-outcome">Dampak Eksekusi</label>
            <input id="input-dec-outcome" type="text" placeholder="Langsung dieksekusi &amp; diiterasi oleh DRI Pod." />
          </div>
          <button id="btn-add-decision" type="button" class="btn btn-primary" style="width:100%;">
            + Catat Keputusan Cepat
          </button>
        </div>
      </div>
    </div>
  `;
}
