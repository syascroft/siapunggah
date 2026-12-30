'use strict'
const $ = selector => document.querySelector(selector)
const work = $('#work')
const picker = $('#picker')
const tabs = [...document.querySelectorAll('nav button')]
const modal = $('dialog')
const formats = ['JPG','PNG','WebP','PDF','Foto']
const slots = [[],[],[]]
let mode = 0
let revision = 0
let resultURL
let rules = [['Pasfoto','JPG',500],['Dokumen','PDF',2000]]
let checks = []
let busy = false

function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`
}
for (const root of [document, $('#empty').content]) {
  root.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))
}
$('.brand').onclick=e=>{
  e.preventDefault()
  if (busy) return
  history.replaceState(null,'',location.href.split('#')[0])
  start()
}
function message(text='') {
  $('#message').textContent=text
}
function dialog(title,body) {
  $('#dialogTitle').textContent=title
  $('#content').innerHTML=body
  modal.showModal()
}
$('#close').onclick=()=>modal.close()
$('#help').onclick=()=>dialog('Panduan',`
  <p><strong>Kompres Foto</strong><br>Pilih foto, tentukan ukuran maksimum dalam KB, lalu periksa hasilnya sebelum mengunduh.</p>
  <p><strong>Potong Foto</strong><br>Pilih rasio, geser foto dan atur pembesaran. Rasio 4×6 mengatur proporsi, bukan ukuran cetak.</p>
  <p><strong>Foto ke PDF</strong><br>Pilih hingga 12 foto. Atur urutan halaman dan kualitas, lalu buat satu PDF.</p>
  <p><strong>Cek Berkas</strong><br>Isi persyaratan dan pilih berkas untuk memeriksa format serta ukurannya. Bagikan daftar persyaratan lewat tautan.</p>
  <p>Gunakan JPG, PNG, atau WebP hingga 20 MB dan 50 megapiksel per foto. Hasil foto disimpan sebagai JPG dengan latar putih.</p>`)
$('#privacy').onclick=()=>dialog('Privasi',`
  <p>Browser memproses foto dan dokumen di perangkat ini. SiapUnggah tidak mengirim isinya ke server. Muat ulang halaman untuk menghapus pilihan berkas.</p>
  <p>Tautan daftar berkas memuat teks persyaratan, format, dan batas ukuran yang kamu tulis. Hindari memasukkan data pribadi ke dalam nama persyaratan.</p>`)
$('#source').onclick=()=>dialog('Open Source',`
  <p>SiapUnggah menggunakan lisensi MIT. Kamu bisa mempelajari, mengubah, dan membagikan kode aplikasi ini.</p>
  <p>Unduh halaman HTML lengkap dengan kode, font Figtree, ikon Lucide, dan lisensinya. Buka berkasnya di browser untuk memakai alat secara offline.</p>
  <button id="html" class="primary">${icon('download')} Unduh HTML</button>`)
const original = '<!doctype html>\n'+document.documentElement.outerHTML
$('#content').onclick=e=>{
  if (e.target.closest('#html')) {
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([original],{type:'text/html'}))
    link.download='SiapUnggah.html'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),60000)
  }
}
$('#theme').onclick=()=>{
  const dark=document.documentElement.classList.toggle('dark')
  $('#theme').innerHTML=icon(dark?'sun':'moon')
  $('#theme').setAttribute('aria-label',dark?'Mode terang':'Mode gelap')
}

function clearOutput(){
  if(resultURL) URL.revokeObjectURL(resultURL)
  resultURL=null
  $('#result')?.replaceChildren()
  message()
}
function showResult(blob,name,details=''){
  clearOutput()
  resultURL=URL.createObjectURL(blob)
  const link=document.createElement('a')
  link.href=resultURL
  link.download=name
  link.className='primary'
  link.innerHTML=icon('download')+' Unduh '+(mode===2?'PDF':'Foto')
  const summary=document.createElement('strong')
  summary.className='good'
  summary.textContent=sizeText(blob.size)+details
  $('#result').append(summary,link)
  link.focus({preventScroll:true})
}

async function action(button,fn){
  if(busy) return
  const current=revision
  busy=true
  work.inert=true
  const label=button.innerHTML
  button.textContent='Memproses…'
  clearOutput()
  try {
    await fn(current)
  } catch(error){
    if(current===revision) message(error.message)
  } finally {
    busy=false
    work.inert=false
    button.innerHTML=label
    if(current===revision) ($('#result a')||button).focus()
  }
}

function render(){
  work.oninput=null
  revision++
  clearOutput()
  tabs.forEach((button,i)=>button.setAttribute('aria-pressed',i===mode))
  work.replaceChildren()
  if(mode===3) return checklist()
  picker.multiple=mode===2
  const files=slots[mode]
  if(!files.length){
    work.append($('#empty').content.cloneNode(true))
    if(mode===2) $('#drop h2').textContent='Seret dan lepas satu atau beberapa foto'
    $('#drop').onclick=()=>picker.click()
    return
  }
  if(mode===2) pdfEditor(files)
  else photoEditor(files[0])
}
tabs.forEach((button,i)=>button.onclick=()=>{
  if(i===mode || busy) return
  mode=i
  render()
})
picker.onchange=()=>{
  const files=Array.from(picker.files)
  picker.value=''
  if(files.length) addFiles(files)
}
for(const event of ['dragover','drop']){
  document.addEventListener(event,e=>{
    e.preventDefault()
    $('#drop')?.classList.toggle('over',event==='dragover')
    if(event==='drop' && mode!==3 && !busy && !modal.open) addFiles([...e.dataTransfer.files])
  })
}
document.ondragleave=e=>{
  if(!e.relatedTarget) $('#drop')?.classList.remove('over')
}
async function addFiles(files) {
  if(!files.length || busy) return
  const pdf=mode===2
  if(!pdf && files.length>1) return message('Pilih satu foto untuk alat ini.')
  if(pdf && files.length+slots[2].length>12) return message('Pilih maksimal 12 foto untuk satu PDF.')
  const trigger=$('#pick')||$('#add')
  const label=trigger.innerHTML
  trigger.textContent='Membaca…'
  busy=true
  work.inert=true
  try {
    for(const file of files) await loadPhoto(file)
    slots[mode]=pdf?slots[mode].concat(files):files
    render()
  } catch(e) {
    message(e.message)
    trigger.innerHTML=label
  } finally {
    work.inert=false
    busy=false
    ;($('#process')||trigger).focus({preventScroll:true})
  }
}

async function photoEditor(file){
  const current=revision
  const crop=mode===1
  const img=await loadPhoto(file).catch(e=>{if(current===revision) message(e.message)})
  if(current!==revision || !img) return
  work.innerHTML=`<div class="grid">
    <div class="stack">
      <div class="frame"><canvas aria-label="Pratinjau foto"></canvas></div>
      <div class="row between"><span class="note"></span><button id="remove" aria-label="Hapus foto">${icon('trash-2')}</button></div>
    </div>
    <div class="stack">
      <h2>${crop?'Potong Foto':'Kompres Foto'}</h2>
      ${crop?`<label>Rasio foto<select id="ratio"><option value="0">Asli</option><option value="0.666666667">4 × 6 (2 × 3)</option><option value="0.75">3 × 4</option><option value="1">1 × 1</option><option value="1.77777778">16 × 9</option></select></label>
        <label>Perbesar<input type="range" id="zoom" min="100" max="400" value="100"></label>
        <label>Geser horizontal<input type="range" id="px" value="50"></label>
        <label>Geser vertikal<input type="range" id="py" value="50"></label>`:''}
      <label>Batas ukuran (KB)<input type="number" min="1" max="50000" id="limit" value="500" inputmode="numeric"></label>
      <p class="note">Hasil JPG · Maksimal 4096 piksel pada sisi terpanjang</p>
      <button class="primary" id="process">${crop?'Potong Foto':'Kompres Foto'}</button>
      <div class="stack" id="result" role="status"></div>
      <button class="secondary" id="add">Ganti Foto</button>
    </div>
  </div>`
  const canvas=$('canvas')
  const w=img.naturalWidth, h=img.naturalHeight
  $('.grid .note').textContent=file.name+' · '+sizeText(file.size)+' · '+w+' × '+h+' px'
  $('#remove').onclick=()=>{slots[mode]=[];render();$('#pick').focus()}
  $('#add').onclick=()=>picker.click()
  function rect(){
    if(!crop) return {x:0,y:0,w,h}
    const ratio=Number($('#ratio').value)||w/h
    const width=Math.min(w,h*ratio)*100/$('#zoom').value
    const height=width/ratio
    return {x:(w-width)*$('#px').value/100,y:(h-height)*$('#py').value/100,w:width,h:height}
  }
  function preview(){
    clearOutput()
    const area=rect()
    draw(canvas,img,area,900)
    if(crop){
      $('#px').disabled=area.w>=w-.01
      $('#py').disabled=area.h>=h-.01
    }
  }
  preview()
  work.oninput=preview
  if(crop){
    let drag
    canvas.onpointerdown=e=>{
      canvas.setPointerCapture(e.pointerId)
      drag={x:e.clientX,y:e.clientY,start:rect()}
    }
    canvas.onlostpointercapture=()=>drag=null
    canvas.onpointermove=e=>{
      if(!drag) return
      const {x,y,start}=drag
      if(w>start.w) $('#px').value=100*(start.x+(x-e.clientX)*start.w/canvas.clientWidth)/(w-start.w)
      if(h>start.h) $('#py').value=100*(start.y+(y-e.clientY)*start.h/canvas.clientHeight)/(h-start.h)
      preview()
    }
  } else canvas.style.cssText='cursor:auto;touch-action:auto'
  $('#process').onclick=e=>{
    if(!$('#limit').value || !$('#limit').checkValidity()) return message('Isi batas ukuran dari 1 sampai 50.000 KB.')
    const limit=Number($('#limit').value)*1000
    const area=rect()
    action(e.currentTarget,async()=>{
      const result=!crop && file.type==='image/jpeg' && file.size<=limit && Math.max(w,h)<=4096
        ? file : await compress(img,area,limit)
      const previewImage=await loadPhoto(result)
      draw(canvas,previewImage,{x:0,y:0,w:previewImage.naturalWidth,h:previewImage.naturalHeight},900)
      showResult(result,file.name.replace(/\.[^.]+$/,'')+'-siap.jpg',' · '+previewImage.naturalWidth+' × '+previewImage.naturalHeight+' px')
    })
  }
}

function pdfEditor(files){
  work.innerHTML=`<div class="stack">
    <div class="row between"><h2>Urutan halaman</h2><button class="secondary" id="add">${icon('plus')} Tambah Foto</button></div>
    <div id="pages"></div>
    <label>Kualitas PDF<select id="quality"><option value=".8">Standar</option><option value=".55">Hemat ukuran</option><option value=".94">Tinggi</option></select></label>
    <button id="process" class="primary">Buat PDF</button>
    <div class="stack" id="result" role="status"></div></div>`
  $('#add').onclick=()=>picker.click()
  $('#quality').onchange=clearOutput
  files.forEach((file,i)=>{
    const row=document.createElement('div')
    row.className='item'
    row.innerHTML=`<img alt=""><div class="grow"><strong></strong><div class="note">Halaman ${i+1} · ${sizeText(file.size)}</div></div>
      <div class="controls"><button aria-label="Naikkan halaman ${i+1}" ${i===0?'disabled':''}>${icon('arrow-up')}</button>
      <button aria-label="Turunkan halaman ${i+1}" ${i===files.length-1?'disabled':''}>${icon('arrow-down')}</button>
      <button aria-label="Hapus halaman ${i+1}">${icon('trash-2')}</button></div>`
    row.querySelector('strong').textContent=file.name
    const thumb=row.querySelector('img')
    thumb.src=URL.createObjectURL(file)
    thumb.onload=thumb.onerror=()=>URL.revokeObjectURL(thumb.src)
    row.querySelectorAll('button').forEach((btn,n)=>btn.onclick=()=>{
      if(n===2) files.splice(i,1)
      else {
        const target=i+(n===0?-1:1)
        ;[files[i],files[target]]=[files[target],files[i]]
      }
      render()
      ;($('#add')||$('#pick')).focus()
    })
    $('#pages').append(row)
  })
  $('#process').onclick=e=>{
    const button=e.currentTarget
    action(button,async()=>{
      const pdf=await makePDF(files,Number($('#quality').value),n=>button.textContent='Halaman '+n+' dari '+files.length)
      showResult(pdf,'SiapUnggah.pdf',' · '+files.length+' halaman')
    })
  }
}
