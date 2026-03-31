const { Command } = require('commander');
const chalk = require('chalk');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const program = new Command();

function formatBytes(bytes) {
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  while (bytes >= 1024 && i < units.length - 1) {
    bytes /= 1024;
    i++;
  }
  return `${bytes.toFixed(2)} ${units[i]}`;
}

program
  .name('imgopt')
  .description('Image optimizer CLI')
  .version('1.0.0');

program
  .command('optimize <input>')
  .description('Optimize single image')
  .option('-o, --output <file>', 'Output file')
  .option('-q, --quality <n>', 'Quality (1-100)', '80')
  .option('-w, --width <n>', 'Resize width')
  .action(async (input, options) => {
    try {
      const inputPath = path.resolve(input);
      const ext = path.extname(input).toLowerCase();
      
      let pipeline = sharp(inputPath);
      
      if (options.width) {
        pipeline = pipeline.resize(parseInt(options.width), null, { withoutEnlargement: true });
      }

      const quality = parseInt(options.quality);
      let outputBuffer;
      let format;

      if (ext === '.png') {
        outputBuffer = await pipeline.png({ quality, compressionLevel: 9 }).toBuffer();
        format = 'PNG';
      } else if (ext === '.jpg' || ext === '.jpeg') {
        outputBuffer = await pipeline.jpeg({ quality, mozjpeg: true }).toBuffer();
        format = 'JPEG';
      } else if (ext === '.webp') {
        outputBuffer = await pipeline.webp({ quality }).toBuffer();
        format = 'WebP';
      } else {
        console.log(chalk.red('❌ Unsupported format. Use: jpg, png, webp'));
        return;
      }

      const outputPath = options.output || input.replace(ext, `.optimized${ext}`);
      fs.writeFileSync(outputPath, outputBuffer);

      const originalSize = fs.statSync(inputPath).size;
      const newSize = outputBuffer.length;
      const saved = originalSize - newSize;
      const percent = ((saved / originalSize) * 100).toFixed(1);

      console.log(chalk.green(`✅ Optimized: ${path.basename(outputPath)}`));
      console.log(chalk.gray(`   Original: ${formatBytes(originalSize)}`));
      console.log(chalk.gray(`   Optimized: ${formatBytes(newSize)}`));
      console.log(chalk.green(`   Saved: ${formatBytes(saved)} (${percent}%)`));
    } catch (error) {
      console.log(chalk.red(`❌ Error: ${error.message}`));
    }
  });

program
  .command('batch <dir>')
  .description('Optimize all images in directory')
  .option('-o, --output <dir>', 'Output directory', 'optimized')
  .option('-q, --quality <n>', 'Quality (1-100)', '80')
  .option('-w, --width <n>', 'Resize width')
  .action(async (dir, options) => {
    try {
      const files = fs.readdirSync(dir).filter(f => /\.(jpg|jpeg|png|webp)$/i.test(f));
      
      if (files.length === 0) {
        console.log(chalk.gray('No images found'));
        return;
      }

      fs.mkdirSync(options.output, { recursive: true });
      console.log(chalk.cyan(`📦 Processing ${files.length} images...\n`));

      let totalOriginal = 0;
      let totalOptimized = 0;

      for (const file of files) {
        const inputPath = path.join(dir, file);
        const outputPath = path.join(options.output, file);
        const ext = path.extname(file).toLowerCase();

        let pipeline = sharp(inputPath);
        if (options.width) {
          pipeline = pipeline.resize(parseInt(options.width), null, { withoutEnlargement: true });
        }

        const quality = parseInt(options.quality);
        let outputBuffer;

        if (ext === '.png') {
          outputBuffer = await pipeline.png({ quality, compressionLevel: 9 }).toBuffer();
        } else if (ext === '.jpg' || ext === '.jpeg') {
          outputBuffer = await pipeline.jpeg({ quality, mozjpeg: true }).toBuffer();
        } else if (ext === '.webp') {
          outputBuffer = await pipeline.webp({ quality }).toBuffer();
        }

        fs.writeFileSync(outputPath, outputBuffer);

        const originalSize = fs.statSync(inputPath).size;
        const newSize = outputBuffer.length;
        totalOriginal += originalSize;
        totalOptimized += newSize;

        console.log(chalk.green(`✓ ${file}: ${formatBytes(originalSize)} → ${formatBytes(newSize)}`));
      }

      const saved = totalOriginal - totalOptimized;
      const percent = ((saved / totalOriginal) * 100).toFixed(1);
      console.log(chalk.cyan(`\n📊 Total saved: ${formatBytes(saved)} (${percent}%)`));
    } catch (error) {
      console.log(chalk.red(`❌ Error: ${error.message}`));
    }
  });

program
  .command('convert <input>')
  .description('Convert image format')
  .requiredOption('-t, --to <format>', 'Target format: jpg/png/webp')
  .option('-o, --output <file>', 'Output file')
  .option('-q, --quality <n>', 'Quality (1-100)', '85')
  .action(async (input, options) => {
    try {
      const inputPath = path.resolve(input);
      const ext = `.${options.to}`;
      const outputPath = options.output || input.replace(path.extname(input), ext);

      let pipeline = sharp(inputPath);
      const quality = parseInt(options.quality);

      if (options.to === 'jpg' || options.to === 'jpeg') {
        await pipeline.jpeg({ quality }).toFile(outputPath);
      } else if (options.to === 'png') {
        await pipeline.png({ quality }).toFile(outputPath);
      } else if (options.to === 'webp') {
        await pipeline.webp({ quality }).toFile(outputPath);
      }

      console.log(chalk.green(`✅ Converted: ${path.basename(outputPath)}`));
    } catch (error) {
      console.log(chalk.red(`❌ Error: ${error.message}`));
    }
  });

program.parse();
