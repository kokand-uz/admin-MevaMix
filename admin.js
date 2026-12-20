import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { CFG } from './config.js';
import { decor, preview } from './three-scene.js';
import { intro, rows } from './animations.js';
const sb = createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ST = { available: 'Mavjud', soldout: 'Tugagan', unavailable: 'Sotuvda yöq' };
let products = [], editing = null, modelFile = null, viewer = null;
decor($('#bg'));
async function gate() {
  const { data } = await sb.auth.getSession(); const on = !!data.session;
  $('#login').hidden = on; $('#app').hidden = !on; if (on) { await refresh(); intro(); }
}
$('#lf').onsubmit = async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
  const { error } = await sb.auth.signInWithPassword(f); if (error) $('#lerr').textContent = 'Email yoki parol xato'; else gate(); };
$('#out').onclick = async () => { await sb.auth.signOut(); gate(); };
async function refresh() {
  const { data } = await sb.from('products').select('*').order('created_at', { ascending: false }); products = data || [];
  const { count } = await sb.from('orders').select('*', { count: 'exact', head: true });
  const n = f => products.filter(f).length;
  $('#stats').innerHTML = [['Jami mahsulot', products.length], ['Mavjud', n(p => p.status === 'available')], ['Tugagan', n(p => p.status === 'soldout')], ['Sotuvda yöq', n(p => p.status === 'unavailable')], ['Yangi', n(p => p.is_new)], ['Buyurtmalar', count || 0]].map(([l, v]) => `<div class="st"><b>${v}</b>${l}</div>`).join('');
  $('#list').innerHTML = products.map(p => `<div class="row" data-id="${p.id}">${p.image_url ? `<img src="${esc(p.image_url)}" alt="">` : '<div class="ph">🍊</div>'}
  <div><b>${esc(p.name)}</b><br><small>${esc(p.category)} · ${Number(p.price).toLocaleString('ru-RU')} söm ${p.model_url ? '· 3D ✓' : ''}</small></div>
  <div><span class="tag ${p.status}">${ST[p.status]}</span> ${p.is_new ? '<span class="tag n">Yangi</span>' : ''}</div>
  <div><button class="sm" data-a="available">Mavjud</button><button class="sm" data-a="soldout">Tugagan</button><button class="sm" data-a="unavailable">Yöq</button><button class="sm" data-a="new">${p.is_new ? 'Yangi ✕' : 'Yangi'}</button><button class="sm" data-a="edit">Tahrirlash</button><button class="sm" data-a="del">Öçirish</button></div></div>`).join('') || '<p>Mahsulot yöq</p>';
  rows();
}
$('#list').onclick = async e => {
  const a = e.target.dataset.a, id = e.target.closest('.row')?.dataset.id, p = products.find(x => x.id === id); if (!a || !p) return;
  if (a === 'edit') return openForm(p);
  if (a === 'del') { if (!confirm('Öçirilsinmi?')) return; await sb.from('products').delete().eq('id', id); }
  else if (a === 'new') await sb.from('products').update({ is_new: !p.is_new }).eq('id', id);
  else await sb.from('products').update({ status: a }).eq('id', id);
  refresh();
};
function openForm(p) {
  editing = p; modelFile = null; const f = $('#pf'); f.reset(); $('#dz').hidden = true; $('#ferr').textContent = '';
  $('#ft').textContent = p ? 'Tahrirlash' : 'Yangi mahsulot';
  if (p) { for (const k of ['name', 'description', 'price', 'category', 'status']) f.elements[k].value = p[k] ?? ''; f.elements.is_new.checked = p.is_new; }
  $('#dlg').showModal();
}
$('#new').onclick = () => openForm(null); $('#cx').onclick = () => $('#dlg').close();
$('#add3d').onclick = async () => { $('#dz').hidden = false; viewer ||= preview($('#pv'));
  if (editing?.model_url && !modelFile) viewer.load(editing.model_url).catch(() => {}); };
const take = async f => { if (!f || !/\.(glb|gltf)$/i.test(f.name)) { $('#ferr').textContent = 'Faqat .glb yoki .gltf'; return; }
  modelFile = f; $('#ferr').textContent = ''; const u = URL.createObjectURL(f); try { await viewer.load(u); } catch { $('#ferr').textContent = 'Modelni ochib bölmadi'; modelFile = null; } };
$('#mf').onchange = e => take(e.target.files[0]);
const dz = $('.drop'); dz.ondragover = e => { e.preventDefault(); dz.classList.add('on'); }; dz.ondragleave = () => dz.classList.remove('on');
dz.ondrop = e => { e.preventDefault(); dz.classList.remove('on'); take(e.dataTransfer.files[0]); };
async function upload(file) {
  const path = `${Date.now()}-${file.name.replace(/[^\w.-]/g, '_')}`;
  const { error } = await sb.storage.from('media').upload(path, file, { contentType: file.type || undefined }); if (error) throw error;
  return sb.storage.from('media').getPublicUrl(path).data.publicUrl;
}
$('#pf').onsubmit = async e => {
  e.preventDefault(); const f = e.target.elements, btn = $('#save'); btn.disabled = true; $('#ferr').textContent = 'Saqlanmoqda…';
  try {
    const row = { name: f.name.value.trim(), description: f.description.value.trim(), price: +f.price.value, category: f.category.value, status: f.status.value, is_new: f.is_new.checked };
    if (f.image.files[0]) row.image_url = await upload(f.image.files[0]);
    if (modelFile) row.model_url = await upload(modelFile);
    const { error } = editing ? await sb.from('products').update(row).eq('id', editing.id) : await sb.from('products').insert(row);
    if (error) throw error; $('#dlg').close(); refresh();
  } catch (err) { $('#ferr').textContent = 'Xatolik: ' + (err.message || err); }
  btn.disabled = false;
};
sb.channel('adm').on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => !$('#app').hidden && refresh()).subscribe();
gate();
