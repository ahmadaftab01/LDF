const fs=require('fs'),f='public/index.html';
fs.writeFileSync(f,fs.readFileSync(f,'utf8').replaceAll('__URL__',process.env.URL||''));
