/**
 * Nhận kết quả bài làm từ trang https://hansoso19.github.io/ielts-practice/
 * và ghi vào file Google Sheet của từng lớp.
 *
 * Cài đặt (chỉ 1 lần): chạy hàm setup(), rồi Deploy > New deployment > Web app
 * (Execute as: Me, Who has access: Anyone). Dán URL /exec vào ENDPOINT trong results.js.
 */
var PARENT_FOLDER_ID = '1ZWzObGpic90VoFZxZZKFwhUVd2ifQW1M';
var CLASSES = ['IELTS 1-86', 'IELTS 2-77', 'IELTS 2-70', 'IELTS 3-68'];
var TITLE = 'Kết quả luyện tập - ';
var PRIVATE_FOLDER = 'Kết quả luyện tập học viên (riêng)'; // trong thư mục My Class (ngoài các lớp), không chia sẻ cho học viên
var T_DATA = 'Dữ liệu', T_L = 'Listening', T_R = 'Reading', T_SUM = 'Tổng quan';
var DATA_HEAD = ['Thời gian', 'Học viên', 'Kỹ năng', 'Bài', 'Chế độ', 'Đúng', 'Tổng', '%', 'Thời gian làm', 'Câu sai (bạn trả lời → đáp án)', 'Trang'];
var SUM_HEAD = ['Học viên', 'Số bài Listening', 'TB Listening %', 'Số bài Reading', 'TB Reading %', 'Lần nộp gần nhất'];

function norm_(s) { return String(s || '').toLowerCase().replace(/\s+/g, ''); }

/* ---------- cài đặt ---------- */
function setup() {
  var props = PropertiesService.getScriptProperties();
  var out = [];
  CLASSES.concat(['Khác']).forEach(function (cls) {
    var key = 'SS_' + norm_(cls), id = props.getProperty(key), ss = null;
    if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
    if (!ss) {
      ss = SpreadsheetApp.create(TITLE + cls);
      DriveApp.getFileById(ss.getId()).moveTo(privateFolder_());
      props.setProperty(key, ss.getId());
    }
    build_(ss);
    out.push(cls + ': ' + ss.getUrl());
  });
  Logger.log(out.join('\n'));
  return out;
}

function build_(ss) {
  var first = ss.getSheets()[0];
  var sum = ss.getSheetByName(T_SUM) || first.setName(T_SUM);
  head_(sum, SUM_HEAD, [180, 120, 120, 120, 120, 150]);
  [T_L, T_R].forEach(function (n) {
    var sh = ss.getSheetByName(n) || ss.insertSheet(n);
    if (!sh.getRange(1, 1).getValue()) head_(sh, ['Học viên'], [180]);
    sh.setFrozenColumns(1);
  });
  var d = ss.getSheetByName(T_DATA) || ss.insertSheet(T_DATA);
  head_(d, DATA_HEAD, [140, 160, 80, 90, 80, 50, 50, 50, 90, 420, 200]);
  d.getRange('J:J').setWrap(true);
  if (!d.getFilter()) d.getRange(1, 1, Math.max(2, d.getMaxRows()), DATA_HEAD.length).createFilter();
  ss.setActiveSheet(sum);
}

function head_(sh, head, widths) {
  sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#1e3a8a').setFontColor('#ffffff').setVerticalAlignment('middle');
  sh.setFrozenRows(1);
  (widths || []).forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
}

function privateFolder_() {
  var places = [DriveApp.getFolderById(PARENT_FOLDER_ID), DriveApp.getRootFolder()];
  for (var i = 0; i < places.length; i++) { var it = places[i].getFoldersByName(PRIVATE_FOLDER); if (it.hasNext()) return it.next(); }
  return places[0].createFolder(PRIVATE_FOLDER);
}

/* Chuyển các file kết quả vào thư mục riêng (học viên không xem được) và báo quyền chia sẻ. */
function moveToPrivate() {
  var dest = privateFolder_(), props = PropertiesService.getScriptProperties().getProperties(), out = [];
  out.push('Thư mục: ' + dest.getUrl() + ' | chia sẻ: ' + dest.getSharingAccess() + ' | người xem/sửa: ' + dest.getEditors().concat(dest.getViewers()).map(function (u) { return u.getEmail(); }).join(', '));
  Object.keys(props).forEach(function (k) {
    if (k.indexOf('SS_') !== 0) return;
    var f = DriveApp.getFileById(props[k]);
    f.moveTo(dest);
    var who = f.getEditors().concat(f.getViewers()).map(function (u) { return u.getEmail(); });
    out.push(f.getName() + ' | chia sẻ: ' + f.getSharingAccess() + ' | người xem/sửa: ' + (who.join(', ') || '(chỉ chủ sở hữu)'));
  });
  Logger.log(out.join('\n'));
}

/* ---------- nhận dữ liệu ---------- */
function doGet() { return ContentService.createTextOutput('OK - IELTS results endpoint'); }

function doPost(e) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var d = JSON.parse(e.postData.contents);
    record_(d);
    return ContentService.createTextOutput(JSON.stringify({ ok: true }));
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }));
  } finally { lock.releaseLock(); }
}

function ssFor_(cls) {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SS_' + norm_(cls)) || props.getProperty('SS_' + norm_('Khác'));
  return SpreadsheetApp.openById(id);
}

function record_(d) {
  var name = String(d.name || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!name) return;
  var ss = ssFor_(d.cls), skill = d.skill === 'Listening' ? T_L : T_R;
  var lesson = String(d.lesson || '').slice(0, 40), c = +d.correct || 0, t = +d.total || 0;
  var pct = t ? Math.round(c * 100 / t) : 0, when = new Date();
  var secs = +d.secs || 0, dur = secs ? Math.floor(secs / 60) + ':' + ('0' + (secs % 60)).slice(-2) : '';
  var wrong = (d.wrong || []).map(String).join('\n').slice(0, 4000);

  // 1) Dữ liệu: mỗi lần nộp 1 dòng
  ss.getSheetByName(T_DATA).appendRow([when, name, d.skill, lesson, d.mode || '', c, t, pct, dur, wrong || '—', String(d.page || '').slice(0, 120)]);

  // 2) Bảng học viên × bài: điểm lần làm gần nhất, ghi chú = câu sai
  var sh = ss.getSheetByName(skill), row = rowFor_(sh, name), col = colFor_(sh, lesson);
  var cell = sh.getRange(row, col);
  cell.setNumberFormat('@').setValue(c + '/' + t).setHorizontalAlignment('center')
    .setBackground(pct >= 80 ? '#c8e6c9' : pct >= 60 ? '#fff3c4' : '#f8cdd0')
    .setNote(Utilities.formatDate(when, Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm') + ' · ' + (d.mode || '') + ' · ' + pct + '%' + (wrong ? '\nCâu sai:\n' + wrong : '\nĐúng hết'));

  // 3) Tổng quan
  summary_(ss, name, when);
}

function rowFor_(sh, name) {
  var last = sh.getLastRow(), key = norm_(name);
  if (last > 1) {
    var v = sh.getRange(2, 1, last - 1, 1).getValues();
    for (var i = 0; i < v.length; i++) if (norm_(v[i][0]) === key) return i + 2;
  }
  sh.getRange(last + 1, 1).setValue(name);
  return last + 1;
}

function lessonKey_(s) {
  var m = /C(\d+)\s*T(\d+)\s*P\D*(\d+)/i.exec(s);
  return m ? (+m[1]) * 1000 + (+m[2]) * 10 + (+m[3]) : 999999;
}

function colFor_(sh, lesson) {
  var lastC = Math.max(1, sh.getLastColumn());
  var head = sh.getRange(1, 1, 1, lastC).getValues()[0], k = lessonKey_(lesson);
  for (var i = 1; i < head.length; i++) if (head[i] === lesson) return i + 1;
  var at = head.length + 1;
  for (var j = 1; j < head.length; j++) if (lessonKey_(head[j]) > k) { at = j + 1; break; }
  if (at <= head.length) sh.insertColumnBefore(at);
  sh.getRange(1, at).setValue(lesson).setFontWeight('bold').setBackground('#1e3a8a').setFontColor('#ffffff').setHorizontalAlignment('center');
  sh.setColumnWidth(at, 90);
  return at;
}

function stats_(sh, name) {
  var last = sh.getLastRow(), lc = sh.getLastColumn(), key = norm_(name);
  if (last < 2 || lc < 2) return [0, ''];
  var v = sh.getRange(2, 1, last - 1, lc).getDisplayValues();
  for (var i = 0; i < v.length; i++) if (norm_(v[i][0]) === key) {
    var n = 0, s = 0;
    for (var j = 1; j < lc; j++) {
      var m = /^(\d+)\/(\d+)$/.exec(String(v[i][j]));
      if (m && +m[2]) { n++; s += (+m[1]) / (+m[2]); }
    }
    return [n, n ? Math.round(s * 100 / n) : ''];
  }
  return [0, ''];
}

function summary_(ss, name, when) {
  var sum = ss.getSheetByName(T_SUM), row = rowFor_(sum, name);
  var l = stats_(ss.getSheetByName(T_L), name), r = stats_(ss.getSheetByName(T_R), name);
  sum.getRange(row, 2, 1, 5).setValues([[l[0], l[1], r[0], r[1], when]]);
  sum.getRange(row, 6).setNumberFormat('dd/MM/yyyy HH:mm');
  [[3, l[1]], [5, r[1]]].forEach(function (p) {
    sum.getRange(row, p[0]).setBackground(p[1] === '' ? null : p[1] >= 80 ? '#c8e6c9' : p[1] >= 60 ? '#fff3c4' : '#f8cdd0');
  });
}

/* Thử nhanh trong trình soạn thảo: chạy testRecord() rồi mở file lớp IELTS 2-77. */
function testRecord() {
  record_({ name: 'Học viên thử', cls: 'IELTS 2-77', skill: 'Reading', lesson: 'C17 T1 Ps1', mode: 'Practice', correct: 9, total: 13, secs: 1100, wrong: ['Q3: true → FALSE'], page: 'test' });
}

/* Xem quyền chia sẻ của thư mục My Class (không thay đổi gì). */
function checkMyClass() {
  var f = DriveApp.getFolderById(PARENT_FOLDER_ID);
  var ed = f.getEditors().map(function (u) { return u.getEmail(); }), vw = f.getViewers().map(function (u) { return u.getEmail(); });
  Logger.log('Tên: ' + f.getName() + ' | chủ: ' + f.getOwner().getEmail() + ' | link: ' + f.getSharingAccess() + '/' + f.getSharingPermission() + ' | số người sửa: ' + ed.length + ' | số người xem: ' + vw.length + '\nSửa: ' + ed.join(', ') + '\nXem: ' + vw.join(', '));
}

/* Đưa thư mục kết quả riêng vào trong My Class (không vào lớp nào). */
function moveIntoMyClass() {
  checkMyClass();
  var parent = DriveApp.getFolderById(PARENT_FOLDER_ID), dest = privateFolder_();
  dest.moveTo(parent);
  var who = dest.getEditors().concat(dest.getViewers()).map(function (u) { return u.getEmail(); });
  Logger.log('Đã chuyển: ' + dest.getName() + ' -> ' + parent.getName() + ' | link: ' + dest.getSharingAccess() + ' | số người xem/sửa: ' + who.length);
}
