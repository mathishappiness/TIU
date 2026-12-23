const $=id=>document.getElementById(id), H='ABCDE';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let db,uid,me,timer,yakin=false;
const simpan=()=>{try{sessionStorage.setItem('draf',JSON.stringify(me))}catch(e){}};
if(FIREBASE.apiKey==='ISI_DI_SINI'){$('pesan').textContent='Website belum disambungkan. Isi config.js terlebih dahulu.';$('mulai').disabled=true}
else{
  firebase.initializeApp(FIREBASE);db=firebase.database();
  const auth=firebase.auth();
  auth.setPersistence(firebase.auth.Auth.Persistence.SESSION);
  const un=auth.onAuthStateChanged(async u=>{un();if(!u)return;uid=u.uid;
    try{const s=await db.ref('hasil/'+uid).get();if(s.exists())return hasil(s.val());
      const d=JSON.parse(sessionStorage.getItem('draf'));if(d){me=d;ujian()}}catch(e){}});
  $('mulai').onclick=async()=>{
    const nama=$('nama').value.trim(),kelas=$('kelas').value.trim();
    if(!nama||!kelas){$('pesan').textContent='Isi nama dan kelas dulu.';return}
    try{uid=(auth.currentUser||(await auth.signInAnonymously()).user).uid}catch(e){$('pesan').textContent='Gagal tersambung. Periksa internet lalu coba lagi.';return}
    me={nama,kelas,jawab:Array(SOAL.length).fill('-'),selesai:Date.now()+MENIT*60000};simpan();ujian()};
}
function ujian(){
  $('masuk').hidden=true;$('ujian').hidden=false;let bagian='';
  $('soal').innerHTML=SOAL.map((q,i)=>{const h=q.s!==bagian?'<h2>'+esc(bagian=q.s)+'</h2>':'';
    return h+'<section id="n'+i+'"><p class="stem"><b>'+(i+1)+'.</b> '+esc(q.t)+'</p>'+(q.g?'<img alt="Gambar soal '+(i+1)+'" src="gambar/'+q.g+'">':'')+
    [...H].map((x,j)=>'<label><input type="radio" name="q'+i+'" value="'+x+'"'+(me.jawab[i]===x?' checked':'')+'><span>'+x+(q.o?'. '+esc(q.o[j]):'')+'</span></label>').join('')+'</section>'}).join('');
  $('soal').onchange=e=>{me.jawab[+e.target.name.slice(1)]=e.target.value;yakin=false;$('kirim').textContent='Kirim jawaban';simpan();nav()};
  $('kirim').onclick=()=>{const k=me.jawab.filter(x=>x==='-').length;
    if(!yakin){yakin=true;$('kirim').textContent='Ya, kirim sekarang';$('info').textContent=(k?k+' soal belum dijawab. ':'')+'Tekan sekali lagi untuk mengirim.';return}kirim()};
  nav();clearInterval(timer);timer=setInterval(jam,1000);jam();
}
function nav(){
  $('nav').innerHTML=me.jawab.map((x,i)=>'<a href="#n'+i+'" class="'+(x==='-'?'':'isi')+'">'+(i+1)+'</a>').join('');
  db.ref('progres/'+uid).set({nama:me.nama,kelas:me.kelas,terjawab:me.jawab.filter(x=>x!=='-').length}).catch(()=>{});
}
function jam(){const s=Math.max(0,Math.round((me.selesai-Date.now())/1000));
  $('jam').textContent='Sisa waktu '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0');if(!s){clearInterval(timer);kirim()}}
async function kirim(){
  const data={nama:me.nama,kelas:me.kelas,jawab:me.jawab.join(''),waktu:Date.now()};$('kirim').disabled=true;
  try{await db.ref('hasil/'+uid).set(data);clearInterval(timer);hasil(data)}
  catch(e){$('info').textContent='Belum terkirim. Periksa internet lalu tekan Kirim lagi.';$('kirim').disabled=false;yakin=true}
}
async function hasil(d){
  $('masuk').hidden=$('ujian').hidden=true;$('hasil').hidden=false;
  try{const K=(await db.ref('kunci').get()).val();
    const salah=[...K.k].map((k,i)=>d.jawab[i]!==k);const b=salah.filter(x=>!x).length;
    $('hasil').innerHTML='<section><h1>'+esc(d.nama)+', nilaimu '+b*5+' dari '+K.k.length*5+'</h1><p>Benar '+b+', salah atau kosong '+(K.k.length-b)+'. Nomor merah perlu kamu pelajari lagi.</p><div class="grid">'+
      salah.map((s,i)=>'<a href="#p'+i+'" class="'+(s?'no':'ok')+'">'+(i+1)+'</a>').join('')+'</div></section>'+
      salah.map((s,i)=>s?'<section id="p'+i+'"><b>Nomor '+(i+1)+'</b><p>Jawabanmu: '+(d.jawab[i]==='-'?'kosong':d.jawab[i])+'. Kunci: '+K.k[i]+'.</p><p>'+esc(K.why[i])+'</p></section>':'').join('');
  }catch(e){$('hasil').textContent='Jawaban sudah terkirim, tetapi nilai belum bisa dimuat. Muat ulang halaman.'}
}
