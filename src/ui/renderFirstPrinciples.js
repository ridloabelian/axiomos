import { escapeHtml } from '../core/io.js';

const VERDICT_LABELS = {
  DATA_INCOMPLETE: { label: 'DATA BELUM LENGKAP', cls: 'badge-warn' },
  INCREMENTAL: { label: 'OPTIMASI INKREMENTAL (<3x)', cls: 'badge-warn' },
  HIGH_OPTIMIZATION_POTENTIAL: { label: 'EFISIENSI TINGGI (3x-10x)', cls: 'badge-info' },
  RADICAL_BREAKTHROUGH_OPPORTUNITY: { label: 'TEROBOSAN RADIKAL (>=10x)', cls: 'badge-ok' }
};

/**
 * Renders Module 1 (Hulu): First Principles Lab & Idiocy Index Deconstructor.
 */
export function renderFirstPrinciplesView({ container, state, activeFpIndex, fpMetrics }) {
  const canvases = state.firstPrinciples;
  const safeIdx = Math.max(0, Math.min(activeFpIndex, canvases.length - 1));
  const fpCanvas = canvases[safeIdx];
  const verdictMeta = VERDICT_LABELS[fpMetrics.verdict] || VERDICT_LABELS.DATA_INCOMPLETE;
  const linkedPods = state.erpPods.filter((pod) => pod.sourceCanvasId === fpCanvas.id);

  const rawRatioWidth = Math.min(100, Math.max(0, fpMetrics.rawCostPercentage));
  const targetRatioPct =
    fpCanvas.marketPrice > 0
      ? Math.min(100, Math.max(0, Number(((fpMetrics.targetBuildCost / fpCanvas.marketPrice) * 100).toFixed(1))))
      : 0;
  const overheadWidth = Math.max(0, targetRatioPct - rawRatioWidth);

  container.innerHTML = `
    <div class="canvas-tabs">
      <div class="canvas-tab-list" role="tablist" aria-label="Daftar Canvas First Principles">
        ${canvases
          .map(
            (c, idx) => `
          <button
            type="button"
            class="canvas-tab ${idx === safeIdx ? 'active' : ''}"
            data-fp-index="${idx}"
          >
            ${escapeHtml(c.title)}
          </button>
        `
          )
          .join('')}
      </div>
      <div class="inline-actions">
        <button id="btn-new-fp-canvas" type="button" class="btn btn-sm btn-secondary">+ Canvas Baru</button>
        <button
          id="btn-delete-fp-canvas"
          type="button"
          class="btn btn-sm btn-danger"
          ${canvases.length <= 1 ? 'disabled title="Minimal 1 canvas harus tersisa"' : ''}
        >
          Hapus Canvas
        </button>
      </div>
    </div>

    <div class="grid-3">
      <div class="panel-box">
        <div class="step-stage">1. Asumsi Umum &amp; Harga Pasar (Analogy)</div>
        <div class="form-row">
          <label for="input-fp-title">Judul Masalah / Produk</label>
          <input id="input-fp-title" type="text" value="${escapeHtml(fpCanvas.title)}" />
        </div>
        <div class="grid-2" style="gap:10px;">
          <div class="form-row">
            <label for="input-fp-market-price">Harga Pasar Saat Ini</label>
            <input id="input-fp-market-price" type="number" min="0" step="any" value="${Number(fpCanvas.marketPrice) || 0}" />
          </div>
          <div class="form-row">
            <label for="input-fp-currency">Mata Uang / Satuan</label>
            <input id="input-fp-currency" type="text" value="${escapeHtml(fpCanvas.currency)}" />
          </div>
        </div>
        <div class="form-row">
          <label for="input-fp-target-cost">Target Biaya Rakit Mandiri</label>
          <input id="input-fp-target-cost" type="number" min="0" step="any" value="${Number(fpCanvas.targetBuildCost) || 0}" />
        </div>
        <div class="form-row">
          <label for="input-fp-assumption">Asumsi Umum Industri (Kenapa Mahal?)</label>
          <textarea id="input-fp-assumption">${escapeHtml(fpCanvas.analogyAssumption)}</textarea>
        </div>
        <button id="btn-save-fp-details" type="button" class="btn btn-secondary" style="width:100%;">
          Simpan Perubahan Canvas
        </button>
      </div>

      <div class="panel-box">
        <div class="step-stage">2. Fakta &amp; Komponen Dasar (Fundamental Truths)</div>
        <div class="table-wrap" style="margin-bottom:12px;">
          <table class="data-table">
            <thead>
              <tr><th>Komponen Dasar</th><th>Biaya</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              ${
                fpCanvas.components.length > 0
                  ? fpCanvas.components
                      .map(
                        (c, idx) => `
                    <tr>
                      <td>${escapeHtml(c.name)}</td>
                      <td class="mono">${Number(c.cost).toLocaleString()}</td>
                      <td>
                        <button
                          type="button"
                          class="btn btn-sm btn-danger btn-del-fp-comp"
                          data-comp-index="${idx}"
                        >
                          Hapus
                        </button>
                      </td>
                    </tr>
                  `
                      )
                      .join('')
                  : '<tr><td colspan="3" style="color:var(--text-muted);">Belum ada komponen bahan baku dasar.</td></tr>'
              }
            </tbody>
          </table>
        </div>

        <div class="mono" style="font-size:12px;margin-bottom:6px;">
          Total Bahan Dasar: <strong>${fpMetrics.rawMaterialCost.toLocaleString()} ${escapeHtml(fpCanvas.currency)} (${fpMetrics.rawCostPercentage}%)</strong>
        </div>
        <div class="cost-compare-bar" title="Hijau: Bahan Baku Dasar (${rawRatioWidth}%) | Biru: Target Rakit (${targetRatioPct}%) | Abu: Margin Analogi Pasar">
          <div class="cost-seg-raw" style="width:${rawRatioWidth}%;"></div>
          <div class="cost-seg-target" style="width:${overheadWidth}%;"></div>
        </div>
        <div style="font-size:11px;color:var(--text-secondary);margin-bottom:14px;">
          Hijau: Bahan Baku (${rawRatioWidth}%) &middot; Biru: Target Rakit (${targetRatioPct}%) &middot; Sisa: Inefisiensi Pasar
        </div>

        <div style="border-top:1px solid var(--border-subtle);padding-top:12px;">
          <div class="step-stage" style="margin-bottom:8px;">+ Tambah Komponen Bahan Dasar</div>
          <div class="form-row">
            <label for="input-fp-comp-name">Nama Komponen / Material Mentah</label>
            <input id="input-fp-comp-name" type="text" placeholder="Contoh: Baja tahan karat 304L" />
          </div>
          <div class="form-inline">
            <div class="form-row" style="flex:1;margin-bottom:0;">
              <label for="input-fp-comp-cost">Biaya Komponen</label>
              <input id="input-fp-comp-cost" type="number" min="0" step="any" placeholder="0" />
            </div>
            <button id="btn-add-fp-comp" type="button" class="btn btn-primary">
              + Tambah
            </button>
          </div>
        </div>
      </div>

      <div class="panel-box">
        <div class="step-stage">3. Solusi Baru dari Nol (First Principles)</div>
        <div style="margin-bottom:10px;">
          <span class="badge ${verdictMeta.cls}" style="margin-bottom:6px;">
            ${verdictMeta.label}
          </span>
          <div class="mono" style="font-size:20px;font-weight:700;margin-top:4px;">
            Idiocy Index: ${fpMetrics.idiocyIndex}x
          </div>
          <div class="mono" style="font-size:12px;color:var(--status-ok);">
            Potensi Hemat: ${fpMetrics.savingsAmount.toLocaleString()} ${escapeHtml(fpCanvas.currency)} (${fpMetrics.potentialSavingsPercent}%)
          </div>
        </div>
        <div class="form-row">
          <label for="input-fp-solution">Rekayasa Solusi dari Nol</label>
          <textarea id="input-fp-solution" style="min-height:110px;">${escapeHtml(fpCanvas.fromScratchSolution)}</textarea>
        </div>
        <button id="btn-save-fp-solution" type="button" class="btn btn-secondary" style="width:100%;margin-bottom:10px;">
          Simpan Solusi Rekayasa
        </button>
        <button id="btn-spawn-pod" type="button" class="btn btn-primary" style="width:100%;">
          Jadikan Pod Proyek di Micro-ERP &rarr;
        </button>
        ${
          linkedPods.length > 0
            ? `<div class="alert-box alert-ok" style="margin-top:12px;margin-bottom:0;">
                Terhubung ke ${linkedPods.length} Pod ERP:
                <strong>${linkedPods.map((p) => escapeHtml(p.name)).join(', ')}</strong>
              </div>`
            : ''
        }
      </div>
    </div>
  `;
}
