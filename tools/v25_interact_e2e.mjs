// E2E interakcji (V25): celownik → laptop i notatka otwierają ten sam panel „module:debt”, Esc zwalnia: node tools/v25_interact_e2e.mjs <port>
import {chromium} from 'playwright';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(`http://localhost:${process.argv[2]||'8769'}/site/index.html`);
await p.waitForFunction(()=>window.biuro&&document.body.classList.contains('ready'),null,{timeout:240000});
const sleep=ms=>p.waitForTimeout(ms);
await p.evaluate(()=>window.biuro.VIEWS.upper());
const open=async(pose)=>{await p.evaluate(s=>Object.assign(window.biuro.player,s),pose);await sleep(500);
 await p.evaluate(()=>{window.biuro.world.refresh();return window.biuro.world.interact()});await sleep(500);
 return p.evaluate(()=>({panels:[...document.querySelectorAll('#v25-panel-root [data-panel]')].map(e=>e.dataset.panel),root:document.querySelector('#v25-panel-root')?.dataset.panel,ui:window.biuro.world.uiOpen}));};
const close=async()=>{await p.keyboard.press('Escape');await sleep(300);return p.evaluate(()=>({ui:window.biuro.world.uiOpen,root:document.querySelector('#v25-panel-root')?.dataset.panel||null}));};
console.log('laptop',await open({x:-7.2,z:22.4,feet:3.3,yaw:0,pitch:-0.65}));
await p.screenshot({path:'v25_panel_empty.png'});
console.log('esc',await close());
console.log('note',await open({x:-6.2,z:21.87,feet:3.3,yaw:-Math.PI/2,pitch:0.2}));
console.log('esc',await close());
console.log(errs);await b.close();
