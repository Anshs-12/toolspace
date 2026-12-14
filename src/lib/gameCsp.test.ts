import { describe, expect, it } from 'vitest';
import { CSP, GAME_CSP } from '../csp';

const directive = (policy: string, name: string) =>
  policy.split('; ').find((d) => d.startsWith(`${name} `)) ?? '';

describe('the game page policy', () => {
  it('runs only its own scripts', () => {
    expect(directive(GAME_CSP, 'script-src')).toBe("script-src 'self'");
  });

  it('reaches nothing outside except its own socket and the analytics endpoint', () => {
    const connect = directive(GAME_CSP, 'connect-src');
    expect(connect).toContain('wss://toolspace.tech');
    expect(connect).toContain('https://gateway.umami.is');
    expect(connect).not.toContain('clarity');
  });

  it('records no sessions and loads no outside images', () => {
    expect(GAME_CSP).not.toContain('clarity');
    expect(directive(GAME_CSP, 'img-src')).toBe("img-src 'self'");
  });

  it('still asks for less than the rest of the site', () => {
    expect(CSP).toContain('clarity.ms');
    expect(GAME_CSP.length).toBeLessThan(CSP.length);
  });
});
