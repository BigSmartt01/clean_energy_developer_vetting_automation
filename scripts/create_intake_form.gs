/**
 * Apps Script bound to the Clean Energy Developer Vetting Tracker.
 *
 * Run createIntakeForm once. It adds developer_email on Applications if missing,
 * creates one validated form, and wires onIntakeSubmit.
 * Run createSampleDocs for the two test Google Docs.
 *
 * Do not use Form > Linked sheet.
 */
var TRACKER_ID = '1_1ShmXRxPUj-cZY1ZoiWr-iK9NwUq2bypWFFs-VlWmg';
var TRACKER_SHEET_NAME = 'Applications';
var SAMPLE_DOCS_FOLDER_ID = '1XvMFO4h9LCf2bETZuyp9B4F-TjabrcNC';
var FORM_TITLE = 'Clean Energy Developer Intake';

var NIGERIA_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT (Abuja)', 'Gombe',
  'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos',
  'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto',
  'Taraba', 'Yobe', 'Zamfara'
];

var QUESTION_TO_COLUMN = {
  'Developer name': 'developer_name',
  'Developer email': 'developer_email',
  'Organization': 'organization',
  'Project type': 'project_type',
  'Capacity (kW)': 'capacity_kw',
  'Region': 'region',
  'Document URLs': 'doc_urls'
};

function nameValidation_() {
  return FormApp.createTextValidation()
    .requireTextLengthGreaterThanOrEqualTo(3)
    .setHelpText('Enter a full name (at least 3 characters).')
    .build();
}

function emailValidation_() {
  return FormApp.createTextValidation()
    .requireTextIsEmail()
    .setHelpText('Enter a valid email address.')
    .build();
}

function orgValidation_() {
  return FormApp.createTextValidation()
    .requireTextLengthGreaterThanOrEqualTo(2)
    .setHelpText('Enter the organization name (at least 2 characters).')
    .build();
}

function capacityValidation_() {
  return FormApp.createTextValidation()
    .requireNumberGreaterThan(0)
    .setHelpText('Enter a number greater than 0 (kW).')
    .build();
}

function urlsValidation_() {
  return FormApp.createParagraphTextValidation()
    .requireTextContainsPattern('https?://')
    .setHelpText('Paste at least one http:// or https:// document link.')
    .build();
}

function trashOldIntakeForms_() {
  var files = DriveApp.getFilesByName(FORM_TITLE);
  while (files.hasNext()) {
    files.next().setTrashed(true);
  }
}

function trackerSpreadsheet_() {
  return SpreadsheetApp.openById(TRACKER_ID);
}

function applicationsSheet_() {
  var sheet = trackerSpreadsheet_().getSheetByName(TRACKER_SHEET_NAME);
  if (!sheet) throw new Error('Applications tab not found');
  return sheet;
}

function ensureEmailColumn() {
  var sheet = applicationsSheet_();
  var lastCol = Math.max(sheet.getLastColumn(), 1);
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var names = headers.map(function (h) { return String(h).trim(); });
  if (names.indexOf('developer_email') >= 0) return;
  var nameIdx = names.indexOf('developer_name');
  var afterCol = nameIdx >= 0 ? nameIdx + 1 : 1;
  sheet.insertColumnAfter(afterCol);
  sheet.getRange(1, afterCol + 1).setValue('developer_email');
}

function createIntakeForm() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  trashOldIntakeForms_();
  ensureEmailColumn();
  ensureSampleRow_(applicationsSheet_());

  var form = FormApp.create(FORM_TITLE);
  form.setDescription(
    'Submit developer details and comma-separated document URLs. ' +
    'Paste publicly reachable http(s) links (Google Doc export-as-text URLs work).'
  );
  form.setCollectEmail(true);
  form.setAllowResponseEdits(false);

  form.addTextItem()
    .setTitle('Developer name')
    .setHelpText('Full name of the developer contact')
    .setRequired(true)
    .setValidation(nameValidation_());
  form.addTextItem()
    .setTitle('Developer email')
    .setHelpText('Work email we can reach you on')
    .setRequired(true)
    .setValidation(emailValidation_());
  form.addTextItem()
    .setTitle('Organization')
    .setRequired(true)
    .setValidation(orgValidation_());
  form.addMultipleChoiceItem()
    .setTitle('Project type')
    .setChoiceValues(['Solar mini-grid', 'Solar C&I', 'Wind', 'Hydro', 'Hybrid'])
    .showOtherOption(true)
    .setRequired(true);
  form.addTextItem()
    .setTitle('Capacity (kW)')
    .setHelpText('Numeric capacity in kW, e.g. 12')
    .setRequired(true)
    .setValidation(capacityValidation_());
  form.addListItem()
    .setTitle('Region')
    .setHelpText('Nigeria state or FCT')
    .setChoiceValues(NIGERIA_STATES)
    .setRequired(true);
  form.addParagraphTextItem()
    .setTitle('Document URLs')
    .setHelpText('Comma-separated http(s) URLs. Google Doc export links work.')
    .setRequired(true)
    .setValidation(urlsValidation_());

  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'onIntakeSubmit') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('onIntakeSubmit').forForm(form).onFormSubmit().create();

  PropertiesService.getScriptProperties().setProperty('INTAKE_FORM_ID', form.getId());
  PropertiesService.getScriptProperties().setProperty('INTAKE_FORM_URL', form.getPublishedUrl());

  Logger.log('Form URL: ' + form.getPublishedUrl());
  Logger.log('Edit URL: ' + form.getEditUrl());
  ss.toast('Intake form created. Copy the Form URL from Logs.');
}

function createSampleDocs() {
  var folder = DriveApp.getFolderById(SAMPLE_DOCS_FOLDER_ID);

  var packs = [
    {
      name: 'Sunlight Developers Ltd - licensed 12kW pack',
      body:
        'Sunlight Developers Ltd - Solar Mini-Grid Pack\n\n' +
        'Organization: Sunlight Developers Ltd\n' +
        'Project type: Solar mini-grid\n' +
        'Installed capacity: 12 kW\n' +
        'Region: Kano State\n\n' +
        'Licensing\n' +
        'This developer is licensed by NERC for mini-grid operations. Licensing status: licensed.\n\n' +
        'Certifications\n' +
        'ISO 9001\n' +
        'NERC mini-grid permit\n'
    },
    {
      name: 'Harmattan Power - unlicensed 3kW pack',
      body:
        'Harmattan Power - Pilot Pack\n\n' +
        'Organization: Harmattan Power\n' +
        'Project type: Solar C&I\n' +
        'Installed capacity: 3 kW\n' +
        'Region: Lagos\n\n' +
        'Licensing\n' +
        'No NERC permit is on file. Licensing status: unlicensed.\n\n' +
        'Certifications\n' +
        'None listed.\n'
    }
  ];

  packs.forEach(function (pack) {
    var doc = DocumentApp.create(pack.name);
    doc.getBody().setText(pack.body);
    doc.saveAndClose();
    var file = DriveApp.getFileById(doc.getId());
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    folder.addFile(file);
    DriveApp.getRootFolder().removeFile(file);
    var exportUrl = 'https://docs.google.com/document/d/' + doc.getId() + '/export?format=txt';
    Logger.log(pack.name);
    Logger.log('Edit: ' + doc.getUrl());
    Logger.log('Paste in form: ' + exportUrl);
  });
}

function headerMap_(sheet) {
  var lastCol = Math.max(sheet.getLastColumn(), 1);
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var map = {};
  headers.forEach(function (h, i) {
    map[String(h).trim()] = i;
  });
  return { headers: headers, map: map, lastCol: lastCol };
}

function col_(map, name) {
  if (!map.hasOwnProperty(name)) throw new Error('Missing column: ' + name);
  return map[name];
}

function ensureSampleRow_(sheet) {
  var meta = headerMap_(sheet);
  var sampleIdx = meta.map.is_sample;
  var nameIdx = meta.map.developer_name;
  var orgIdx = meta.map.organization;
  if (sampleIdx == null || nameIdx == null) return;
  var row2 = sheet.getRange(2, 1, 1, meta.lastCol).getValues()[0];
  var isSample = row2[sampleIdx] === true || String(row2[sampleIdx]).toUpperCase() === 'TRUE';
  var nameEmpty = !String(row2[nameIdx] || '').trim();
  if (isSample && nameEmpty) {
    if (meta.map.application_id != null) row2[meta.map.application_id] = 'sample-jane-doe';
    row2[nameIdx] = 'Jane Doe';
    if (meta.map.developer_email != null) row2[meta.map.developer_email] = 'jane.doe@example.com';
    if (orgIdx != null) row2[orgIdx] = 'SAMPLE - DO NOT PROCESS';
    if (meta.map.project_type != null) row2[meta.map.project_type] = 'Solar mini-grid';
    if (meta.map.capacity_kw != null) row2[meta.map.capacity_kw] = 12;
    if (meta.map.region != null) row2[meta.map.region] = 'Kano';
    if (meta.map.status != null) row2[meta.map.status] = 'Pending Review';
    row2[sampleIdx] = true;
    sheet.getRange(2, 1, 1, meta.lastCol).setValues([row2]);
  }
}

function firstEmptyApplicationRow_(sheet) {
  var meta = headerMap_(sheet);
  var nameIdx = col_(meta.map, 'developer_name');
  var sampleIdx = meta.map.is_sample;
  var max = sheet.getMaxRows();
  var values = sheet.getRange(2, 1, max - 1, meta.lastCol).getValues();
  for (var i = 0; i < values.length; i++) {
    var name = String(values[i][nameIdx] || '').trim();
    var sample = sampleIdx == null ? false : (values[i][sampleIdx] === true || String(values[i][sampleIdx]).toUpperCase() === 'TRUE');
    if (!name && !sample) return i + 2;
  }
  throw new Error('Applications has no empty row. Clear leftover is_sample FALSE filler rows.');
}

function onIntakeSubmit(e) {
  if (!e || !e.response) {
    throw new Error('onIntakeSubmit needs the form-submit event. Do not run it from the editor.');
  }
  var sheet = applicationsSheet_();
  ensureEmailColumn();
  sheet = applicationsSheet_();
  ensureSampleRow_(sheet);

  var answers = {};
  e.response.getItemResponses().forEach(function (ir) {
    var title = ir.getItem().getTitle();
    var column = QUESTION_TO_COLUMN[title] || title;
    answers[column] = String(ir.getResponse() || '').trim();
  });
  if (!answers.developer_email) {
    try {
      answers.developer_email = String(e.response.getRespondentEmail() || '').trim();
    } catch (err) {}
  }
  answers.application_id = Utilities.getUuid();
  answers.is_sample = false;

  var meta = headerMap_(sheet);
  var rowNumber = firstEmptyApplicationRow_(sheet);
  var row = sheet.getRange(rowNumber, 1, 1, meta.lastCol).getValues()[0];
  meta.headers.forEach(function (h, i) {
    var key = String(h).trim();
    if (answers.hasOwnProperty(key)) row[i] = answers[key];
  });
  sheet.getRange(rowNumber, 1, 1, meta.lastCol).setValues([row]);
  Logger.log('Wrote application_id ' + answers.application_id + ' to row ' + rowNumber + ' (' + (answers.developer_name || '') + ')');
}
