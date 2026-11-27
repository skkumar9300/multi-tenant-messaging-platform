
import { describe, expect, it } from 'vitest';
import { createCursor, readCursor } from '../app/lib/cursor';

describe('cursor pagination helpers', () => {

    it('creates and reads a valid cursor', () => {
        const cursor = createCursor(
            '2026-10-16 08:30:00.000000',
            'msg_123'
        );

        expect(readCursor(cursor)).toEqual({
            createdAt: '2026-10-16 08:30:00.000000',
            id: 'msg_123'
        });
    });

    it('rejects an invalid cursor', () => {
        expect(() => readCursor('not-a-valid-cursor'))
            .toThrow('Invalid pagination cursor');
    });

    it('returns null when cursor is missing', () => {
        expect(readCursor(null)).toBeNull();
    });

    it('rejects a cursor with missing message ID', () => {
        const cursor = createCursor(
            '2026-10-16 08:30:00.000000',
            undefined
        );

        expect(() => readCursor(cursor))
            .toThrow('Invalid pagination cursor');
    });

});
