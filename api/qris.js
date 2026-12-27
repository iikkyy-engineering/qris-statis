const crypto = require('crypto');
const QRCode = require('qrcode');

const hash = (s) => crypto.createHash('sha256').update(s).digest();
function validKey(key) {
  const keys = (process.env.API_KEY || '').split(',').map((k) => k.trim()).filter(Boolean);
  return Boolean(key) && keys.some((k) => crypto.timingSafeEqual(hash(k), hash(String(key))));
}

function crc16(str) {
  let crc = 0xffff;
  for (const b of Buffer.from(str)) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i++) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

const tlv = (tag, val) => tag + String(val.length).padStart(2, '0') + val;

function parse(s) {
  const out = [];
  for (let i = 0; i < s.length;) {
    const tag = s.slice(i, i + 2);
    const len = Number(s.slice(i + 2, i + 4));
    const val = s.slice(i + 4, i + 4 + len);
    if (!/^\d\d$/.test(tag) || !Number.isInteger(len) || val.length !== len) return null;
    out.push([tag, val]);
    i += 4 + len;
  }
  return out;
}

function toDynamic(qris, amount, feeType, fee) {
  const tags = parse(qris);
  if (!tags || crc16(qris.slice(0, -4)) !== qris.slice(-4).toUpperCase() || !tags.some(([t]) => t === '58')) return null;
  let out = '';
  for (const [tag, val] of tags) {
    if (['54', '55', '56', '57', '63'].includes(tag)) continue;
    if (tag === '58') {
      out += tlv('54', amount);
      if (fee) out += feeType === 'persen' ? tlv('55', '03') + tlv('57', fee) : tlv('55', '02') + tlv('56', fee);
    }
    out += tlv(tag, tag === '01' ? '12' : val);
  }
  out += '6304';
  return out + crc16(out);
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'x-api-key, content-type');
  res.setHeader('Cache-Control', 'no-store');
  const fail = (code, message) => res.status(code).json({ success: false, message });
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!['GET', 'POST'].includes(req.method)) return fail(405, 'Gunakan GET atau POST');

  const p = { ...req.query, ...(typeof req.body === 'object' ? req.body : {}) };
  if (!validKey(req.headers['x-api-key'] || p.apikey)) return fail(401, 'API key salah atau kosong');

  const qris = String(p.qris || process.env.QRIS_STATIC || '').trim();
  const amount = String(p.amount || '');
  const fee = String(p.fee || '');
  const feeType = p.feeType || 'rupiah';
  if (!qris) return fail(400, 'Parameter qris kosong');
  if (!/^[1-9]\d{0,9}$/.test(amount)) return fail(400, 'amount harus angka bulat lebih dari 0');
  if (fee && (!/^\d{1,10}(\.\d{1,2})?$/.test(fee) || !['rupiah', 'persen'].includes(feeType))) return fail(400, 'fee atau feeType tidak valid');

  const result = toDynamic(qris, amount, feeType, fee);
  if (!result) return fail(400, 'String QRIS tidak valid');
  res.status(200).json({ success: true, amount: Number(amount), qris: result, image: await QRCode.toDataURL(result, { width: 512 }) });
};
module.exports.toDynamic = toDynamic;
module.exports.crc16 = crc16;
