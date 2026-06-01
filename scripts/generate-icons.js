// Generate minimal PNG icons for the Pomodoro Timer app
// Creates: icon.png (64x64), tray-icon.png (16x16)
// Uses pure Node.js — no external dependencies

const zlib = require('zlib')
const fs = require('fs')
const path = require('path')

function createPNG(width, height, r, g, b) {
  // PNG signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

  // IHDR chunk
  const ihdrData = Buffer.alloc(13)
  ihdrData.writeUInt32BE(width, 0)   // width
  ihdrData.writeUInt32BE(height, 4)  // height
  ihdrData[8] = 8                     // bit depth
  ihdrData[9] = 2                     // color type: RGB
  ihdrData[10] = 0                    // compression
  ihdrData[11] = 0                    // filter
  ihdrData[12] = 0                    // interlace
  const ihdr = createChunk('IHDR', ihdrData)

  // IDAT chunk — pixel data with filter bytes
  // Generate a simple circle shape
  const centerX = width / 2
  const centerY = height / 2
  const radius = Math.min(width, height) / 2 - 1

  const rawData = Buffer.alloc(height * (1 + width * 3))
  let offset = 0
  for (let y = 0; y < height; y++) {
    rawData[offset++] = 0 // filter: none
    for (let x = 0; x < width; x++) {
      const dx = x - centerX
      const dy = y - centerY
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist <= radius) {
        // Inside circle — use provided color
        rawData[offset++] = r
        rawData[offset++] = g
        rawData[offset++] = b
      } else {
        // Outside circle — transparent (white for simplicity, alpha handled via tRNS)
        rawData[offset++] = 255
        rawData[offset++] = 255
        rawData[offset++] = 255
      }
    }
  }

  const compressed = zlib.deflateSync(rawData)
  const idat = createChunk('IDAT', compressed)

  // IEND chunk
  const iend = createChunk('IEND', Buffer.alloc(0))

  return Buffer.concat([signature, ihdr, idat, iend])
}

function createChunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length, 0)

  const typeBuffer = Buffer.from(type, 'ascii')
  const crcData = Buffer.concat([typeBuffer, data])

  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(crcData), 0)

  return Buffer.concat([length, typeBuffer, data, crc])
}

// CRC32 for PNG chunks
function crc32(data) {
  let crc = 0xFFFFFFFF
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i]
    for (let j = 0; j < 8; j++) {
      if (crc & 1) {
        crc = (crc >>> 1) ^ 0xEDB88320
      } else {
        crc = crc >>> 1
      }
    }
  }
  return (crc ^ 0xFFFFFFFF) >>> 0
}

const assetsDir = path.join(__dirname, '..', 'src', 'renderer', 'assets')

// Create app icon (64x64 red tomato color)
const appIcon = createPNG(64, 64, 233, 69, 96)
fs.writeFileSync(path.join(assetsDir, 'icon.png'), appIcon)
console.log('Created icon.png (64x64)')

// Create tray icon (16x16 red tomato color)
const trayIcon = createPNG(16, 16, 233, 69, 96)
fs.writeFileSync(path.join(assetsDir, 'tray-icon.png'), trayIcon)
console.log('Created tray-icon.png (16x16)')

// Also create a larger icon for the notification
const largeIcon = createPNG(256, 256, 233, 69, 96)
fs.writeFileSync(path.join(assetsDir, 'icon-256.png'), largeIcon)
console.log('Created icon-256.png (256x256)')

console.log('All icons generated!')
