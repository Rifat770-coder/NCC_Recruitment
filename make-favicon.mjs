const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const input = path.join('D:\\Projects\\NCC Official\\ncc-nextjs\\public\\ncc-logo.png');
const output32 = path.join('D:\\Projects\\NCC Official\\ncc-nextjs\\public\\favicon-32.png');
const output16 = path.join('D:\\Projects\\NCC Official\\ncc-nextjs\\public\\favicon-16.png');
const iconOutput = path.join('D:\\Projects\\NCC Official\\ncc-nextjs\\app\\icon.png');

async function run() {
  // Create 32x32 for favicon
  await sharp(input).resize(32, 32, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } }).png().toFile(output32);
  console.log('32x32 created');
  
  // Create 180x180 for apple-touch-icon / app icon
  await sharp(input).resize(180, 180, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } }).png().toFile(iconOutput);
  console.log('180x180 icon.png created in app/');
}

run().catch(console.error);
