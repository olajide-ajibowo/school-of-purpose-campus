import{n as e,r as t,t as n}from"./pdf.worker.min-DMiUk_0M.js";e.workerSrc=n;async function r(e,n){let r=await t({data:new Uint8Array(await e.arrayBuffer())}).promise,i=[];for(let e=1;e<=r.numPages;e++){let t=await(await r.getPage(e)).getTextContent(),a=``,o=``;for(let e of t.items)`str`in e&&(a+=e.str,e.hasEOL&&(o+=a+`
`,a=``));i.push((o+a).trim()),n(e,r.numPages)}return i.join(`

`)}export{r as extractPdfText};