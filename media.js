const photoTypes = ['image/jpeg','image/png','image/webp']
const maxBytes = 20_000_000
const sizeText = bytes => bytes < 1000 ? bytes+' B' : bytes < 1e6 ?
  Math.ceil(bytes/1000)+' KB' : (bytes/1e6).toFixed(2)+' MB'

async function loadPhoto(file) {
  if (!photoTypes.includes(file.type)) throw Error('Pilih foto JPG, PNG, atau WebP.')
  if (file.size > maxBytes) throw Error('Ukuran foto melebihi 20 MB.')
  const img = new Image()
  img.src = URL.createObjectURL(file)
  try {
    await img.decode()
    if (img.naturalWidth*img.naturalHeight > 50e6) throw Error()
    return img
  } catch {
    throw Error('Foto rusak atau resolusinya terlalu besar. Coba foto lain di bawah 50 megapiksel.')
  } finally {
    URL.revokeObjectURL(img.src)
  }
}

function draw(canvas, img, rect, limit) {
  const scale = Math.min(1,limit/Math.max(rect.w,rect.h))
  canvas.width = Math.max(1,Math.round(rect.w*scale))
  canvas.height = Math.max(1,Math.round(rect.h*scale))
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img,rect.x,rect.y,rect.w,rect.h,0,0,canvas.width,canvas.height)
}

function jpeg(canvas, quality) {
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob ? resolve(blob) :
    reject(Error('Foto gagal diproses. Gunakan resolusi lebih kecil.')), 'image/jpeg',quality))
}

// Find a high quality JPEG below the byte ceiling, downsizing only when needed.
async function compress(img,rect,limit) {
  const canvas = document.createElement('canvas')
  let edge = 4096
  while (edge >= 32) {
    draw(canvas,img,rect,edge)
    let low = .42, high = .96
    let best = await jpeg(canvas,high)
    if (!limit || best.size <= limit) return best
    best = await jpeg(canvas,low)
    if (best.size <= limit) {
      for (let step=0;step<7;step++) {
        const q = (low+high)/2
        const candidate = await jpeg(canvas,q)
        if (candidate.size <= limit) {
          best = candidate
          low = q
        } else high = q
      }
      return best
    }
    edge = Math.floor(Math.max(canvas.width,canvas.height)*Math.sqrt(limit/best.size)*.9)
  }
  throw Error('Batas ukuran terlalu kecil. Naikkan batas dan coba lagi.')
}

// Each page contains a single JPEG XObject fitted within an A4 sheet.
// Offsets are byte counts, including embedded binary data.
async function makePDF(files, quality, progress) {
  const parts = []
  const offsets = [0]
  let count = 0
  function write(data) {
    const chunk = typeof data === 'string' ? new TextEncoder().encode(data) : data
    parts.push(chunk)
    count += chunk.length
  }
  function object(id, dictionary, stream) {
    offsets[id] = count
    write(id+' 0 obj\n<< '+dictionary)
    if (stream) {
      write(' /Length '+stream.length+' >>\nstream\n')
      write(stream)
      write('\nendstream')
    } else write(' >>')
    write('\nendobj\n')
  }
  write('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')
  object(1,'/Type /Catalog /Pages 2 0 R')
  const kids = files.map((_,i)=> (3+i*3)+' 0 R').join(' ')
  object(2,`/Type /Pages /Kids [${kids}] /Count ${files.length}`)
  const canvas = document.createElement('canvas')
  for (const [index,file] of files.entries()) {
    progress(index+1)
    const img = await loadPhoto(file)
    draw(canvas,img,{x:0,y:0,w:img.naturalWidth,h:img.naturalHeight},2200)
    const jpg = new Uint8Array(await (await jpeg(canvas,quality)).arrayBuffer())
    const id = 3+index*3
    const {width,height} = canvas
    const [pw,ph] = width>height ? [842,595] : [595,842]
    const scale = Math.min((pw-36)/width,(ph-36)/height)
    const w = width*scale, h = height*scale
    object(id,`/Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Photo ${id+1} 0 R >> >> /Contents ${id+2} 0 R`)
    object(id+1,`/Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,jpg)
    object(id+2,'',new TextEncoder().encode(`q ${w} 0 0 ${h} ${(pw-w)/2} ${(ph-h)/2} cm /Photo Do Q`))
  }
  const xref = count
  write('xref\n0 '+offsets.length+'\n0000000000 65535 f \n')
  for (const offset of offsets.slice(1)) write(String(offset).padStart(10,'0')+' 00000 n \n')
  write(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`)
  return new Blob(parts,{type:'application/pdf'})
}
