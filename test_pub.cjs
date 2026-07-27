const http = require('http');

async function test() {
  const reqData = JSON.stringify({
    email: 'elena.marchetti@research.org',
    password: 'Research2026!'
  });

  const req = http.request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/auth/login',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(reqData)
    }
  }, res => {
    let body = '';
    res.on('data', chunk => body += chunk);
    res.on('end', () => {
      const user = JSON.parse(body);
      console.log('Login result:', user);

      const userId = user.id || user.user?.id;
      const token = user.token || user.id;

      const headers = {
        'Content-Type': 'application/json',
        'x-user-id': userId,
        'Authorization': `Bearer ${token}`
      };

      const projectsReq = http.request({
        hostname: 'localhost',
        port: 3000,
        path: '/api/research/sync-state',
        method: 'GET',
        headers
      }, res2 => {
        let body2 = '';
        res2.on('data', chunk => body2 += chunk);
        res2.on('end', () => {
          const sync = JSON.parse(body2);
          console.log('Projects count:', sync.projects ? sync.projects.length : 0);
          console.log('Instruments count:', sync.instruments ? sync.instruments.length : 0);
          console.log('Versions count:', sync.instrumentVersions ? sync.instrumentVersions.length : 0);

          if (sync.projects && sync.projects.length > 0 && sync.instruments && sync.instruments.length > 0 && sync.instrumentVersions && sync.instrumentVersions.length > 0) {
            const proj = sync.projects[0];
            const inst = sync.instruments[0];
            const ver = sync.instrumentVersions[0];

            console.log('Testing publication create with:', { projId: proj.id, instId: inst.id, verId: ver.id });

            const pubData = JSON.stringify({
              projectId: proj.id,
              instrumentId: inst.id,
              instrumentVersionId: ver.id,
              title: 'Test Publication',
              description: 'Test',
              isDiscovery: true,
              mode: 'public',
              accessPolicy: 'public',
              publicDiscovery: { appearInDiscovery: true, category: 'Cognitive', tags: ['cognitive'] }
            });

            const pubHeaders = {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(pubData),
              'x-user-id': userId,
              'Authorization': `Bearer ${token}`
            };

            const pubReq = http.request({
              hostname: 'localhost',
              port: 3000,
              path: '/api/research/publications',
              method: 'POST',
              headers: pubHeaders
            }, res3 => {
              let body3 = '';
              res3.on('data', chunk => body3 += chunk);
              res3.on('end', () => {
                console.log('Publication create status:', res3.statusCode);
                console.log('Response body:', body3);
              });
            });
            pubReq.write(pubData);
            pubReq.end();
          } else {
            console.log('Sync data details:', {
              projects: sync.projects,
              instruments: sync.instruments,
              versions: sync.versions
            });
          }
        });
      });
      projectsReq.end();
    });
  });
  req.write(reqData);
  req.end();
}

test();
