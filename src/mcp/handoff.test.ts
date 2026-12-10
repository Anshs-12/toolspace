import { describe, expect, it } from 'vitest';
import { TOOLS, toolByName } from './tools';
import { HANDOFF_TOOLS, handoffTool } from './handoff';
import { mcpSection } from '../lib/md/siteFiles';

describe('handoff tools', () => {
  it('registers one for every tool whose work needs a secret', () => {
    const names = HANDOFF_TOOLS.map((t) => t.name);
    expect(names).toContain('password_generate');
    expect(names).toContain('jwt_verify');
    for (const name of names) expect(toolByName(name), name).toBeDefined();
  });

  it('publishes a schema with no arguments at all', () => {
    for (const tool of HANDOFF_TOOLS) {
      expect(tool.handoff).toBe(true);
      expect(tool.inputSchema).toMatchObject({ type: 'object', properties: {} });
    }
  });

  it('answers with the page link and does no work', () => {
    for (const tool of HANDOFF_TOOLS) {
      const result = tool.run({});
      expect(result.isError).toBeUndefined();
      expect(result.text).toContain('https://toolspace.tech/');
      expect(result.text).toContain('runs in the visitor');
      expect(result.text).toContain('not on this endpoint');
    }
  });

  it('never echoes a secret a caller sends anyway', () => {
    const secret = 'hunter2-super-secret-key';
    for (const tool of HANDOFF_TOOLS) {
      const result = tool.run({ secret, password: secret, key: secret, text: secret });
      expect(result.text).not.toContain(secret);
      expect(result.text).not.toContain('hunter2');
    }
  });

  it('takes the page it points at from the page registry', () => {
    const tool = handoffTool('password-generator', 'password_generate', 'Generate a password.', 'A password must not reach a server.');
    expect(tool.run({}).text).toContain('https://toolspace.tech/password-generator/');
    expect(tool.handoff).toBe(true);
  });

  it('is marked as a handoff in llms.txt', () => {
    const section = mcpSection();
    for (const tool of HANDOFF_TOOLS) expect(section, tool.name).toContain(`- ${tool.name}: `);
    expect(section).toContain('this tool only returns the link');
    expect(section).toContain('Handoff tools take no arguments');
  });
});

describe('the registry', () => {
  it('has unique names across every group', () => {
    expect(new Set(TOOLS.map((t) => t.name)).size).toBe(TOOLS.length);
  });

  it('still has the original nine tools', () => {
    const names = TOOLS.map((t) => t.name);
    for (const name of ['json_validate', 'json_format', 'json_convert', 'base64_encode', 'base64_decode', 'url_encode', 'url_decode', 'text_cleanup', 'timestamp_convert']) {
      expect(names).toContain(name);
    }
  });

  it('keeps every tool a name that reads as snake_case', () => {
    for (const tool of TOOLS) expect(tool.name, tool.name).toMatch(/^[a-z][a-z0-9_]*$/);
  });
});
