/**
 * Quiz Battle K — Google Apps Script (Web App)
 *
 * 역할:
 *  1) Google Drive 지정 폴더에 문제 세트 JSON 저장/조회/삭제 (sets/ 하위 폴더)
 *  2) 문제 이미지 업로드 및 보기 권한 부여 (images/ 하위 폴더)
 *  3) 기존 Google Sheets 결과 기록(save_result) 및 문제 백업(save_question_set) 유지
 *
 * 배포 방법:
 *  1) script.google.com 프로젝트의 Code.gs에 이 코드 전체 붙여넣기
 *  2) (선택) 프로젝트 설정 → 스크립트 속성에 ROOT_FOLDER_ID 등록
 *  3) 배포 → 배포 관리 → 연필 아이콘 → 버전: "새 버전" → 배포
 *     - 실행 사용자: 나
 *     - 액세스 권한: 모든 사용자
 */

var DEFAULT_ROOT_FOLDER_ID = '1pSDQWLRiEzoNH9Ur7GtmIzEfyOxs8Vrm';
var SETS_FOLDER_NAME = 'sets';
var IMAGES_FOLDER_NAME = 'images';
var RESULTS_FOLDER_NAME = 'results';
var RESULTS_INDEX_FILE = '_index.json';
var MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB

// ─── 유틸리티 ────────────────────────────────────────────────────────────────

function getRootFolderId_() {
  var props = PropertiesService.getScriptProperties();
  return props.getProperty('ROOT_FOLDER_ID') || DEFAULT_ROOT_FOLDER_ID;
}

function getOrCreateSubFolder_(parentFolder, name) {
  var iter = parentFolder.getFoldersByName(name);
  if (iter.hasNext()) {
    return iter.next();
  }
  return parentFolder.createFolder(name);
}

function getDataFolders_() {
  var root = DriveApp.getFolderById(getRootFolderId_());
  return {
    root: root,
    sets: getOrCreateSubFolder_(root, SETS_FOLDER_NAME),
    images: getOrCreateSubFolder_(root, IMAGES_FOLDER_NAME),
    results: getOrCreateSubFolder_(root, RESULTS_FOLDER_NAME),
  };
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function sanitizeId_(raw) {
  return String(raw || '').replace(/[^a-zA-Z0-9_-]/g, '');
}

function sanitizeFileName_(raw) {
  var name = String(raw || '')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (name.length > 40) {
    name = name.slice(0, 40);
  }
  return name || '문제세트';
}

function buildSetFileName_(title) {
  var stamp = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyMMdd_HHmm');
  return sanitizeFileName_(title) + '_' + stamp + '.json';
}

function findSetFile_(setsFolder, safeSetId) {
  // 기존 {setId}.json 파일명 하위 호환 우선 조회
  var legacyIter = setsFolder.getFilesByName(safeSetId + '.json');
  while (legacyIter.hasNext()) {
    var legacyFile = legacyIter.next();
    if (!legacyFile.isTrashed()) {
      return legacyFile;
    }
  }
  // 세트명_날짜_시각.json 파일 내부 id 기준 조회
  var iter = setsFolder.getFilesByType('application/json');
  while (iter.hasNext()) {
    var file = iter.next();
    if (file.isTrashed()) continue;
    try {
      var parsed = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
      if (parsed && String(parsed.id || '') === safeSetId) {
        return file;
      }
    } catch (err) {
      // 손상된 JSON은 건너뜀
    }
  }
  return null;
}

function getOrCreateSheet_(name, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) return null;
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (headers && headers.length > 0) {
      sheet.appendRow(headers);
    }
  }
  return sheet;
}

// ─── GET (조회) ──────────────────────────────────────────────────────────────

function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    var action = params.action || 'ping';

    if (action === 'ping') {
      var folders = getDataFolders_();
      return jsonResponse_({
        ok: true,
        service: 'Quiz Battle K GAS',
        rootFolderName: folders.root.getName(),
        setsFolderId: folders.sets.getId(),
        imagesFolderId: folders.images.getId(),
        timestamp: new Date().toISOString(),
      });
    }

    if (action === 'list_sets') {
      return jsonResponse_(listSets_());
    }

    if (action === 'get_set') {
      var setId = sanitizeId_(params.setId);
      if (!setId) {
        return jsonResponse_({ ok: false, error: 'setId 파라미터가 필요합니다.' });
      }
      return jsonResponse_(getSet_(setId));
    }

    if (action === 'list_results') {
      return jsonResponse_(listResults_());
    }

    if (action === 'get_result') {
      var fileId = sanitizeId_(params.fileId);
      if (!fileId) {
        return jsonResponse_({ ok: false, error: 'fileId 파라미터가 필요합니다.' });
      }
      return jsonResponse_(getResult_(fileId));
    }

    return jsonResponse_({ ok: false, error: '알 수 없는 action: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

// ─── POST (저장/수정/삭제/업로드) ───────────────────────────────────────────

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var body = JSON.parse(raw);
    var action = body.action || '';

    if (action === 'verify_teacher_pin') {
      return jsonResponse_(verifyTeacherPin_(body));
    }

    if (action === 'save_set') {
      return jsonResponse_(saveSet_(body));
    }

    if (action === 'delete_set') {
      return jsonResponse_(deleteSet_(body));
    }

    if (action === 'upload_image') {
      return jsonResponse_(uploadImage_(body));
    }

    if (action === 'save_result') {
      return jsonResponse_(saveResultToSheet_(body));
    }

    if (action === 'save_result_detail') {
      return jsonResponse_(saveResultDetail_(body));
    }

    if (action === 'delete_result') {
      return jsonResponse_(deleteResult_(body));
    }

    if (action === 'save_question_set') {
      return jsonResponse_(saveQuestionSetToSheet_(body));
    }

    return jsonResponse_({ ok: false, error: '알 수 없는 action: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// ─── 교사 PIN 검증 ───────────────────────────────────────────────────────────

function verifyTeacherPin_(body) {
  var expected = String(PropertiesService.getScriptProperties().getProperty('TEACHER_PIN') || '').trim();
  if (!expected) {
    return {
      ok: false,
      error: 'Apps Script 스크립트 속성에 TEACHER_PIN이 설정되지 않았습니다.',
    };
  }
  var input = String(body.pin || '').trim();
  if (!input || input !== expected) {
    return { ok: false, error: 'PIN이 일치하지 않습니다.' };
  }
  return { ok: true };
}

// ─── Drive JSON 문제 세트 CRUD ───────────────────────────────────────────────

function listSets_() {
  var folders = getDataFolders_();
  var iter = folders.sets.getFilesByType('application/json');
  var sets = [];

  while (iter.hasNext()) {
    var file = iter.next();
    if (file.isTrashed()) continue;
    try {
      var parsed = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
      sets.push({
        id: parsed.id || file.getName().replace(/\.json$/i, ''),
        title: parsed.title || '제목 없음',
        description: parsed.description || '',
        questionCount: Array.isArray(parsed.questions) ? parsed.questions.length : 0,
        createdAt: parsed.createdAt || file.getDateCreated().toISOString(),
        updatedAt: parsed.updatedAt || file.getLastUpdated().toISOString(),
        fileId: file.getId(),
      });
    } catch (parseErr) {
      // 손상된 JSON 파일은 목록에서 건너뜀
    }
  }

  sets.sort(function (a, b) {
    return String(b.updatedAt).localeCompare(String(a.updatedAt));
  });

  return { ok: true, sets: sets };
}

function getSet_(safeSetId) {
  var folders = getDataFolders_();
  var file = findSetFile_(folders.sets, safeSetId);
  if (!file || file.isTrashed()) {
    return { ok: false, error: '문제 세트를 찾을 수 없습니다.' };
  }

  var data = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
  return { ok: true, set: data, fileId: file.getId() };
}

function saveSet_(body) {
  var safeSetId = sanitizeId_(body.id || body.setId);
  if (!safeSetId) {
    return { ok: false, error: '유효한 id가 필요합니다.' };
  }

  var now = new Date().toISOString();
  var folders = getDataFolders_();
  var existing = findSetFile_(folders.sets, safeSetId);

  var payload = {
    schemaVersion: 1,
    id: safeSetId,
    title: String(body.title || '제목 없음'),
    description: body.description ? String(body.description) : '',
    questions: Array.isArray(body.questions) ? body.questions : [],
    createdAt: body.createdAt || (existing ? existing.getDateCreated().toISOString() : now),
    updatedAt: now,
  };

  var jsonText = JSON.stringify(payload, null, 2);
  var fileName = buildSetFileName_(payload.title);

  if (existing && !existing.isTrashed()) {
    existing.setContent(jsonText);
    existing.setName(fileName);
    return { ok: true, id: safeSetId, fileId: existing.getId(), fileName: fileName, updatedAt: now };
  }

  var blob = Utilities.newBlob(jsonText, 'application/json', fileName);
  var created = folders.sets.createFile(blob);
  return { ok: true, id: safeSetId, fileId: created.getId(), fileName: fileName, updatedAt: now };
}

function deleteSet_(body) {
  var safeSetId = sanitizeId_(body.id || body.setId);
  if (!safeSetId) {
    return { ok: false, error: '유효한 id가 필요합니다.' };
  }

  var folders = getDataFolders_();
  var iter = folders.sets.getFilesByType('application/json');
  var deleted = 0;

  while (iter.hasNext()) {
    var file = iter.next();
    if (file.isTrashed()) continue;
    var matchByName = file.getName() === (safeSetId + '.json');
    var matchById = false;
    if (!matchByName) {
      try {
        var parsed = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
        matchById = Boolean(parsed && String(parsed.id || '') === safeSetId);
      } catch (err) {
        matchById = false;
      }
    }
    if (matchByName || matchById) {
      file.setTrashed(true);
      deleted++;
    }
  }

  return { ok: true, id: safeSetId, deletedCount: deleted };
}

// ─── Drive 이미지 업로드 ─────────────────────────────────────────────────────

function uploadImage_(body) {
  var rawData = String(body.dataUrl || body.base64Data || '');
  if (!rawData) {
    return { ok: false, error: '이미지 데이터가 없습니다.' };
  }

  var mimeType = String(body.mimeType || '');
  var base64Part = rawData;

  var match = rawData.match(/^data:([^;]+);base64,(.+)$/);
  if (match) {
    mimeType = match[1];
    base64Part = match[2];
  }

  if (!mimeType || mimeType.indexOf('image/') !== 0) {
    return { ok: false, error: '이미지 파일만 업로드할 수 있습니다.' };
  }

  var bytes = Utilities.base64Decode(base64Part);
  if (bytes.length > MAX_IMAGE_BYTES) {
    return { ok: false, error: '이미지 크기는 5MB 이하만 가능합니다.' };
  }

  var extMap = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/gif': 'gif',
    'image/webp': 'webp',
    'image/svg+xml': 'svg',
  };
  var ext = extMap[mimeType] || 'png';
  var safeName = String(body.fileName || ('img_' + Date.now())).replace(/[^a-zA-Z0-9._-]/g, '_');
  if (safeName.indexOf('.') === -1) {
    safeName = safeName + '.' + ext;
  }

  var folders = getDataFolders_();
  var blob = Utilities.newBlob(bytes, mimeType, safeName);
  var file = folders.images.createFile(blob);

  // 학생 크롬북에서 <img>로 바로 불러올 수 있도록 링크 보기 권한만 부여
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  var fileId = file.getId();
  return {
    ok: true,
    fileId: fileId,
    fileName: safeName,
    url: 'https://lh3.googleusercontent.com/d/' + fileId,
    viewUrl: file.getUrl(),
  };
}

// ─── 기존 Google Sheets 연동 유지 ────────────────────────────────────────────

function saveResultToSheet_(body) {
  var sheet = getOrCreateSheet_('게임결과', [
    'No', '저장시각', '세션ID', '문제세트', '게임모드', '순위', '닉네임', '점수', '골드', '응답JSON',
  ]);
  if (!sheet) {
    return { ok: false, error: '연결된 Google Sheets가 없습니다.' };
  }

  // 기존 A열(No) 최댓값 + 1 계산 (첫 경기면 1)
  var lastRow = sheet.getLastRow();
  var nextNo = 1;
  if (lastRow > 1) {
    var noValues = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    var maxNo = 0;
    for (var i = 0; i < noValues.length; i++) {
      var n = Number(noValues[i][0]);
      if (isFinite(n) && n > maxNo) {
        maxNo = n;
      }
    }
    nextNo = maxNo + 1;
  }

  var players = Array.isArray(body.players) ? body.players : [];
  var savedAt = body.savedAt || new Date().toISOString();

  players.forEach(function (p, idx) {
    sheet.appendRow([
      idx === 0 ? nextNo : '',
      savedAt,
      body.sessionId || '',
      body.questionSetTitle || '',
      body.gameMode || '',
      idx + 1,
      p.nickname || '',
      p.score || 0,
      p.gold || 0,
      JSON.stringify(p.answers || {}),
    ]);
  });

  return { ok: true, no: nextNo, rows: players.length };
}

function saveQuestionSetToSheet_(body) {
  var sheet = getOrCreateSheet_('문제세트백업', [
    '저장시각', '세트ID', '제목', '번호', '유형', '문제내용', '제한시간', '배점', '선택지JSON', '정답', '이미지URL',
  ]);
  if (!sheet) {
    return { ok: false, error: '연결된 Google Sheets가 없습니다.' };
  }

  var questions = Array.isArray(body.questions) ? body.questions : [];
  var savedAt = body.savedAt || new Date().toISOString();

  questions.forEach(function (q, idx) {
    sheet.appendRow([
      savedAt,
      body.setId || '',
      body.title || '',
      q.orderIndex || (idx + 1),
      q.type || '',
      q.content || '',
      q.timeLimit || 20,
      q.points || 100,
      JSON.stringify(q.choices || []),
      q.correctAnswer || '',
      q.imageUrl || '',
    ]);
  });

  return { ok: true, rows: questions.length };
}

// ─── Drive JSON 상세 게임 결과 (results/ 하위 폴더 + _index.json) ───────────

function findResultsIndexFile_(resultsFolder) {
  var iter = resultsFolder.getFilesByName(RESULTS_INDEX_FILE);
  while (iter.hasNext()) {
    var f = iter.next();
    if (!f.isTrashed()) return f;
  }
  return null;
}

function readResultsIndex_(resultsFolder) {
  var file = findResultsIndexFile_(resultsFolder);
  if (!file) return [];
  try {
    var parsed = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

function writeResultsIndex_(resultsFolder, items) {
  var file = findResultsIndexFile_(resultsFolder);
  var json = JSON.stringify(items);
  if (file) {
    file.setContent(json);
  } else {
    resultsFolder.createFile(RESULTS_INDEX_FILE, json, MimeType.PLAIN_TEXT);
  }
}

function saveResultDetail_(body) {
  var folders = getDataFolders_();
  var title = String(body.questionSetTitle || '문제세트');
  var savedAt = body.savedAt || new Date().toISOString();
  var fileName = buildSetFileName_(title);

  var payload = {
    sessionId: String(body.sessionId || ''),
    questionSetId: String(body.questionSetId || ''),
    questionSetTitle: title,
    gameMode: String(body.gameMode || 'classic'),
    savedAt: savedAt,
    questionCount: Number(body.questionCount || 0),
    playerCount: Number(body.playerCount || 0),
    avgAccuracy: (body.avgAccuracy === null || body.avgAccuracy === undefined) ? null : Number(body.avgAccuracy),
    questions: Array.isArray(body.questions) ? body.questions : [],
    players: Array.isArray(body.players) ? body.players : [],
  };

  var file = folders.results.createFile(fileName, JSON.stringify(payload), MimeType.PLAIN_TEXT);
  var fileId = file.getId();

  var indexItem = {
    fileId: fileId,
    fileName: fileName,
    sessionId: payload.sessionId,
    questionSetTitle: payload.questionSetTitle,
    gameMode: payload.gameMode,
    savedAt: payload.savedAt,
    questionCount: payload.questionCount,
    playerCount: payload.playerCount,
    avgAccuracy: payload.avgAccuracy,
  };

  var index = readResultsIndex_(folders.results);
  // 동일 sessionId 재저장 시 기존 목차 항목 교체
  index = index.filter(function (item) {
    return item && item.sessionId !== payload.sessionId;
  });
  index.unshift(indexItem);
  writeResultsIndex_(folders.results, index);

  return { ok: true, fileId: fileId, fileName: fileName };
}

function listResults_() {
  var folders = getDataFolders_();
  var index = readResultsIndex_(folders.results);
  index.sort(function (a, b) {
    return String(b.savedAt || '').localeCompare(String(a.savedAt || ''));
  });
  return { ok: true, results: index };
}

function getResult_(safeFileId) {
  var file = DriveApp.getFileById(safeFileId);
  if (!file || file.isTrashed()) {
    return { ok: false, error: '결과 파일을 찾을 수 없습니다.' };
  }
  var data = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
  return { ok: true, result: data, fileId: file.getId() };
}

function deleteResult_(body) {
  var fileId = sanitizeId_(body.fileId);
  if (!fileId) {
    return { ok: false, error: 'fileId가 필요합니다.' };
  }
  var folders = getDataFolders_();
  try {
    var file = DriveApp.getFileById(fileId);
    if (file && !file.isTrashed()) {
      file.setTrashed(true);
    }
  } catch (err) {
    // 이미 삭제된 파일은 목차에서만 제거
  }
  var index = readResultsIndex_(folders.results).filter(function (item) {
    return item && item.fileId !== fileId;
  });
  writeResultsIndex_(folders.results, index);
  return { ok: true, deletedFileId: fileId };
}
