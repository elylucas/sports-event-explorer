import {
  INestApplication,
  UnprocessableEntityException,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../../server/src/app/app.module';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

describe('Server E2E', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        exceptionFactory: (errors) => new UnprocessableEntityException(errors),
      })
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api returns health check', async () => {
    const res = await request(app.getHttpServer()).get('/api');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: 'Hello API' });
  });

  describe('GET /api/events', () => {
    it('returns a paginated response shape', async () => {
      const res = await request(app.getHttpServer()).get('/api/events');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.meta).toMatchObject({
        total: expect.any(Number),
        page: expect.any(Number),
        pageSize: expect.any(Number),
        totalPages: expect.any(Number),
      });
    });

    it('status=live filter returns only live events', async () => {
      const res = await request(app.getHttpServer()).get(
        '/api/events?status=live'
      );
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThan(0);
      expect(
        res.body.data.every((e: { status: string }) => e.status === 'live')
      ).toBe(true);
    });

    it('live events include a liveStats object', async () => {
      const res = await request(app.getHttpServer()).get(
        '/api/events?status=live'
      );
      expect(res.status).toBe(200);
      expect(
        res.body.data.every((e: { liveStats: unknown }) => e.liveStats != null)
      ).toBe(true);
    });

    it('sport filter returns only matching events', async () => {
      const sportsRes = await request(app.getHttpServer()).get('/api/sports');
      const firstSport: string = sportsRes.body.sports[0];

      const res = await request(app.getHttpServer()).get(
        `/api/events?sport=${encodeURIComponent(firstSport)}`
      );
      expect(res.status).toBe(200);
      expect(
        res.body.data.every(
          (e: { sport: string }) =>
            e.sport.toLowerCase() === firstSport.toLowerCase()
        )
      ).toBe(true);
    });

    it('title filter returns events with matching substring', async () => {
      const res = await request(app.getHttpServer()).get(
        '/api/events?title=championship'
      );
      expect(res.status).toBe(200);
      expect(
        res.body.data.every((e: { title: string }) =>
          e.title.toLowerCase().includes('championship')
        )
      ).toBe(true);
    });

    it('pagination limits response to pageSize and reports correct meta', async () => {
      const res = await request(app.getHttpServer()).get(
        '/api/events?page=1&pageSize=3'
      );
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeLessThanOrEqual(3);
      expect(res.body.meta.pageSize).toBe(3);
      expect(res.body.meta.page).toBe(1);
    });

    it('invalid status returns 422', async () => {
      const res = await request(app.getHttpServer()).get(
        '/api/events?status=invalid'
      );
      expect(res.status).toBe(422);
    });
  });

  describe('GET /api/events/:id', () => {
    it('returns the event for a valid id', async () => {
      const res = await request(app.getHttpServer()).get(
        '/api/events/evt-0001'
      );
      expect(res.status).toBe(200);
      expect(res.body.id).toBe('evt-0001');
    });

    it('a live event includes liveStats', async () => {
      // evt-0003 is live in the data file
      const res = await request(app.getHttpServer()).get(
        '/api/events/evt-0003'
      );
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('live');
      expect(res.body.liveStats).toBeDefined();
    });

    it('returns 404 for an unknown id', async () => {
      const res = await request(app.getHttpServer()).get(
        '/api/events/not-a-real-id'
      );
      expect(res.status).toBe(404);
    });
  });

  describe('GET /api/sports', () => {
    it('returns { sports: string[] }', async () => {
      const res = await request(app.getHttpServer()).get('/api/sports');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.sports)).toBe(true);
    });

    it('sports array is non-empty and sorted alphabetically', async () => {
      const res = await request(app.getHttpServer()).get('/api/sports');
      const sports: string[] = res.body.sports;
      expect(sports.length).toBeGreaterThan(0);
      expect(sports).toEqual([...sports].sort());
    });
  });
});
