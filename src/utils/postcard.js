// Generates an adorable shareable PNG postcard right in the browser!
// Perfect for WhatsApp, Instagram Stories, or Discord.

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let currY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line + words[i] + ' ';
    if (ctx.measureText(testLine).width > maxWidth && i > 0) {
      ctx.fillText(line.trim(), x, currY);
      line = words[i] + ' ';
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line.trim()) ctx.fillText(line.trim(), x, currY);
}

export async function downloadPetPostcard(pet) {
  try {
    const width = 900;
    const height = 1120;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    // Warm pastel gradient background
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#fff0e6');
    grad.addColorStop(0.5, '#ffe8f0');
    grad.addColorStop(1, '#fff6d9');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Outer white Polaroid frame
    const pad = 64;
    ctx.fillStyle = '#fffdf9';
    ctx.shadowColor = 'rgba(130, 82, 65, 0.16)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 18;
    ctx.beginPath();
    ctx.roundRect(pad, pad, width - pad * 2, height - pad * 2, 34);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // Load & draw pet photo cropped cleanly
    const img = await loadImage(pet.url);
    const imgX = pad + 38;
    const imgY = pad + 38;
    const imgW = width - (pad + 38) * 2;
    const imgH = 620;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(imgX, imgY, imgW, imgH, 24);
    ctx.clip();

    const scale = Math.max(imgW / img.width, imgH / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, imgX + (imgW - dw) / 2, imgY + (imgH - dh) / 2, dw, dh);
    ctx.restore();

    // Cute heart stamp
    ctx.font = 'bold 28px sans-serif';
    ctx.fillStyle = '#ff6b8b';
    ctx.textAlign = 'right';
    ctx.fillText('100% Pure Sunshine ♥', imgX + imgW, imgY + imgH + 58);

    // Pet Name & Title
    ctx.textAlign = 'left';
    ctx.fillStyle = '#3b2621';
    ctx.font = 'bold 54px Georgia, serif';
    ctx.fillText(`${pet.species === 'cat' ? '🐱' : '🐶'} ${pet.name}`, imgX, imgY + imgH + 68);

    ctx.fillStyle = '#e86f7c';
    ctx.font = 'bold 27px sans-serif';
    ctx.fillText(pet.title, imgX, imgY + imgH + 114);

    // Secret thought bubble text
    ctx.fillStyle = '#6f554c';
    ctx.font = 'italic 28px Georgia, serif';
    wrapText(ctx, pet.thought, imgX, imgY + imgH + 174, imgW, 38);

    // Footer brand
    ctx.fillStyle = '#b49488';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🐾 Sent with love from Paws & Purrs — share a smile today', width / 2, height - pad - 34);

    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `paws-and-purrs-${pet.name.toLowerCase().replace(/\s+/g, '-')}.png`;
    a.click();
    return true;
  } catch {
    return false;
  }
}
