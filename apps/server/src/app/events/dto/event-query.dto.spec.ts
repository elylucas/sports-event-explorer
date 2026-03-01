import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { EventQueryDto } from './event-query.dto';

async function validateDto(plain: Record<string, unknown>) {
  const dto = plainToInstance(EventQueryDto, plain);
  return { dto, errors: await validate(dto) };
}

function errorFor(errors: Awaited<ReturnType<typeof validate>>, property: string) {
  return errors.find((e) => e.property === property);
}

describe('EventQueryDto', () => {
  describe('status', () => {
    it.each(['upcoming', 'live', 'completed'])('accepts valid status "%s"', async (status) => {
      const { errors } = await validateDto({ status });
      expect(errors).toHaveLength(0);
    });

    it('rejects an unrecognised status value', async () => {
      const { errors } = await validateDto({ status: 'invalid' });
      const err = errorFor(errors, 'status');
      expect(err).toBeDefined();
      expect(err?.constraints?.['isIn']).toContain('upcoming, live, completed');
    });

    it('rejects an empty string status', async () => {
      const { errors } = await validateDto({ status: '' });
      expect(errorFor(errors, 'status')).toBeDefined();
    });

    it('is optional — omitting it produces no error', async () => {
      const { errors } = await validateDto({});
      expect(errorFor(errors, 'status')).toBeUndefined();
    });
  });

  describe('sport', () => {
    it('accepts a valid sport string', async () => {
      const { errors } = await validateDto({ sport: 'Wrestling' });
      expect(errors).toHaveLength(0);
    });

    it('is optional — omitting it produces no error', async () => {
      const { errors } = await validateDto({});
      expect(errorFor(errors, 'sport')).toBeUndefined();
    });

    it('rejects a numeric sport value', async () => {
      const { errors } = await validateDto({ sport: 42 });
      expect(errorFor(errors, 'sport')).toBeDefined();
    });
  });

  describe('title', () => {
    it('accepts a valid title string', async () => {
      const { errors } = await validateDto({ title: 'championship' });
      expect(errors).toHaveLength(0);
    });

    it('is optional — omitting it produces no error', async () => {
      const { errors } = await validateDto({});
      expect(errorFor(errors, 'title')).toBeUndefined();
    });

    it('rejects a numeric title value', async () => {
      const { errors } = await validateDto({ title: 123 });
      expect(errorFor(errors, 'title')).toBeDefined();
    });
  });

  describe('page', () => {
    it('accepts a positive integer', async () => {
      const { errors } = await validateDto({ page: '3' });
      expect(errors).toHaveLength(0);
    });

    it('coerces a numeric string to a number', async () => {
      const { dto } = await validateDto({ page: '5' });
      expect(dto.page).toBe(5);
    });

    it('is optional — omitting it produces no error', async () => {
      const { errors } = await validateDto({});
      expect(errorFor(errors, 'page')).toBeUndefined();
    });

    it('rejects page = 0', async () => {
      const { errors } = await validateDto({ page: '0' });
      expect(errorFor(errors, 'page')).toBeDefined();
    });

    it('rejects a negative page', async () => {
      const { errors } = await validateDto({ page: '-1' });
      expect(errorFor(errors, 'page')).toBeDefined();
    });

    it('rejects a non-numeric string', async () => {
      const { errors } = await validateDto({ page: 'abc' });
      expect(errorFor(errors, 'page')).toBeDefined();
    });

    it('rejects a float', async () => {
      const { errors } = await validateDto({ page: '1.5' });
      expect(errorFor(errors, 'page')).toBeDefined();
    });
  });

  describe('pageSize', () => {
    it('accepts a positive integer', async () => {
      const { errors } = await validateDto({ pageSize: '10' });
      expect(errors).toHaveLength(0);
    });

    it('coerces a numeric string to a number', async () => {
      const { dto } = await validateDto({ pageSize: '25' });
      expect(dto.pageSize).toBe(25);
    });

    it('is optional — omitting it produces no error', async () => {
      const { errors } = await validateDto({});
      expect(errorFor(errors, 'pageSize')).toBeUndefined();
    });

    it('rejects pageSize = 0', async () => {
      const { errors } = await validateDto({ pageSize: '0' });
      expect(errorFor(errors, 'pageSize')).toBeDefined();
    });

    it('rejects a negative pageSize', async () => {
      const { errors } = await validateDto({ pageSize: '-5' });
      expect(errorFor(errors, 'pageSize')).toBeDefined();
    });

    it('rejects a float', async () => {
      const { errors } = await validateDto({ pageSize: '2.5' });
      expect(errorFor(errors, 'pageSize')).toBeDefined();
    });
  });

  describe('full valid query', () => {
    it('accepts all fields together with no errors', async () => {
      const { errors } = await validateDto({
        sport: 'Wrestling',
        status: 'live',
        title: 'Championship',
        page: '2',
        pageSize: '10',
      });
      expect(errors).toHaveLength(0);
    });

    it('reports errors for every invalid field simultaneously', async () => {
      const { errors } = await validateDto({
        status: 'bad',
        page: '0',
        pageSize: '-1',
      });

      expect(errorFor(errors, 'status')).toBeDefined();
      expect(errorFor(errors, 'page')).toBeDefined();
      expect(errorFor(errors, 'pageSize')).toBeDefined();
    });
  });
});
