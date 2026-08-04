const urls = ['http://localhost:5008/health', 'http://localhost:5008/api/docs', 'http://localhost:5100', 'http://localhost:5100/login'];
(async () => {
  for (const url of urls) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} returned ${response.status}`);
    console.log(`${response.status} ${url}`);
  }
  console.log('Runtime verification passed');
})().catch((error) => { console.error(error.message); process.exit(1); });
