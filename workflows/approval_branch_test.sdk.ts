import { workflow, node, trigger, expr, newCredential } from '@n8n/workflow-sdk';

const manual = trigger({
  type: 'n8n-nodes-base.manualTrigger',
  version: 1,
  config: { name: 'Test Approval Branch' },
});

const readApps = node({
  type: 'n8n-nodes-base.googleSheets',
  version: 4.5,
  config: {
    name: 'Read Applications for Approvals',
    parameters: {
      documentId: { __rl: true, mode: 'id', value: '1_1ShmXRxPUj-cZY1ZoiWr-iK9NwUq2bypWFFs-VlWmg' },
      sheetName: { __rl: true, mode: 'name', value: 'Applications' },
      options: {},
    },
    credentials: { googleSheetsOAuth2Api: newCredential('ayosmart Sheet') },
  },
});

const filterDecided = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Filter Approval Decisions',
    parameters: {
      jsCode:
        "const rows = $input.all();\nfunction isSample(v) { return v === true || v === 1 || String(v).trim().toUpperCase() === 'TRUE'; }\nfunction isDecided(v) { const s = String(v ?? '').trim(); return s === 'Approved' || s === 'Rejected'; }\nconst decided = rows.filter((item) => {\n  const j = item.json;\n  if (isSample(j.is_sample)) return false;\n  if (!String(j.application_id ?? '').trim()) return false;\n  return isDecided(j.status);\n});\nconsole.log('Filter Approval Decisions: ' + decided.length + ' decided row(s)');\nreturn decided.map((item) => ({ json: item.json }));",
    },
  },
});

const readAudit = node({
  type: 'n8n-nodes-base.googleSheets',
  version: 4.5,
  config: {
    name: 'Read Audit Log',
    executeOnce: true,
    parameters: {
      documentId: { __rl: true, mode: 'id', value: '1_1ShmXRxPUj-cZY1ZoiWr-iK9NwUq2bypWFFs-VlWmg' },
      sheetName: { __rl: true, mode: 'name', value: 'Audit Log' },
      options: {},
    },
    credentials: { googleSheetsOAuth2Api: newCredential('ayosmart Sheet') },
  },
});

const filterUnlogged = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Filter Unlogged Approvals',
    parameters: {
      jsCode:
        "let decisions = [];\ntry { decisions = $('Filter Approval Decisions').all().map((i) => i.json); } catch (e) { decisions = []; }\nconst auditRows = $input.all().map((i) => i.json);\nconst logged = new Set();\nfor (const r of auditRows) {\n  if (String(r.stage || '').trim().toLowerCase() !== 'approval') continue;\n  const id = String(r.application_id || '').trim();\n  if (id) logged.add(id);\n}\nconst ts = new Date().toISOString();\nconst out = [];\nfor (const d of decisions) {\n  const id = String(d.application_id || '').trim();\n  if (!id || logged.has(id)) continue;\n  const status = String(d.status || '').trim();\n  const reviewer = String(d.reviewed_by ?? '').trim() || '(reviewer not recorded)';\n  const note = String(d.review_note ?? '').trim();\n  let detail = 'status set to ' + status + ' by ' + reviewer;\n  if (note) detail += ': ' + note;\n  out.push({ json: { timestamp: ts, application_id: id, developer_name: d.developer_name || '', stage: 'approval', detail, decision_source: 'Human', notes: '' } });\n}\nconsole.log('Filter Unlogged Approvals: ' + out.length + ' new approval(s)');\nreturn out;",
    },
  },
});

const appendApproval = node({
  type: 'n8n-nodes-base.googleSheets',
  version: 4.5,
  config: {
    name: 'Append Approval Rows',
    parameters: {
      operation: 'append',
      documentId: { __rl: true, mode: 'id', value: '1_1ShmXRxPUj-cZY1ZoiWr-iK9NwUq2bypWFFs-VlWmg' },
      sheetName: { __rl: true, mode: 'name', value: 'Audit Log' },
      columns: {
        mappingMode: 'defineBelow',
        value: {
          timestamp: expr('{{ $json.timestamp }}'),
          application_id: expr('{{ $json.application_id }}'),
          developer_name: expr('{{ $json.developer_name }}'),
          stage: expr('{{ $json.stage }}'),
          detail: expr('{{ $json.detail }}'),
          decision_source: expr('{{ $json.decision_source }}'),
          notes: expr('{{ $json.notes }}'),
        },
        schema: [
          { id: 'timestamp', displayName: 'timestamp', type: 'string' },
          { id: 'application_id', displayName: 'application_id', type: 'string' },
          { id: 'developer_name', displayName: 'developer_name', type: 'string' },
          { id: 'stage', displayName: 'stage', type: 'string' },
          { id: 'detail', displayName: 'detail', type: 'string' },
          { id: 'decision_source', displayName: 'decision_source', type: 'string' },
          { id: 'notes', displayName: 'notes', type: 'string' },
        ],
        attemptToConvertTypes: false,
        convertFieldsToString: false,
      },
      options: { cellFormat: 'USER_ENTERED' },
    },
    credentials: { googleSheetsOAuth2Api: newCredential('ayosmart Sheet') },
  },
});

export default workflow('approval-branch-test', 'Approval Branch Test')
  .add(manual)
  .to(readApps.to(filterDecided.to(readAudit.to(filterUnlogged.to(appendApproval)))));
