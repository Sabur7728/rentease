export const ask = (label, type = 'text') => new Promise(done => {
  const d = document.createElement('dialog');
  d.innerHTML = `<form method="dialog"><label></label><input required type="${type}"><button value="ok" class="primary">Confirm</button> <button value="" formnovalidate>Cancel</button></form>`;
  d.querySelector('label').textContent = label;
  d.onclose = () => { done(d.returnValue === 'ok' ? d.querySelector('input').value : null); d.remove(); };
  document.body.append(d); d.showModal();
});
