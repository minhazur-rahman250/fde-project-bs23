import { afterAll, beforeAll, beforeEach } from '@jest/globals';
import { TestApi } from './test-api.js';

/** Starts one API for a test file and empties it before each test. */
export function useApi(): () => TestApi {
  let api: TestApi;
  beforeAll(async () => {
    api = await TestApi.start();
  });
  beforeEach(() => api.reset());
  afterAll(() => api.stop());
  return () => api;
}
