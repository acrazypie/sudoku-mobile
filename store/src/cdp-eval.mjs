// node cdp-eval.mjs <port> "<expression>" — evaluates in the app WebView (first page), prints the JSON result
const [port, expr] = process.argv.slice(2);
const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const page = pages.find((p) => p.type === 'page') || pages[0];
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: expr, awaitPromise: true, returnByValue: true } }));
ws.addEventListener('message', (m) => {
  const d = JSON.parse(m.data);
  if (d.id !== 1) return;
  const r = d.result.result;
  console.log(d.result.exceptionDetails ? 'EXC ' + JSON.stringify(d.result.exceptionDetails.exception?.description) : JSON.stringify(r.value));
  ws.close();
  process.exit(0);
});
