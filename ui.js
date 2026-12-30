const $ = (s) => document.querySelector(s);
const sheetEl = $('#sheet');
let toastTimer;
window.alert = (msg) => {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
};
document.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => {
  amountInput.value = b.dataset.v;
  amountInput.dispatchEvent(new Event('input'));
});
$('#feeSwitch').onchange = (e) => {
  serviceFee.value = e.target.checked ? 'y' : 'n';
  serviceFee.dispatchEvent(new Event('change'));
};
document.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => {
  feeType.value = b.dataset.t;
  document.querySelectorAll('[data-t]').forEach((x) => x.classList.toggle('on', x === b));
});
new MutationObserver(() => {
  if (!qrcodeElement.firstChild || sheetEl.open) return;
  $('#total').textContent = amountInput.value;
  sheetEl.showModal();
}).observe(qrcodeElement, { childList: true });

// Opening: hilang otomatis setelah 2,4 detik, atau langsung saat diketuk
const opening = $('#opening');
const closeOpening = () => {
  opening.classList.add('done');
  setTimeout(() => opening.remove(), 500);
};
opening.onclick = closeOpening;
opening.onkeydown = (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); closeOpening(); }
};
setTimeout(closeOpening, 2400);

// Download QR sebagai PNG, lengkap dengan nominal dan bingkai putih
$('#downloadQris').onclick = () => {
  const qr = qrcodeElement.querySelector('canvas');
  if (!qr) return;
  const out = document.createElement('canvas');
  out.width = qr.width + 64;
  out.height = qr.height + 128;
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(qr, 32, 32);
  ctx.fillStyle = '#111';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText($('#total').textContent, out.width / 2, qr.height + 88, qr.width);
  const link = document.createElement('a');
  link.href = out.toDataURL('image/png');
  link.download = 'qris-' + realAmountInput.value + '.png';
  document.body.appendChild(link);
  link.click();
  link.remove();
};
