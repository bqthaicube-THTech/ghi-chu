// Sổ ghi chú: lưu ghi chú vào Google Sheet này để web đồng bộ giữa các máy.
// Triển khai: Triển khai > Triển khai mới > Ứng dụng web. Thực thi với tư cách: Tôi. Ai có quyền truy cập: Bất kỳ ai.
// Mã PIN: lần đầu kết nối từ web, mã bạn nhập sẽ thành mã PIN của sổ.
// Muốn đặt lại mã PIN: chạy hàm datLaiPin trong Apps Script, rồi kết nối lại từ web với mã mới.
function datLaiPin() { PropertiesService.getScriptProperties().deleteProperty('PIN'); }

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
    const pin = String(q.pin || '');
    let ma = p.getProperty('PIN');
    if (!ma && q.viec === 'thu' && /^\d{4,12}$/.test(pin)) { p.setProperty('PIN', pin); ma = pin; }
    if (!ma) return tra_({ loi: 'CHUA_DAT_PIN' });
    if (pin !== ma) {
      const sai = Number(p.getProperty('sai') || 0) + 1;
      if (sai >= 5) { p.setProperty('khoa', String(Date.now() + 10 * 60 * 1000)); p.setProperty('sai', '0'); }
      else p.setProperty('sai', String(sai));
      return tra_({ loi: 'PIN' });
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

// Sao lưu tự động: chép trang "Ghi chú" thành một trang "Sao lưu ..." và giữ 14 bản gần nhất (7 ngày nếu chạy 2 lần mỗi ngày).
// Hẹn giờ trong mục Trình kích hoạt: hàm saoLuu, theo thời gian, hằng ngày, 7 đến 8 giờ sáng và 7 đến 8 giờ tối.
function saoLuu() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ten = 'Sao lưu ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
  const ban = ghiChu_().copyTo(ss).setName(ten);
  ban.hideSheet();
  const cu = ss.getSheets().filter(s => s.getName().indexOf('Sao lưu ') === 0).sort((a, b) => a.getName() < b.getName() ? 1 : -1);
  cu.slice(14).forEach(s => ss.deleteSheet(s));
}
