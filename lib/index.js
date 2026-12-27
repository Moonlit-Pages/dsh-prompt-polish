/**
 * Host half of dsh-prompt-polish.
 *
 * Wiring only: config, one core operation shared by the HTTP route and the
 * agent tool, and the two registrations. The browser half lives in
 * `lib/client.js` and is served by the DSH client module loader.
 *
 * @module dsh-prompt-polish
 */

import { resolveConfig } from './config.js';
import { readRecentContext } from './context.js';
import { readNextStepWithModel } from './next-step-model.js';
import { optimizePrompt, OptimizeError } from './optimizer.js';
import { createAuthorize, createRoutes } from './routes.js';
import { createPolishTool } from './tool.js';

/** Keep in sync with package.json; preflight checks it. */
export const VERSION = '0.8.0';

/**
 * Resolve the model route for one request: an explicit config override wins,
 * then the calling session's selected model, then the profile default.
 *
 * @param {object} services - scoped Cordis context with `get()`.
 * @param {ReturnType<typeof resolveConfig>} config - validated config.
 * @param {string} [sessionId] - calling session.
 * @returns {{ provider: string, model: string }} route.
 */
function resolveRoute(services, config, sessionId) {
  if (config.provider !== '' && config.model !== '') {
    return { provider: config.provider, model: config.model };
  }

  if (sessionId !== undefined) {
    const agent = services.get('agents')?.get?.(sessionId);
    try {
      const selection = agent?.model?.current?.();
      if (typeof selection?.provider === 'string' && selection.provider !== ''
        && typeof selection?.model === 'string' && selection.model !== '') {
        return { provider: selection.provider, model: selection.model };
      }
    } catch {
      // A session without a readable selection falls through to the profile default.
    }
  }

  const fallback = services.get('agentDefaultModel')?.currentSelection?.();
  if (typeof fallback?.provider === 'string' && fallback.provider !== ''
    && typeof fallback?.model === 'string' && fallback.model !== '') {
    return { provider: fallback.provider, model: fallback.model };
  }

  throw new OptimizeError(
    'no-model',
    'No model is available for prompt optimization. Select a model in the composer, or set provider and model in the plugin config.',
    409,
  );
}

/**
 * Plugin entry.
 *
 * @param {object} ctx - Cordis context.
 * @param {unknown} [rawConfig] - loader row config.
 */
export function apply(ctx, rawConfig) {
  const config = resolveConfig(rawConfig);

  /** @param {object} scope - context with `llm`. */
  const runOptimize = async (scope, request) => {
    const includeContext = request.includeContext === true;
    if (includeContext) {
      const rounds = request.contextRounds ?? config.contextRounds;
      if (!Number.isInteger(rounds) || rounds < 1 || rounds > config.contextRoundsMax) {
        throw new OptimizeError(
          'invalid-context',
          `contextRounds must be an integer between 1 and ${config.contextRoundsMax}.`,
          400,
        );
      }
    }
    const context = includeContext
      ? await readRecentContext({
          sessionQuery: scope.get('sessionQuery'),
          sessionId: request.sessionId,
          rounds: request.contextRounds ?? config.contextRounds,
          maxChars: config.maxContextChars,
          maxMessageChars: config.maxContextMessageChars,
        })
      : null;

    return optimizePrompt({
      llm: scope.llm,
      route: resolveRoute(scope, config, request.sessionId),
      text: request.text,
      style: request.style,
      signal: request.signal,
      config,
      context,
      includeContext,
    });
  };

  ctx.inject(['webServer', 'llm'], (scope) => {
    scope.effect(() => {
      const routes = createRoutes({
        config,
        version: VERSION,
        logger: scope.logger,
        authorize: createAuthorize(() => scope.get('connection')),
        optimize: (request) => runOptimize(scope, request),
        nextStep: config.nextStep === true
          ? async ({ sessionId, refresh, allowModel }) => {
              let model = null;
              if (config.nextStepModel === true && allowModel !== false) {
                try {
                  model = {
                    llm: scope.llm,
                    route: resolveRoute(scope, config, sessionId),
                    config,
                  };
                } catch {
                  // Heuristics still work when the optional model route is missing.
                }
              }
              return readNextStepWithModel({
                sessionQuery: scope.get('sessionQuery'),
                sessionId,
                model,
                refresh: refresh === true,
              });
            }
          : undefined,
      });

      const disposers = [];
      for (const route of routes) {
        try {
          disposers.push(scope.webServer.register(route));
        } catch (error) {
          scope.logger?.error?.(
            `dsh-prompt-polish: route ${route.path} registration failed: ${String(error?.message ?? error)}`,
          );
        }
      }

      if (disposers.length === 0) {
        scope.logger?.error?.('dsh-prompt-polish: no HTTP routes registered; the composer button will report a network error');
      } else {
        scope.logger?.info?.(
          `dsh-prompt-polish: ${disposers.length}/${routes.length} HTTP route(s) registered`,
        );
      }

      return () => {
        for (const dispose of disposers) if (typeof dispose === 'function') dispose();
      };
    }, 'dsh-prompt-polish: HTTP routes');
  });

  ctx.inject(['tools', 'llm'], (scope) => {
    scope.effect(() => {
      const dispose = scope.tools.register(createPolishTool({
        optimize: (request) => runOptimize(scope, request),
      }));
      scope.logger?.info?.('dsh-prompt-polish: agent tool "polish_prompt" registered');
      return dispose;
    }, 'dsh-prompt-polish: polish_prompt tool');
  });
}
