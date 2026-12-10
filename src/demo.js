export const demoHar = {
  log: {
    version: '1.2',
    creator: { name: 'HarScope Demo', version: '1.0' },
    pages: [{ id: 'page_1', startedDateTime: '2026-12-10T10:00:00.000Z', title: 'Demo page', pageTimings: { onContentLoad: 420, onLoad: 980 } }],
    entries: [
      mk('page_1', 0, 'GET', 'https://app.example.com/', 'document', 200, 'text/html', 18000, 12000, { wait: 120, receive: 80 }, null, 'high'),
      mk('page_1', 80, 'GET', 'https://app.example.com/main.js', 'script', 200, 'application/javascript', 120000, 45000, { dns: 20, connect: 30, ssl: 25, wait: 60, receive: 120 }, 'https://app.example.com/', 'high'),
      mk('page_1', 90, 'GET', 'https://app.example.com/styles.css', 'stylesheet', 200, 'text/css', 24000, 8000, { dns: 10, connect: 20, wait: 40, receive: 30 }, 'https://app.example.com/', 'high'),
      mk('page_1', 120, 'GET', 'https://cdn.example.net/lib.js', 'script', 200, 'application/javascript', 80000, 30000, { dns: 60, connect: 40, ssl: 35, wait: 50, receive: 90 }, 'https://app.example.com/', 'medium'),
      mk('page_1', 130, 'GET', 'https://cdn.example.net/image.png', 'image', 200, 'image/png', 250000, 250000, { dns: 5, connect: 10, wait: 30, receive: 200 }, 'https://app.example.com/', 'low'),
      mk('page_1', 200, 'GET', 'https://api.example.com/data', 'xhr', 200, 'application/json', 15000, 5000, { dns: 40, connect: 30, ssl: 25, wait: 180, receive: 20 }, 'https://app.example.com/main.js', 'high'),
      mk('page_1', 260, 'GET', 'https://fonts.example.com/font.woff2', 'font', 200, 'font/woff2', 40000, 40000, { dns: 50, connect: 30, ssl: 30, wait: 40, receive: 60 }, 'https://app.example.com/styles.css', 'low'),
      mk('page_1', 300, 'GET', 'https://tracker.thirdparty.com/pixel.gif', 'image', 200, 'image/gif', 1200, 1200, { dns: 80, connect: 60, ssl: 50, wait: 100, receive: 10 }, 'https://app.example.com/', 'low'),
      mk('page_1', 320, 'GET', 'https://app.example.com/api/user', 'xhr', 404, 'application/json', 300, 300, { wait: 90, receive: 10 }, 'https://app.example.com/main.js', 'high'),
      mk('page_1', 400, 'GET', 'https://app.example.com/main.js', 'script', 304, 'application/javascript', 0, 120000, { wait: 20, receive: 5 }, 'https://app.example.com/', 'high')
    ]
  }
};

function mk(pageId, offset, method, url, type, status, mime, contentSize, transferSize, timings, initiator, priority) {
  const start = new Date('2026-12-10T10:00:00.000Z');
  start.setMilliseconds(start.getMilliseconds() + offset);
  const t = { blocked: 0, dns: 0, connect: 0, ssl: 0, send: 1, wait: 0, receive: 0, ...timings };
  const total = Object.values(t).reduce((a, b) => a + b, 0);
  return {
    pageref: pageId,
    startedDateTime: start.toISOString(),
    time: total,
    timings: t,
    request: { method, url, httpVersion: 'HTTP/2', headers: [], queryString: [], cookies: [], headersSize: 400, bodySize: 0 },
    response: {
      status, statusText: status === 200 ? 'OK' : (status === 304 ? 'Not Modified' : 'Not Found'),
      httpVersion: 'HTTP/2',
      headers: [{ name: 'content-type', value: mime }, { name: 'cache-control', value: type === 'document' ? 'no-cache' : 'max-age=3600' }],
      cookies: [],
      redirectURL: '',
      headersSize: 300,
      bodySize: transferSize,
      content: { size: contentSize, mimeType: mime, compression: contentSize - transferSize }
    },
    cache: {},
    serverIPAddress: '93.184.216.34',
    connection: '123',
    _resourceType: type,
    _priority: priority,
    _initiator: initiator,
    _fromCache: status === 304
  };
}