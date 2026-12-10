/**
 * Tools whose work must not happen on a server: anything that takes or makes a
 * secret. /mcp still registers them, so an agent can find them and knows where
 * the work happens, but tools/call only answers with the page that does the job
 * in the browser. The arguments are never read, never echoed and never logged.
 */
import { SITE_URL, pageById, type PageId } from '../site';
import type { ToolDefinition } from './kit';

/**
 * A tool that hands the work back to the page. Its published schema takes no
 * arguments at all, because an agent should not be putting a key or a password
 * in a request body; anything a caller sends anyway is ignored.
 */
export function handoffTool(page: PageId, name: string, description: string, why: string): ToolDefinition {
  const target = pageById(page);
  const url = `${SITE_URL}${target.path}`;
  return {
    name,
    title: target.name,
    description: `${description} Runs in the browser, not on this endpoint: this tool only returns the link.`,
    handoff: true,
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    run() {
      return {
        text:
          `${target.name} runs in the visitor's browser, not on this endpoint. ${why} ` +
          `Open ${url} to do it there. Nothing you sent with this call was read, used or stored.`,
      };
    },
  };
}

export const HANDOFF_TOOLS: ToolDefinition[] = [
  handoffTool(
    'password-generator',
    'password_generate',
    'Generate a strong random password. This endpoint never makes or returns one.',
    'A password must never be sent to a server, so it is generated on the device and never leaves it.',
  ),
  handoffTool(
    'jwt-decoder',
    'jwt_verify',
    'Check a JWT signature and expiry. This endpoint never takes the key.',
    'Checking a signature needs the key or secret the token was signed with, and that must not be sent to a server.',
  ),
];
