'use strict';

// One partial for a course assignment, the reading index and the older shelf.
// Only reviewed IDs get a reading command. A title match cannot choose an edition.
const bookAccess = (() => {
  const readerHelp = 'https://github.com/Ashtray-Archer/sms-book-reader/blob/169136b01f998f86db525acd6604bf8aac7d8860/REMOTE_READER.md';
  const affiliate = new Map(), phone = new Map(), editions = new Map(), scans = new Map();
  function register(tables) {
    for (const row of tables['work-links'] || []) affiliate.set(row.id, row.url);
    for (const row of tables['degree-path-links'] || []) affiliate.set(row.id, row.url);
    for (const row of tables['phone-links'] || []) phone.set(row.id, row.reader);
    for (const row of tables['phone-works'] || []) editions.set(row.id, row);
    for (const row of tables['degree-path-archive'] || []) scans.set(row.reading, row);
  }
  function edition(row) {
    return editions.get(phone.get(row.id) || phone.get(row.work_id));
  }
  function phonePanel(row) {
    const entry = edition(row);
    const help = external('Dumbphone reader', readerHelp, 'textlink');
    if (!entry) return `<p class="small">${help} · No text connected for this entry.</p>`;
    const command = 'READ ' + entry.id;
    return `<div class="degree-copy">
      <p class="sourceLine">${help} <span>Text <code>${esc(entry.key)}</code> or <code>${esc(command)}</code></span>
        <a class="textlink" href="sms:?body=${encodeURIComponent(command)}">Draft SMS</a></p>
      <p class="small">Enter your reader’s number in the draft. Send 0 for the next passage or 00 to repeat.
      ${external(entry.title, entry.source)} · ${esc(entry.detail)} The assigned edition or pages may differ.</p>
    </div>`;
  }
  function render(row) {
    const scan = scans.get(row.id);
    const query = 'title:(' + row.title.replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ') AND mediatype:texts';
    const search = 'https://archive.org/search?query=' + encodeURIComponent(query);
    const abe = affiliate.get(row.id);
    const short = row.work_id && getBook(row.work_id)?.text;
    return `<div class="book-access">
      ${scan ? `<p class="sourceLine">${external('Archive.org · ' + scan.title, 'https://archive.org/details/' + encodeURIComponent(scan.identifier), 'textlink')}
        <span class="small">ISBN ${esc(scan.isbn)}${scan.year ? ' · ' + esc(scan.year) : ''} · ${esc(scan.access)}</span></p>` : ''}
      <p class="sourceLine">${external('Search Archive.org', search, 'textlink')}
      ${abe ? `<a class="textlink" href="${safeURL(abe)}" target="_blank" rel="sponsored noopener noreferrer">Search AbeBooks (affiliate)</a>` : ''}
      ${short ? link('Read shelf edition on short screens', routeFor('short', row.work_id), 'textlink') : ''}</p>
      ${phonePanel(row)}
    </div>`;
  }
  return {register, render, edition};
})();
