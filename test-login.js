const http = require('http');

function doPost(path, data, callback) {
  const payload = JSON.stringify(data);
  const req = http.request({
    hostname: 'localhost',
    port: 3000,
    path: path,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
  }, res => {
    let body = '';
    res.on('data', d => body += d);
    res.on('end', () => callback(res.statusCode, body));
  });
  req.on('error', e => callback(null, null, e.message));
  req.write(payload);
  req.end();
}

console.log('=== TEST 1: Login ===');
doPost('/api/auth/login', { email: 'admin@test.com', password: '123456' }, (status, body, err) => {
  if (err) { console.log('ERROR:', err); return; }
  try {
    const j = JSON.parse(body);
    console.log('Status:', status);
    console.log('Token:', j.data.token ? j.data.token.substring(0, 40) + '...' : 'NONE');
    console.log('User:', JSON.stringify(j.data.user));

    const token = j.data.token;
    const userId = j.data.user.id;

    console.log('\n=== TEST 2: Get Products (autenticado) ===');
    const req = http.request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/products?category=phone_new',
      method: 'GET',
      headers: { 'Authorization': `Bearer ${token}` }
    }, res => {
      let b = '';
      res.on('data', d => b += d);
      res.on('end', () => {
        try {
          const j2 = JSON.parse(b);
          console.log('Status:', res.statusCode);
          console.log('Products count:', j2.data.length);
          console.log('First product:', j2.data[0].name, '$' + j2.data[0].price);
        } catch (e) {
          console.log('Body:', b);
        }
      });
    });
    req.end();

  } catch (e) {
    console.log('Parse error:', e.message, 'Body:', body);
  }
});
