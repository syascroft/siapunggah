function checklist(){
  work.innerHTML=`<div class="stack">
    <h2>Persyaratan berkas</h2>
    <p class="note">Sesuaikan contoh ini dengan syarat formulir. Pemeriksaan hanya mencakup jenis dan ukuran berkas.</p>
    <div class="stack" id="rules"></div>
    <div class="row between">
      <button class="secondary" id="more">${icon('plus')} Tambah Syarat</button>
      <button class="primary" id="share">${icon('link')} Bagikan Syarat</button>
    </div>
    <div role="status" id="total"></div></div>`
  const total=()=>{
    $('#total').textContent=checks.filter(item=>item?.ok).length+' dari '+rules.length+' berkas sesuai'
  }
  rules.forEach(([name,format,limit],i)=>{
    const row=document.createElement('div')
    row.className='rule'
    row.innerHTML=`<label>Nama berkas<input maxlength="45" placeholder="Mis. Ijazah"></label>
      <label>Format<select>${formats.map(type=>'<option>'+type+'</option>').join('')}</select></label>
      <label>Maks. KB<input type="number" min="1" max="100000" inputmode="numeric"></label>
      <button aria-label="Hapus syarat ${i+1}" ${rules.length===1?'disabled':''}>${icon('trash-2')}</button>
      <small></small><input aria-label="Pilih berkas ${i+1}" hidden type="file" accept="image/jpeg,image/png,image/webp,application/pdf">`
    const [title,kind,cap,remove,status,input]=row.children
    const fields=[title.querySelector('input'),kind.querySelector('select'),cap.querySelector('input')]
    function update(){
      const file=checks[i]?.file
      status.className=''
      if(!file) {
        status.textContent='Belum dipilih'
        return
      }
      const [,type,max]=rules[i]
      const allowed=type==='Foto'?photoTypes:[...photoTypes,'application/pdf'][formats.indexOf(type)]
      const valid=Array.isArray(allowed)?allowed.includes(file.type):allowed===file.type
      const ok=valid && file.size>0 && max>=1 && max<=100000 && file.size<=max*1000
      checks[i].ok=ok
      status.className=ok?'good':'bad'
      const reason=!file.size?'Berkas kosong':!valid?'Format salah':!max||max>100000||max<1?'Periksa batas ukuran':'Terlalu besar'
      status.textContent=file.name+' · '+sizeText(file.size)+' · '+(ok?'Sesuai':reason)
    }
    fields.forEach((field,j)=>{
      field.value=rules[i][j]
      field.oninput=()=>{
        rules[i][j]=j===2?Number(field.value):field.value
        update()
        total()
      }
    })
    remove.onclick=()=>{
      rules.splice(i,1)
      checks.splice(i,1)
      render()
      $('#more').focus()
    }
    const choose=document.createElement('button')
    choose.className='secondary'
    choose.textContent=checks[i]?'Ganti Berkas':'Pilih Berkas'
    choose.onclick=()=>input.click()
    input.onchange=()=>{
      if(!input.files.length) return
      checks[i]={file:input.files[0]}
      choose.textContent='Ganti Berkas'
      update()
      total()
    }
    update()
    row.insertBefore(choose,status)
    $('#rules').append(row)
  })
  total()
  $('#more').disabled=rules.length>=10
  $('#more').onclick=()=>{
    rules.push(['','Foto',500])
    render()
    $('.rule:last-child input').focus()
  }
  $('#share').onclick=()=>{
    if(!validRules(rules)) return message('Isi nama dan batas ukuran 1–100.000 KB untuk setiap berkas.')
    if(location.protocol==='file:') return message('Buka versi web untuk membagikan tautan persyaratan.')
    message()
    const url=location.href.split('#')[0]+'#cek='+encodeURIComponent(JSON.stringify(rules))
    dialog('Bagikan persyaratan',`
      <p>Tautan hanya berisi nama persyaratan, format, dan batas ukuran. Berkas pilihanmu tetap di perangkat ini.</p>
      <div class="stack"><input readonly aria-label="Tautan persyaratan"><button class="primary">Salin Tautan</button></div>`)
    const field=$('#content input')
    field.value=url
    $('#content button').onclick=async e=>{
      const button=e.currentTarget
      try {
        await navigator.clipboard.writeText(url)
        button.textContent='Tersalin'
      } catch {
        field.select()
        button.textContent='Salin secara manual'
      }
    }
  }
}

function validRules(list){
  return Array.isArray(list) && list.length>0 && list.length<=10 &&
    list.every(rule=>Array.isArray(rule) && rule.length===3 &&
      typeof rule[0]==='string' && rule[0].trim() && rule[0].length<=45 &&
      formats.includes(rule[1]) && Number.isInteger(rule[2]) && rule[2]>0 && rule[2]<=100000)
}
function start(){
  mode=0
  let invalid=false
  if(location.hash.startsWith('#cek=')){
    try {
      const list=JSON.parse(decodeURIComponent(location.hash.slice(5)))
      if(!validRules(list)) throw Error()
      rules=list
      checks=[]
      mode=3
    } catch { invalid=true }
  }
  work.oninput=null
  render()
  if(invalid) message('Tautan persyaratan rusak. Minta pengirim membagikannya kembali.')
}
window.onhashchange=start
start()
