import {build} from 'esbuild'
import {cp,mkdir,copyFile} from 'node:fs/promises'
await build({entryPoints:['src/app.js'],outfile:'game.js',format:'iife',bundle:true,charset:'utf8',target:'es2020',minify:true,legalComments:'none'})
await mkdir('dist/src',{recursive:true})
await Promise.all(['index.html','game.js','src/game.css','src/revival.css'].map(f=>copyFile(f,'dist/'+f)))
await cp('assets','dist/assets',{recursive:true})
console.log('Built static site in dist/')
