import http from 'k6/http';
import { check, sleep } from 'k6';

const TOKEN = __ENV.ACCESS_TOKEN;

export const options = {
  stages: [
    { duration: '1m', target: 20 },
    { duration: '3m', target: 50 },
    { duration: '1m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.001'],
  },
};

export default function () {
  const res = http.post('http://localhost:5295/api/v1/jobs/' + __ENV.JOB_ID + '/applications', JSON.stringify({
    resumeId: null,
    coverLetter: 'Candidatura de teste de performance.',
    consentApplication: true,
    consentTalentPool: false,
    source: 'direct',
  }), {
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
  });
  check(res, {
    'status is 201 or 409': (r) => r.status === 201 || r.status === 409,
  });
  sleep(1);
}
