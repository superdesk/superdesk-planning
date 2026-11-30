/**
 * Wraps a promise returning function so bursts of calls are collapsed.
 *
 * The first call executes `fn` immediately, unless the call passes `delayMs`, in which
 * case execution starts after that delay. Calls received while an execution is pending,
 * in progress, or before `cooldownMs` has elapsed since that execution started, share
 * a single follow-up execution and all receive its result. Executions never overlap.
 *
 * Not replaceable with `lodash.throttle`: that one measures its window in wall
 * clock time only, so it fires the trailing call even if the previous async
 * execution is still running (executions would overlap), and callers inside
 * the window get the result of the execution that started before their call
 * rather than one that reflects it.
 */
export function throttlePromise<T>(
    fn: () => Promise<T>,
    cooldownMs: number
): (delayMs?: number) => Promise<T> {
    let pending: Promise<T> | null = null;

    // Resolves once the current execution has finished and its cooldown has elapsed
    let gate: Promise<void> | null = null;
    let pendingNotBefore = 0;

    function wait(ms: number): Promise<void> {
        return new Promise<void>((resolve) => {
            setTimeout(resolve, ms);
        });
    }

    function execute(): Promise<T> {
        const result = fn();

        gate = Promise.all([result.catch(() => null), wait(cooldownMs)]).then(() => {
            gate = null;
        });

        return result;
    }

    function waitUntilPendingIsReady(): Promise<void> {
        const remainingMs = pendingNotBefore - Date.now();

        return remainingMs <= 0
            ? Promise.resolve()
            : wait(remainingMs).then(waitUntilPendingIsReady);
    }

    return (delayMs: number = 0) => {
        if (pending != null) {
            pendingNotBefore = Math.max(pendingNotBefore, Date.now() + delayMs);

            return pending;
        }

        if (gate == null) {
            if (delayMs <= 0) {
                return execute();
            }
        }

        pendingNotBefore = Date.now() + delayMs;
        const currentGate = gate ?? Promise.resolve();

        pending = currentGate.then(waitUntilPendingIsReady).then(() => {
            pending = null;
            pendingNotBefore = 0;

            return execute();
        });

        return pending;
    };
}
