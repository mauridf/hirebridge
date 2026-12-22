import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '1m', target: 50 },
    { duration: '3m', target: 200 },
    { duration: '1m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<400'],
    http_req_failed: ['rate<0.001'],
  },
};

export default function () {
  const res = http.get('http://localhost:5295/api/v1/search/jobs?q=backend&page=1&pageSize=20');
  check(res, {
    'status is 200': (r) => r.status === 200,
    'p95 < 400ms': (r) => r.timings.duration < 400,
  });
  sleep(1);
}
