import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
mkdirSync('docs',{recursive:true})
await build({entryPoints:['src/app.js'],bundle:true,outfile:'docs/app.js',format:'iife',target:'es2020',minify:true,sourcemap:false,legalComments:'none'})
for(const f of ['index.html','style.css','mark.svg'])copyFileSync('src/'+f,'docs/'+f)
writeFileSync('docs/.nojekyll','')
writeFileSync('docs/licenses.txt',['ml-matrix','jstat','ml-array-max','ml-array-min','ml-array-rescale','is-any-array'].map(n=>n+'\n'+readFileSync('node_modules/'+n+'/LICENSE','utf8')).join('\n\n'))
writeFileSync('docs/style.css',['style','a','d'].map(x=>readFileSync('src/'+x+'.css','utf8')).join('\n'))
