import { escapeHtml } from '../core/io.js';

/**
 * Renders Module 3 (Tengah): Flat-Org DRI Pods & Real-Time Micro-ERP.
 */
export function renderErpPodsView({ container, state, erpMetrics, editingPodId }) {
  const canvasTitleById = new Map(state.firstPrinciples.map((fp) => [fp.id, fp.title]));
  const editingPod = editingPodId ? state.erpPods.find((p) => p.id === editingPodId) : null;

  container.innerHTML = `
    <div class="grid-4" style="margin-bottom:16px;">
      <div class="panel-box">
        <div class="step-stage">Struktur Organisasi</div>
        <div class="mono" style="font-size:17px;font-weight:700;color:${erpMetrics.isOrgFlat ? 'var(--status-ok)' : 'var(--status-danger)'};">
          Max ${erpMetrics.maxHierarchyDepth} Layer (${erpMetrics.isOrgFlat ? 'FLAT' : 'BIROKRATIS'})
        </div>
      </div>
      <div class="panel-box">
        <div class="step-stage">Otonomi Tim Kecil (A-Players)</div>
        <div class="mono" style="font-size:17px;font-weight:700;">
          ${erpMetrics.autonomyRatioPercent}% Autonomous Pods
        </div>
      </div>
      <div class="panel-box">
        <div class="step-stage">Produktivitas (Output / Jam)</div>
        <div class="mono" style="font-size:17px;font-weight:700;">
          ${erpMetrics.avgOutputPerHour} Unit/Jam
        </div>
      </div>
      <div class="panel-box">
        <div class="step-stage">Kesehatan Anggaran ERP</div>
        <div class="mono" style="font-size:17px;font-weight:700;color:${erpMetrics.overBudgetPodCount > 0 ? 'var(--status-danger)' : 'var(--status-ok)'};">
          ${erpMetrics.budgetHealthPercent}% Sisa (${erpMetrics.overBudgetPodCount} Over)
        </div>
      </div>
    </div>

    <div class="table-wrap" style="margin-bottom:20px;">
      <table class="data-table">
        <thead>
          <tr>
            <th>Autonomous Pod</th>
            <th>DRI (Penanggung Jawab)</th>
            <th>Tim &amp; Layer</th>
            <th>Real-Time ERP Budget</th>
            <th>Output/Jam</th>
            <th>Status Kepatuhan</th>
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${
            erpMetrics.pods.length > 0
              ? erpMetrics.pods
                  .map((pod) => {
                    const pct = Math.min(100, Math.max(0, pod.budgetUtilizationPercent));
                    const barClass = pod.isOverBudget
                      ? 'over-budget'
                      : pod.budgetUtilizationPercent >= 85
                        ? 'warn'
                        : '';
                    const sourceTitle = pod.sourceCanvasId ? canvasTitleById.get(pod.sourceCanvasId) : null;
                    return `
                      <tr>
                        <td>
                          <strong>${escapeHtml(pod.name)}</strong>
                          ${sourceTitle ? `<div><span class="badge badge-info" style="margin-top:4px;">FP: ${escapeHtml(sourceTitle.slice(0, 30))}</span></div>` : ''}
                          <div style="font-size:11px;color:var(--text-secondary);margin-top:4px;">${escapeHtml(pod.erpModuleStatus)}</div>
                        </td>
                        <td class="mono">${escapeHtml(pod.driName || '-')}</td>
                        <td class="mono">
                          ${Number(pod.teamSize)} org | ${Number(pod.hierarchyLayers)} layer
                        </td>
                        <td class="mono" style="min-width:170px;">
                          ${Number(pod.budgetSpent).toLocaleString()} / ${Number(pod.budgetAllocated).toLocaleString()}
                          (${pod.budgetUtilizationPercent}%)
                          <div class="progress-bar">
                            <div class="progress-fill ${barClass}" style="width:${pct}%;"></div>
                          </div>
                        </td>
                        <td><span class="badge badge-ok">${pod.outputPerHour}/jam</span></td>
                        <td>
                          ${
                            pod.isAutonomous && !pod.isOverBudget
                              ? '<span class="badge badge-ok">OTONOM PENUH</span>'
                              : `<span class="badge badge-danger">${pod.complianceIssues.length} Pelanggaran</span>
                                 <div style="font-size:11px;color:var(--status-danger);margin-top:4px;">
                                   ${pod.complianceIssues.map((msg) => escapeHtml(msg)).join('<br/>')}
                                 </div>`
                          }
                        </td>
                        <td>
                          <div class="inline-actions">
                            <button type="button" class="btn btn-sm btn-secondary btn-edit-pod" data-pod-id="${escapeHtml(pod.id)}">
                              Edit
                            </button>
                            <button type="button" class="btn btn-sm btn-danger btn-del-pod" data-pod-id="${escapeHtml(pod.id)}">
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    `;
                  })
                  .join('')
              : '<tr><td colspan="7" style="color:var(--text-muted);">Belum ada DRI Pod aktif. Buat dari First Principles Lab atau form di bawah.</td></tr>'
          }
        </tbody>
      </table>
    </div>

    <div class="panel-box">
      <div class="step-stage" style="margin-bottom:10px;">
        ${editingPod ? `Edit DRI Pod: ${escapeHtml(editingPod.name)}` : '+ Tambah DRI Pod Otonom Baru'}
      </div>
      <div class="grid-3" style="gap:12px;">
        <div class="form-row">
          <label for="input-pod-name">Nama Pod / Unit Otonom</label>
          <input id="input-pod-name" type="text" placeholder="Contoh: Pod Manufaktur Baterai LFP" value="${escapeHtml(editingPod?.name || '')}" />
        </div>
        <div class="form-row">
          <label for="input-pod-dri">Nama DRI (Penanggung Jawab Tunggal)</label>
          <input id="input-pod-dri" type="text" placeholder="Contoh: Andi Wijaya (DRI)" value="${escapeHtml(editingPod?.driName || '')}" />
        </div>
        <div class="form-row">
          <label for="input-pod-erp-status">Status Integrasi Modul ERP</label>
          <input id="input-pod-erp-status" type="text" placeholder="Odoo ERP: Manufacturing & Inventory" value="${escapeHtml(editingPod?.erpModuleStatus || 'Odoo ERP: Manufacturing & Inventory Aktif')}" />
        </div>
      </div>

      <div class="grid-3" style="gap:12px;">
        <div class="grid-2" style="gap:10px;">
          <div class="form-row">
            <label for="input-pod-size">Ukuran Tim (Maks 8)</label>
            <input id="input-pod-size" type="number" min="1" value="${Number(editingPod?.teamSize) || 5}" />
          </div>
          <div class="form-row">
            <label for="input-pod-layers">Layer Birokrasi (Maks 2)</label>
            <input id="input-pod-layers" type="number" min="1" value="${Number(editingPod?.hierarchyLayers) || 1}" />
          </div>
        </div>
        <div class="grid-2" style="gap:10px;">
          <div class="form-row">
            <label for="input-pod-allocated">Anggaran Dialokasikan</label>
            <input id="input-pod-allocated" type="number" min="0" step="any" value="${Number(editingPod?.budgetAllocated) || 100000}" />
          </div>
          <div class="form-row">
            <label for="input-pod-spent">Anggaran Terpakai</label>
            <input id="input-pod-spent" type="number" min="0" step="any" value="${Number(editingPod?.budgetSpent) || 0}" />
          </div>
        </div>
        <div class="grid-2" style="gap:10px;">
          <div class="form-row">
            <label for="input-pod-output">Output Selesai (Unit)</label>
            <input id="input-pod-output" type="number" min="0" step="any" value="${Number(editingPod?.outputUnits) || 20}" />
          </div>
          <div class="form-row">
            <label for="input-pod-hours">Total Jam Kerja</label>
            <input id="input-pod-hours" type="number" min="1" step="any" value="${Number(editingPod?.hoursLogged) || 10}" />
          </div>
        </div>
      </div>

      <div class="inline-actions" style="margin-top:4px;">
        <button id="btn-save-pod" type="button" class="btn btn-primary">
          ${editingPod ? 'Simpan Perubahan Pod' : '+ Tambah DRI Pod'}
        </button>
        ${
          editingPod
            ? '<button id="btn-cancel-edit-pod" type="button" class="btn btn-ghost">Batal Edit</button>'
            : ''
        }
      </div>
    </div>
  `;
}
