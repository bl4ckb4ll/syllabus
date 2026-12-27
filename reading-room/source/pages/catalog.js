// This entry point has no study service, local shelf, reader profile or online dependency.
const content = document.querySelector('#content');
const tables = JSON.parse(document.querySelector('#catalog').textContent);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const keyText = value => String(value ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
  .toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const routeFor = (...parts) => parts.filter(Boolean).join('/');
const link = (label,hash,classes='') => `<a class="${classes}" href="#${esc(hash)}">${esc(label)}</a>`;
const safeURL = url => /^https:\/\//.test(url) ? esc(url) : '#';
const external = (label,url,classes='') =>
  `<a class="${classes}" href="${safeURL(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
const getBook = () => null; // Shelf-only links require the separate Reading Room edition.
function fetchTable(name) {
  const [header,...lines] = tables[name].replace(/\n+$/,'').split('\n');
  const fields = header.split('\t');
  return [name,lines.map(line => Object.fromEntries(line.split('\t').map((v,i)=>[fields[i],v])))];
}
bookAccess.register(Object.fromEntries(['phone-works','phone-links'].map(fetchTable)));

let routeToken = 0;
const introduction = document.querySelector('#introduction').innerHTML;
const navigation = document.querySelectorAll('.mast-inner nav a');
async function navigate() {
  const token = ++routeToken;
  const [page,id,view] = (location.hash.slice(1) || 'try').split('/');
  const active = ['try','questions'].includes(page)?'#try':page==='pair'?'#pair':page==='degree-path'?'#degree-path':'#browse';
  for (const anchor of navigation) {
    if (anchor.hash === active) anchor.setAttribute('aria-current','page');
    else anchor.removeAttribute('aria-current');
  }
  if (classroom.pages.includes(page)) {
    await classroom.show(page,id,view,token);
    if (token!==routeToken) return;
    if (token>1) content.focus({preventScroll:true});
    window.scrollTo(0,0);
    return;
  }
  await degreePathUI.show(page === 'degree-path' ? id : undefined,view,token,{introduction,pageSize:40});
  if (routeToken !== token) return;
  if (!id) document.title = 'What do history majors read? · Blackball';
  if (id === 'compare') {
    const title = content.querySelector('.pagehead > div');
    if (location.protocol !== 'file:') {
      const copy = document.createElement('button');
      copy.className = 'textlink copy-link';
      copy.textContent = 'Copy comparison link';
      copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(location.href);
          copy.textContent = 'Link copied';
          setTimeout(() => { copy.textContent = 'Copy comparison link'; },2000);
        } catch {
          window.prompt('Copy the comparison link',location.href);
        }
      });
      title.append(copy);
    }
  }
  if (token > 1) content.focus({preventScroll:true});
  window.scrollTo(0,0);
}
document.querySelector('.skip').addEventListener('click',()=>content.focus());
content.addEventListener('click',event=>{
  if (event.target.closest('[data-action="retry"]')) navigate();
});
window.addEventListener('hashchange',navigate);
navigate();
