// E2E modułu zadłużenia (V25): node tools/v25_debt_e2e.mjs <port>. Dane WYŁĄCZNIE syntetyczne („TEST Wierzyciel A”). Wolne bez GPU (kilka minut).
import {chromium} from 'playwright';
import fs from 'fs';
const launch=()=>chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const port=process.argv[2]||'8769';const url=`http://localhost:${port}/site/index.html`;
const errs=[];let fails=0;const ok=(c,m)=>{console.log((c?'OK  ':'FAIL')+' '+m);if(!c)fails++;};
const boot=async(ctx)=>{const p=await ctx.newPage({viewport:{width:640,height:480}});p.setDefaultTimeout(90000);p.on('pageerror',e=>errs.push(e.message));await p.goto(url,{timeout:240000});
 await p.waitForFunction(()=>window.biuro&&document.body.classList.contains('ready'),null,{timeout:240000});return p;};
const openDebt=async p=>{await p.evaluate(()=>{const B=window.biuro;B.VIEWS.upper();Object.assign(B.player,{x:-7.2,z:22.4,feet:3.3,yaw:0,pitch:-0.65});});await p.waitForTimeout(500);
 await p.evaluate(()=>{window.biuro.world.refresh();window.biuro.world.interact()});await p.waitForSelector('#v25-panel-root .dbt',{state:'attached',timeout:30000});};
const b=await launch();const ctx=await b.newContext({acceptDownloads:true});
let p=await boot(ctx);await openDebt(p);
ok(await p.locator('#v25-panel-root .dbt .row[data-id]').count()===0,'rejestr początkowo pusty');
// dodaj zobowiązanie (dane syntetyczne)
await p.click('[data-a=add]');
await p.fill('input[name=creditor]','TEST Wierzyciel A');await p.fill('input[name=initial]','1000');await p.fill('input[name=installment]','250');
await p.click('button[type=submit]');await p.waitForSelector('.dbt .row[data-id]');
ok(await p.locator('.dbt .row[data-id]').count()===1,'dodano zobowiązanie');
const txt=async()=>p.locator('#v25-panel-root').innerText();
ok(/1\s?000,00/.test(await txt()),'saldo 1000 widoczne');
// spłata 300
await p.click('[data-a=pay]');await p.fill('input[name=amount]','300');await p.click('button[type=submit]');await p.waitForFunction(()=>/700,00/.test(document.querySelector('#v25-panel-root').innerText),null,{timeout:60000}).catch(()=>{});
let t=await txt();ok(/700,00/.test(t),'saldo po spłacie 700');ok(/30,0\s?%/.test(t),'30% spłacone');
// persistence po odświeżeniu
await p.close();p=await boot(ctx);await openDebt(p);
t=await txt();ok(await p.locator('.dbt .row[data-id]').count()===1&&/700,00/.test(t),'dane po odświeżeniu (IndexedDB)');
// historia i eksport
await p.click('text=Historia płatności');await p.waitForTimeout(200);ok(/300,00/.test(await txt()),'historia pokazuje spłatę');
const [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-a=export]')]);
const path='/tmp/v25_backup_test.json';await dl.saveAs(path);const j=JSON.parse(fs.readFileSync(path,'utf8'));
ok(j.format==='barb-debt-backup'||!!j.format,'eksport JSON ('+j.format+')');
await p.screenshot({path:'v25_debt_hist.png'});await p.close();await ctx.close();
// nowy kontekst = pusty, import
const ctx2=await b.newContext({acceptDownloads:true});const p2=await boot(ctx2);await openDebt(p2);
ok(await p2.locator('.dbt .row[data-id]').count()===0,'świeży profil pusty');
await p2.setInputFiles('input[type=file][data-f=file]',path);await p2.waitForSelector('input[name=mode]',{state:'attached'});await p2.click('button[type=submit]');await p2.waitForFunction(()=>/700,00/.test(document.querySelector('#v25-panel-root').innerText),null,{timeout:60000}).catch(()=>{});
t=await p2.locator('#v25-panel-root').innerText();ok(await p2.locator('.dbt .row[data-id]').count()===1&&/700,00/.test(t),'import przywraca dane');
// ponowny import (scal) nie podwaja spłat
await p2.setInputFiles('input[type=file][data-f=file]',path);await p2.waitForTimeout(500);await p2.click('button[type=submit]');await p2.waitForTimeout(500);
t=await p2.locator('#v25-panel-root').innerText();ok(/700,00/.test(t)&&await p2.locator('.dbt .row[data-id]').count()===1,'ponowny import nie dubluje spłat');
await p2.screenshot({path:'v25_debt_main.png'});
console.log('errors',errs);console.log(fails?`FAILS ${fails}`:'ALL OK');await b.close();
