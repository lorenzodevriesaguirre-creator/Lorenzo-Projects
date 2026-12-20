export const page = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Meal analysis · Lorenzo</title>
<style>
*{box-sizing:border-box}body{margin:auto;max-width:520px;padding:calc(env(safe-area-inset-top) + 32px) 20px 72px;font:16px/1.45 system-ui;color:#ecf3ff;background:#08121f;--panel:#16263c;--sub:#adc0d8;--line:#2b405a}
@media(prefers-color-scheme:light){body{background:#f1f5fc;color:#122138;--panel:white;--sub:#465c78;--line:#d3deeb}}
h1,h2{font-size:25px;letter-spacing:-.6px;margin:0 0 18px}
small,p{display:block;color:var(--sub);font-size:14px}
textarea,input,button{width:100%;font:inherit;color:inherit;background:var(--panel);border:0;border-radius:14px;padding:14px;margin:4px 0}
textarea{resize:vertical}button{background:#2866da;font-weight:650;color:white;cursor:pointer}
button:disabled{opacity:.6}input[type=file]::file-selector-button{background:none;color:inherit;font:inherit;border:none;margin-right:12px;font-weight:600}
b{font-size:34px}section{margin-top:20px}label.portion{display:flex;align-items:center;gap:10px;border-top:1px solid var(--line);padding:8px 0}span{flex:1}input[type=number]{width:90px}#msg{color:inherit}#summary{margin-bottom:14px}
</style><main><h1>Meal analysis</h1>
<form><textarea rows="3" maxlength="1500" placeholder="Describe your meal, portions or restaurant…" aria-label="Meal description"></textarea>
<input type="file" accept="image/*" aria-label="Meal photo">
<input id="pin" type="password" inputmode="numeric" maxlength="10" placeholder="10-digit device code" aria-label="Device code">
<button>Estimate meal</button></form><p id="msg" role="status"></p>
<section hidden><h2></h2><div id="summary"></div><div id="items"></div><p id="note"></p></section>
<small>Text and photos go to Google Gemini on submission. Google may review free-tier inputs. This calculator is separate from your diary.</small>
<script src="/calculator.js"></script></main></html>`;
