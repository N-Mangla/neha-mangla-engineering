import { spawn } from "node:child_process";
const { chromium } = await import(process.env.PW_MODULE);
import sharp from "sharp";
import { randomBytes, createCipheriv, publicEncrypt, constants } from "node:crypto";

const publicKey = "-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAkvB3gdzR8sqNSZ0+z/AH\n+n6JOXjdMBG60KuSV/xfUC0YOaxtzVw69otkM4fdQT8f4Co7rfQibnaI3Pq+IW5B\nP8dscDrYJmzojztUmegWdYbMLpheZ6zOCxRMyvmgFAzIrC0IK3rkqfR5f5IH6Ttk\n+4FpgcB+PnbQmPFD2BE1MNuFCjPVtPsFnDws3gN+rCVk9JS1Gnv4Sb+jXzVKYbMX\nM5XIqsRJfngf7gIA5XtjRTurTfx4z0Q9ICqEGCmXPyjAaxCYbsMp1QpHg/iIWiZs\nR1cQdfuC7q5Z6PHl2IqcwZSWwd/RwbvgLtW2L0ZYomknnyRTyGeN81GIkncMqLYW\nKQIDAQAB\n-----END PUBLIC KEY-----\n";
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3108"], { stdio: "inherit" });
const base = "http://127.0.0.1:3108";
let browser;
async function encryptScreenshot(name, bytes, width) {
  const jpeg = await sharp(bytes).resize({ width, withoutEnlargement: true }).jpeg({ quality: 50 }).toBuffer();
  const key = randomBytes(32), iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const content = Buffer.concat([cipher.update(jpeg), cipher.final()]);
  const wrapped = publicEncrypt({key: publicKey, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: "sha256"}, key);
  const payload=Buffer.concat([wrapped,iv,cipher.getAuthTag(),content]).toString("base64");
  const chunks=payload.match(/.{1,8000}/g);
  for(let i=0;i<chunks.length;i++) console.log("QA_ENCRYPTED|"+name+"|"+i+"|"+chunks.length+"|"+chunks[i]);
}
try {
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(base)).ok) break; } catch {}
    if (i === 99) throw new Error("server did not start");
    await new Promise(r => setTimeout(r, 250));
  }
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || undefined });
  let issues = [];
  for (const [width,height] of [[1366,900],[1024,768],[768,900],[390,844],[320,800]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    page.on("pageerror", e => issues.push(width + " pageerror: " + e.message));
    const response = await page.goto(base, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const info = await page.evaluate(() => {
      const rect = el => {const r=el.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height),right:Math.round(r.right),bottom:Math.round(r.bottom)}};
      return {
        viewport: innerWidth, scrollWidth: document.documentElement.scrollWidth,
        hero: rect(document.querySelector(".hero")),
        heading: rect(document.querySelector("#hero-title")),
        cards: [...document.querySelectorAll(".project-card")].map(c => {
          const v=c.querySelector(".project-card__visual"), w=c.querySelector(".product-window");
          const cr=c.getBoundingClientRect(),vr=v.getBoundingClientRect(),wr=w.getBoundingClientRect();
          return {title:c.querySelector("h3").textContent,card:rect(c),visual:rect(v),preview:rect(w),
            clipped:wr.left<vr.left-2||wr.right>vr.right+2||wr.top<vr.top-2||wr.bottom>vr.bottom+2,
            cardOverflow:cr.left<-1||cr.right>innerWidth+1,
            link:c.getAttribute("href"),
            textOverflow:[...c.querySelectorAll("h3,.project-card__summary,.project-card__meta,.project-card__expectation,.tag-list")].some(e=>e.scrollWidth>e.clientWidth+2)
          }
        })
      };
    });
    console.log("QA_METRICS|"+width+"|"+JSON.stringify(info));
    if (!response?.ok()) issues.push(width+" status "+response?.status());
    if (info.scrollWidth>width+1) issues.push(width+" document overflow");
    for(const c of info.cards) if(c.clipped||c.cardOverflow||c.textOverflow) issues.push(width+" "+c.title+" geometry "+JSON.stringify({clipped:c.clipped,cardOverflow:c.cardOverflow,textOverflow:c.textOverflow}));
    if(width===1366) {
      await encryptScreenshot("desktop-hero", await page.screenshot({type:"png"}), 1100);
      await encryptScreenshot("desktop-work", await page.locator(".work").screenshot({type:"png"}), 1000);
      await encryptScreenshot("desktop-about", await page.locator("#about").screenshot({type:"png"}), 1000);
      for(const slug of ["workforce-calendar","custom-metrics-import","coaching-effectiveness"]) {
        const link=page.locator('a.project-card[href="/work/'+slug+'"]');
        await link.focus();
        await page.keyboard.press("Enter");
        await page.waitForURL("**/work/"+slug);
        const h=await page.locator("h1").count();
        if(!h) issues.push("Navigation failed: "+slug);
        console.log("QA_NAVIGATION|"+slug+"|"+page.url()+"|"+h);
        await page.goto(base,{waitUntil:"networkidle"});
      }
    }
    if(width===768) {
      await encryptScreenshot("tablet-work", await page.locator(".project-card").first().screenshot({type:"png"}), 760);
    }
    if(width===390) {
      await encryptScreenshot("mobile-hero", await page.screenshot({type:"png"}), 390);
      await encryptScreenshot("mobile-work", await page.locator(".project-card").first().screenshot({type:"png"}), 390);
    }
    if(width===320) {
      await encryptScreenshot("small-mobile-work", await page.locator(".project-card").nth(1).screenshot({type:"png"}), 320);
    }
    await page.close();
  }
  console.log("QA_ISSUES|"+JSON.stringify(issues));
  if(issues.length) process.exitCode=1;
} finally { await browser?.close(); server.kill("SIGTERM"); }
