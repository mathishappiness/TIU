const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let K='',H={},P={},baris=[];
firebase.initializeApp(FIREBASE);const db=firebase.database();
firebase.auth().setPersistence(firebase.auth.Auth.Persistence.SESSION);
$('masuk').onclick=async()=>{try{
  await firebase.auth().signInWithEmailAndPassword($('email').value.trim(),$('sandi').value);
  K=(await db.ref('kunci/k').get()).val();
  const gagal=()=>$('pesan').textContent='Akun ini tidak punya akses. Cek email di Rules.';
  db.ref('hasil').on('value',s=>{H=s.val()||{};$('login').hidden=true;$('panel').hidden=false;gambar()},gagal);
  db.ref('progres').on('value',s=>{P=s.val()||{};gambar()},gagal);
}catch(e){$('pesan').textContent='Gagal masuk. Periksa email, kata sandi, dan kunci.json.'}};
const tabel=(h,r)=>'<table><tr>'+h.map(x=>'<th>'+x+'</th>').join('')+'</tr>'+r.map(b=>'<tr>'+b.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</table>';
function gambar(){
  baris=Object.values(H).map(d=>{const s=[...K].map((k,i)=>d.jawab[i]!==k?i+1:0).filter(Boolean);
    return [d.nama,d.kelas,(K.length-s.length)*5,K.length-s.length,s.join(', ')||'-']}).sort((a,b)=>a[1].localeCompare(b[1])||b[2]-a[2]);
  $('tabel').innerHTML=baris.length?tabel(['Nama','Kelas','Nilai (maks. '+K.length*5+')','Benar','Salah di nomor'],baris):'Belum ada yang mengirim.';
  const jalan=Object.entries(P).filter(([u])=>!H[u]).map(([,p])=>[p.nama,p.kelas,p.terjawab+' / '+K.length]);
  $('live').innerHTML=jalan.length?tabel(['Nama','Kelas','Terjawab'],jalan):'Tidak ada.';
  const n=Object.values(H);
  $('butir').innerHTML=tabel(['Nomor','Siswa salah'],[...K].map((k,i)=>[i+1,n.filter(d=>d.jawab[i]!==k).length+' dari '+n.length]));
}
$('unduh').onclick=()=>{
  const sel=v=>'"'+String(v).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"';
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+[['Nama','Kelas','Nilai','Benar','Salah'],...baris].map(r=>r.map(sel).join(';')).join('\n')],{type:'text/csv'}));
  a.download='hasil_tryout.csv';a.click()};
