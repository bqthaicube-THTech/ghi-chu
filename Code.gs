// Sổ ghi chú: lưu ghi chú vào Google Sheet này để web đồng bộ giữa các máy.
// 1. Đổi mã PIN bên dưới (4 đến 12 chữ số, đừng dùng mã dễ đoán).
// 2. Bấm Triển khai > Triển khai mới > Ứng dụng web. Thực thi với tư cách: Tôi. Ai có quyền truy cập: Bất kỳ ai.
const MA_PIN = '0000';

const COT = ['Mã', 'Cập nhật', 'Ngày ghi', 'Danh mục', 'Nội dung', 'Ghi thêm', 'Trạng thái', 'Dữ liệu'];
const ID = /^[\w-]{1,60}$/;

function trang_(ten, cot) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(ten);
  if (!s) {
    s = ss.insertSheet(ten);
    s.getRange(1, 1, 1, cot.length).setValues([cot]).setFontWeight('bold');
    s.setFrozenRows(1);
  }
  return s;
}
const ghiChu_ = () => trang_('Ghi chú', COT);
const daXoa_ = () => trang_('Đã xóa', ['Mã', 'Lúc xóa']);

function bang_(s) {
  const n = s.getLastRow() - 1;
  return n > 0 ? s.getRange(2, 1, n, s.getLastColumn()).getValues() : [];
}

function tra_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    const q = JSON.parse(e.postData.contents);
    const p = PropertiesService.getScriptProperties();
    if (Date.now() < Number(p.getProperty('khoa') || 0)) return tra_({ loi: 'KHOA' });
    if (MA_PIN === '0000' || String(q.pin) !== MA_PIN) {
      const sai = Number(p.getProperty('sai') || 0) + 1;
      if (sai >= 5) { p.setProperty('khoa', String(Date.now() + 10 * 60 * 1000)); p.setProperty('sai', '0'); }
      else p.setProperty('sai', String(sai));
      return tra_({ loi: MA_PIN === '0000' ? 'CHUA_DOI_PIN' : 'PIN' });
    }
    p.setProperty('sai', '0');
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      return tra_({ ok: viec_(q.viec, q.dl || {}) });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return tra_({ loi: String(err && err.message || err) });
  }
}

function viec_(viec, dl) {
  if (viec === 'thu') return true;
  if (viec === 'ds') {
    const ds = [];
    for (const r of bang_(ghiChu_())) { try { const d = JSON.parse(r[7]); if (ID.test(r[0])) ds.push({ id: String(r[0]), d }); } catch (e) {} }
    const xoa = bang_(daXoa_()).filter(r => ID.test(r[0])).map(r => ({ id: String(r[0]), up: Number(r[1]) }));
    return { ds, xoa };
  }
  const id = String(dl.id || '');
  if (!ID.test(id)) throw new Error('Mã ghi chú không hợp lệ');
  const s = ghiChu_(), rows = bang_(s), i = rows.findIndex(r => String(r[0]) === id);
  const xs = daXoa_(), xrows = bang_(xs), xi = xrows.findIndex(r => String(r[0]) === id);
  if (viec === 'ghi') {
    const d = dl.d, up = Number(d && d.up);
    if (!d || typeof d.t !== 'string' || !up) throw new Error('Ghi chú không hợp lệ');
    if (xi >= 0 && Number(xrows[xi][1]) >= up) return false;
    if (i >= 0 && Number(rows[i][1]) > up) return false;
    const json = JSON.stringify(d);
    if (json.length > 49000) throw new Error('DAI');
    const tz = Session.getScriptTimeZone(), ngay = d.at ? Utilities.formatDate(new Date(d.at), tz, 'dd/MM/yyyy HH:mm') : '';
    const them = (d.add || []).map(a => a.t).join('\n'), cell = v => /^[=+\-@]/.test(v) ? "'" + v : v;
    const row = [id, up, ngay, cell(d.cat || ''), cell(d.t), cell(them), d.done ? 'Đã xong' : (d.pin ? 'Đã ghim' : ''), json];
    s.getRange(i >= 0 ? i + 2 : s.getLastRow() + 1, 1, 1, row.length).setNumberFormat('@').setValues([row.map(String)]);
    if (xi >= 0) xs.deleteRow(xi + 2);
    return true;
  }
  if (viec === 'xoa') {
    const up = Number(dl.up) || Date.now();
    if (i >= 0 && Number(rows[i][1]) > up) return false;
    if (i >= 0) s.deleteRow(i + 2);
    if (xi >= 0) xs.getRange(xi + 2, 2).setValue(up); else xs.appendRow([id, up]);
    return true;
  }
  throw new Error('Không rõ việc cần làm');
}
