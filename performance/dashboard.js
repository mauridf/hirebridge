import http from 'k6/http';
import { check, sleep } from 'k6';

const TOKEN = __ENV.ACCESS_TOKEN;
const COMPANY_ID = __ENV.COMPANY_ID;

export const options = {
  stages: [
    { duration: '1m', target: 20 },
    { duration: '3m', target: 50 },
    { duration: '1m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<800'],
    http_req_failed: ['rate<0.005'],
  },
};

export default function () {
  const res = http.get(`http://localhost:5295/api/v1/companies/${COMPANY_ID}/dashboard`, {
    headers: { Authorization: `Bearer ${TOKEN}` },
  });
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(1);
}
