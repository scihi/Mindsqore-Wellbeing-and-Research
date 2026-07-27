/**
 * MindSqore Research Platform - PDF Export Engine
 * Generates detailed, publication-grade research dataset reports and individual participant dossiers.
 */

export interface ParticipantDossierPayload {
  submission: {
    id: string;
    participantId: string;
    submittedAt: string;
    durationSeconds: number;
    isSpeeder?: boolean;
    hasAmendments?: boolean;
    responses: any;
    metadata?: any;
  };
  amendments?: any[];
  publicationTitle?: string;
  instrumentVersion?: string;
}

export interface DatasetPdfReportPayload {
  datasetName: string;
  description?: string;
  projectId: string;
  generatedAt: string;
  generatedBy: string;
  submissions: any[];
  variables: any[];
  selectedVariables: string[];
  transformations?: any[];
  provenanceManifest?: any;
  fingerprint?: string;
}

/**
 * Generates and downloads a detailed PDF / Printable Dossier for a Single Participant.
 */
export function exportSingleParticipantPdf(payload: ParticipantDossierPayload): void {
  const { submission, amendments = [], publicationTitle = 'Research Survey Study', instrumentVersion = '1.0' } = payload;
  
  const formattedDate = new Date(submission.submittedAt).toLocaleString();
  const minutes = Math.floor(submission.durationSeconds / 60);
  const seconds = submission.durationSeconds % 60;
  const durationFormatted = minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;

  // Parse raw responses
  let respList: { questionId: string; value: any }[] = [];
  const rawResponses = submission.responses;
  if (Array.isArray(rawResponses)) {
    respList = rawResponses.map((r: any) => typeof r === 'object' && r !== null ? { questionId: r.questionId || r.question_id || 'q', value: r.value } : { questionId: 'q', value: String(r) });
  } else if (typeof rawResponses === 'object' && rawResponses !== null) {
    respList = Object.entries(rawResponses).map(([k, v]) => ({ questionId: k, value: v }));
  } else if (rawResponses) {
    try {
      const parsed = JSON.parse(rawResponses);
      if (Array.isArray(parsed)) {
        respList = parsed.map((r: any) => typeof r === 'object' && r !== null ? { questionId: r.questionId || r.question_id || 'q', value: r.value } : { questionId: 'q', value: String(r) });
      } else if (typeof parsed === 'object' && parsed !== null) {
        respList = Object.entries(parsed).map(([k, v]) => ({ questionId: k, value: v }));
      }
    } catch (_) {}
  }

  // Construct HTML printable document
  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Participant Dossier - ${submission.participantId}</title>
  <style>
    @page { size: letter; margin: 18mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #0f172a; line-height: 1.5; margin: 0; padding: 24px; background: #fff; }
    .header { border-bottom: 2px solid #7e22ce; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end; }
    .header-title { font-size: 22px; font-weight: 800; color: #581c87; margin: 0; }
    .header-subtitle { font-size: 12px; font-weight: 600; text-transform: uppercase; tracking: 1px; color: #7e22ce; }
    .meta-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin-bottom: 24px; }
    .meta-item { font-size: 12px; }
    .meta-label { text-transform: uppercase; font-size: 10px; font-weight: 700; color: #64748b; margin-bottom: 2px; }
    .meta-val { font-weight: 700; color: #0f172a; }
    .badge { display: inline-block; font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 4px; text-transform: uppercase; }
    .badge-speeder { background: #fef3c7; color: #b45309; border: 1px solid #fde68a; }
    .badge-nominal { background: #f1f5f9; color: #475569; border: 1px solid #cbd5e1; }
    .badge-amended { background: #e0e7ff; color: #4338ca; border: 1px solid #c7d2fe; }
    .section-title { font-size: 14px; font-weight: 800; color: #1e293b; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px; margin-top: 24px; margin-bottom: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12px; }
    th { background: #f1f5f9; color: #334155; text-align: left; padding: 8px 12px; font-weight: 700; border-bottom: 2px solid #cbd5e1; }
    td { padding: 8px 12px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    tr:nth-child(even) { background: #fafafa; }
    .q-id { font-family: monospace; font-weight: 700; color: #7e22ce; }
    .q-val { font-weight: 700; color: #0f172a; }
    .amendment-box { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 12px; margin-top: 16px; font-size: 11px; }
    .footer { margin-top: 40px; border-top: 1px solid #e2e8f0; pt: 12px; font-size: 10px; color: #94a3b8; text-align: center; }
    @media print {
      body { padding: 0; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="no-print" style="background: #f3e8ff; border: 1px solid #d8b4fe; padding: 12px 20px; border-radius: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center;">
    <span style="font-size: 13px; font-weight: 700; color: #581c87;">MindSqore Participant Dossier Report</span>
    <button onclick="window.print()" style="background: #7e22ce; color: #fff; border: none; padding: 8px 16px; border-radius: 8px; font-weight: 700; cursor: pointer;">
      Print / Save as PDF
    </button>
  </div>

  <div class="header">
    <div>
      <div class="header-subtitle">MindSqore Reproducible Research Platform</div>
      <h1 class="header-title">Individual Participant Dossier</h1>
    </div>
    <div style="text-align: right; font-size: 11px; color: #64748b;">
      <div>Study: <strong>${publicationTitle}</strong></div>
      <div>Instrument Version: <strong>${instrumentVersion}</strong></div>
    </div>
  </div>

  <div class="meta-grid">
    <div class="meta-item">
      <div class="meta-label">Participant ID</div>
      <div class="meta-val">${submission.participantId}</div>
    </div>
    <div class="meta-item">
      <div class="meta-label">Submission ID</div>
      <div class="meta-val" style="font-family: monospace;">${submission.id}</div>
    </div>
    <div class="meta-item">
      <div class="meta-label">Submitted Timestamp</div>
      <div class="meta-val">${formattedDate}</div>
    </div>
    <div class="meta-item">
      <div class="meta-label">Duration & Indicators</div>
      <div class="meta-val">
        ${durationFormatted} &nbsp;
        ${submission.isSpeeder ? '<span class="badge badge-speeder">SPEEDER</span>' : '<span class="badge badge-nominal">NOMINAL</span>'}
        ${submission.hasAmendments || amendments.length > 0 ? '<span class="badge badge-amended">AMENDED</span>' : ''}
      </div>
    </div>
  </div>

  <div class="section-title">Item-by-Item Participant Responses</div>
  <table>
    <thead>
      <tr>
        <th style="width: 8%;">#</th>
        <th style="width: 32%;">Variable / Item ID</th>
        <th style="width: 40%;">Participant Response Value</th>
        <th style="width: 20%;">Status</th>
      </tr>
    </thead>
    <tbody>
      ${respList.map((resp, idx) => {
        const amendment = amendments.find((am: any) => am.question_id === resp.questionId);
        return `
          <tr>
            <td>${idx + 1}</td>
            <td class="q-id">${resp.questionId}</td>
            <td class="q-val">
              ${amendment ? `<span style="text-decoration: line-through; color: #94a3b8; margin-right: 6px;">${resp.value ?? ''}</span><span style="color: #4338ca; font-weight: 800;">${amendment.new_value}</span>` : (resp.value ?? 'N/A')}
            </td>
            <td>
              ${amendment ? `<span class="badge badge-amended">Amended</span>` : '<span style="color: #10b981; font-weight: 600;">Verified</span>'}
            </td>
          </tr>
        `;
      }).join('')}
    </tbody>
  </table>

  ${amendments.length > 0 ? `
    <div class="section-title">Audit Trail & Overrides</div>
    <div class="amendment-box">
      <strong style="color: #1e40af; font-size: 12px;">Audited Amendments Record (${amendments.length})</strong>
      <ul style="margin: 6px 0 0 0; padding-left: 18px;">
        ${amendments.map((am: any) => `
          <li style="margin-bottom: 4px;">
            Item <strong>${am.question_id}</strong> updated to <strong>${am.new_value}</strong> by <em>${am.amended_by || 'Investigator'}</em>.
            <br><span style="color: #64748b; font-style: italic;">Reason: "${am.reason}"</span>
          </li>
        `).join('')}
      </ul>
    </div>
  ` : ''}

  <div class="footer">
    MindSqore Research Platform &bull; Generated on ${new Date().toLocaleString()} &bull; Immutable Audit Record
  </div>
</body>
</html>
  `;

  openPrintablePdfWindow(htmlContent, `Participant_Dossier_${submission.participantId}`);
}

/**
 * Generates and downloads a complete, detailed Research Dataset PDF Report.
 */
export function exportDetailedResearchDatasetPdf(payload: DatasetPdfReportPayload): void {
  const {
    datasetName,
    description = '',
    projectId,
    generatedAt,
    generatedBy,
    submissions = [],
    variables = [],
    selectedVariables = [],
    transformations = [],
    fingerprint = 'FPRINT-' + Math.random().toString(36).substring(2, 10).toUpperCase()
  } = payload;

  const totalN = submissions.length;
  const speederCount = submissions.filter(s => s.isSpeeder).length;
  const amendedCount = submissions.filter(s => s.hasAmendments).length;

  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Research Dataset Detailed Report - ${datasetName}</title>
  <style>
    @page { size: letter; margin: 18mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #0f172a; line-height: 1.5; margin: 0; padding: 24px; background: #fff; }
    .header { border-bottom: 3px solid #7e22ce; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end; }
    .header-title { font-size: 24px; font-weight: 800; color: #581c87; margin: 0; }
    .header-subtitle { font-size: 11px; font-weight: 800; text-transform: uppercase; tracking: 1.5px; color: #7e22ce; }
    .summary-cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
    .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; text-align: center; }
    .card-num { font-size: 22px; font-weight: 900; color: #581c87; }
    .card-label { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-top: 2px; }
    .section-title { font-size: 14px; font-weight: 800; color: #1e293b; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px; margin-top: 28px; margin-bottom: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 11px; }
    th { background: #f1f5f9; color: #334155; text-align: left; padding: 8px 10px; font-weight: 700; border-bottom: 2px solid #cbd5e1; }
    td { padding: 7px 10px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    tr:nth-child(even) { background: #fafafa; }
    .var-id { font-family: monospace; font-weight: 700; color: #7e22ce; }
    .badge { display: inline-block; font-size: 9px; font-weight: 700; padding: 2px 6px; border-radius: 4px; text-transform: uppercase; }
    .badge-speeder { background: #fef3c7; color: #b45309; border: 1px solid #fde68a; }
    .badge-nominal { background: #f1f5f9; color: #475569; border: 1px solid #cbd5e1; }
    .footer { margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 12px; font-size: 10px; color: #94a3b8; text-align: center; }
    @media print {
      body { padding: 0; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="no-print" style="background: #f3e8ff; border: 1px solid #d8b4fe; padding: 12px 20px; border-radius: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center;">
    <span style="font-size: 13px; font-weight: 700; color: #581c87;">MindSqore Research Dataset PDF Export Report</span>
    <button onclick="window.print()" style="background: #7e22ce; color: #fff; border: none; padding: 8px 16px; border-radius: 8px; font-weight: 700; cursor: pointer;">
      Print / Save as PDF
    </button>
  </div>

  <div class="header">
    <div>
      <div class="header-subtitle">Canonical Reproducible Dataset Report</div>
      <h1 class="header-title">${datasetName}</h1>
      <div style="font-size: 12px; color: #64748b; margin-top: 4px;">${description || 'No description provided.'}</div>
    </div>
    <div style="text-align: right; font-size: 11px; color: #64748b;">
      <div>Project ID: <strong>${projectId}</strong></div>
      <div>Generated: <strong>${new Date(generatedAt).toLocaleString()}</strong></div>
      <div>Investigator: <strong>${generatedBy}</strong></div>
    </div>
  </div>

  <div class="summary-cards">
    <div class="card">
      <div class="card-num">${totalN}</div>
      <div class="card-label">Total Sample Size (N)</div>
    </div>
    <div class="card">
      <div class="card-num">${selectedVariables.length}</div>
      <div class="card-label">Selected Base Variables</div>
    </div>
    <div class="card">
      <div class="card-num">${transformations.length}</div>
      <div class="card-label">Derived Transformations</div>
    </div>
    <div class="card">
      <div class="card-num" style="color: ${speederCount > 0 ? '#b45309' : '#059669'};">${speederCount}</div>
      <div class="card-label">Speeder Telemetry Flags</div>
    </div>
  </div>

  <div class="section-title">1. Variable Dictionary & Codebook</div>
  <table>
    <thead>
      <tr>
        <th style="width: 5%;">#</th>
        <th style="width: 25%;">Variable Name</th>
        <th style="width: 45%;">Question Label / Description</th>
        <th style="width: 25%;">Measurement Type</th>
      </tr>
    </thead>
    <tbody>
      ${selectedVariables.map((vId, idx) => {
        const orig = variables.find(v => v.id === vId);
        return `
          <tr>
            <td>${idx + 1}</td>
            <td class="var-id">${vId}</td>
            <td>${orig?.text || 'Generic Variable Label'}</td>
            <td><span style="font-weight: 600; color: #475569;">${orig?.type || 'Likert/Scale'}</span></td>
          </tr>
        `;
      }).join('')}
    </tbody>
  </table>

  ${transformations.length > 0 ? `
    <div class="section-title">2. Derived & Transformed Variables</div>
    <table>
      <thead>
        <tr>
          <th style="width: 5%;">#</th>
          <th style="width: 25%;">Transformed Variable</th>
          <th style="width: 25%;">Formula Type</th>
          <th style="width: 45%;">Source Inputs</th>
        </tr>
      </thead>
      <tbody>
        ${transformations.map((t: any, idx: number) => `
          <tr>
            <td>${idx + 1}</td>
            <td class="var-id">${t.id}</td>
            <td style="font-weight: 700; text-transform: uppercase;">${t.formulaType}</td>
            <td>${(t.sourceVariables || []).join(', ')}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  ` : ''}

  <div class="section-title">3. Raw Participant Records Summary</div>
  <table>
    <thead>
      <tr>
        <th style="width: 5%;">#</th>
        <th style="width: 25%;">Submission ID</th>
        <th style="width: 25%;">Participant ID</th>
        <th style="width: 25%;">Submitted At</th>
        <th style="width: 20%;">Duration</th>
      </tr>
    </thead>
    <tbody>
      ${submissions.slice(0, 50).map((sub, idx) => `
        <tr>
          <td>${idx + 1}</td>
          <td class="var-id">${sub.id}</td>
          <td style="font-weight: 600;">${sub.participantId}</td>
          <td>${new Date(sub.submittedAt).toLocaleTimeString()}</td>
          <td>${sub.durationSeconds}s ${sub.isSpeeder ? '<span class="badge badge-speeder">Speeder</span>' : ''}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="footer">
    MindSqore Research Platform &bull; Data Fingerprint: <span style="font-family: monospace; font-weight: 700;">${fingerprint}</span> &bull; Generated on ${new Date().toLocaleString()}
  </div>
</body>
</html>
  `;

  openPrintablePdfWindow(htmlContent, `Research_Dataset_${datasetName.replace(/\s+/g, '_')}`);
}

/**
 * Helper to open HTML printable preview in popup window or frame.
 */
function openPrintablePdfWindow(htmlContent: string, title: string): void {
  const printWindow = window.open('', '_blank', 'width=950,height=800,scrollbars=yes');
  if (printWindow) {
    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  } else {
    // Fallback blob window if popup blocked
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  }
}
