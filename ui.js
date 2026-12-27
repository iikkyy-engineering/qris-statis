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
