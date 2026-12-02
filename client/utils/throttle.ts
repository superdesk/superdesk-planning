/**
 * Wraps a promise returning function so bursts of calls are collapsed.
 *
 * The first call executes `fn` immediately, unless the call passes `delayMs`, in which
 * case execution starts after that delay. A pending execution's deadline stays fixed:
 * calls whose delay fits that deadline share its result, while newer delayed calls
 * share a follow-up execution. The follow-up's deadline is fixed when the pending
 * execution starts. Executions never overlap or start within `cooldownMs` of each other.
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
    interface IPendingExecution {
        notBefore: number;
        promise: Promise<T>;
    }

    let pending: IPendingExecution | null = null;
    let trailing: IPendingExecution | null = null;

    // Resolves once the current execution has finished and its cooldown has elapsed
    let gate: Promise<void> | null = null;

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

    function schedule(notBefore: number, previous: Promise<unknown>): IPendingExecution {
        const execution: IPendingExecution = {
            notBefore: notBefore,
            promise: previous.then(() => {
                const remainingMs = execution.notBefore - Date.now();

                return remainingMs <= 0 ? Promise.resolve() : wait(remainingMs);
            }).then(() => {
                pending = trailing;
                trailing = null;

                return execute();
            }),
        };

        return execution;
    }

    return (delayMs: number = 0) => {
        const notBefore = Date.now() + delayMs;

        if (pending != null) {
            if (delayMs <= 0 || notBefore <= pending.notBefore) {
                return pending.promise;
            }

            if (trailing == null) {
                trailing = schedule(notBefore, pending.promise.then(() => gate, () => gate));
            } else {
                trailing.notBefore = Math.max(trailing.notBefore, notBefore);
            }

            return trailing.promise;
        }

        if (gate == null) {
            if (delayMs <= 0) {
                return execute();
            }
        }

        pending = schedule(notBefore, gate ?? Promise.resolve());

        return pending.promise;
    };
}
