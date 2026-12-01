import {throttlePromise} from '../throttle';

const COOLDOWN_MS = 50;

interface IDeferred {
    promise: Promise<any>;
    resolve(value?: any): void;
    reject(reason?: any): void;
}

function createDeferred(): IDeferred {
    const deferred: Partial<IDeferred> = {};

    deferred.promise = new Promise((resolve, reject) => {
        deferred.resolve = resolve;
        deferred.reject = reject;
    });

    return deferred as IDeferred;
}

function delay(ms: number): Promise<void> {
    return new Promise((resolve) => {
        setTimeout(resolve, ms);
    });
}

describe('utils.throttlePromise', () => {
    let deferreds: Array<IDeferred>;
    let callCount: number;
    let throttled: (delayMs?: number) => Promise<any>;

    beforeEach(() => {
        deferreds = [];
        callCount = 0;
        throttled = throttlePromise(() => {
            callCount++;
            const deferred = createDeferred();

            deferreds.push(deferred);

            return deferred.promise;
        }, COOLDOWN_MS);
    });

    it('executes the first call immediately', (done) => {
        (async() => {
            const result = throttled();

            expect(callCount).toBe(1);

            deferreds[0].resolve('one');
            expect(await result).toBe('one');
        })().then(done, done.fail);
    });

    it('collapses calls received during an execution into a single follow-up', (done) => {
        (async() => {
            const first = throttled();
            const second = throttled();
            const third = throttled();

            expect(callCount).toBe(1);
            expect(second).toBe(third);

            deferreds[0].resolve('one');
            expect(await first).toBe('one');

            // The follow-up does not start until the cooldown has elapsed
            expect(callCount).toBe(1);
            await delay(COOLDOWN_MS * 2);
            expect(callCount).toBe(2);

            deferreds[1].resolve('two');
            expect(await second).toBe('two');
            expect(await third).toBe('two');
        })().then(done, done.fail);
    });

    it('waits for a slow execution to finish before starting the follow-up', (done) => {
        (async() => {
            const first = throttled();
            const second = throttled();

            // Cooldown elapses while the first execution is still running
            await delay(COOLDOWN_MS * 2);
            expect(callCount).toBe(1);

            deferreds[0].resolve('one');
            await first;
            await delay(0);
            expect(callCount).toBe(2);

            deferreds[1].resolve('two');
            expect(await second).toBe('two');
        })().then(done, done.fail);
    });

    it('executes immediately again when idle and cooled down', (done) => {
        (async() => {
            const first = throttled();

            deferreds[0].resolve('one');
            await first;
            await delay(COOLDOWN_MS * 2);

            const second = throttled();

            expect(callCount).toBe(2);

            deferreds[1].resolve('two');
            expect(await second).toBe('two');
        })().then(done, done.fail);
    });

    it('delays the first execution when called with a delay', (done) => {
        (async() => {
            const first = throttled(COOLDOWN_MS);
            const second = throttled();

            expect(callCount).toBe(0);
            expect(second).toBe(first);

            await delay(COOLDOWN_MS * 2);
            expect(callCount).toBe(1);

            deferreds[0].resolve('one');
            expect(await first).toBe('one');
            expect(await second).toBe('one');
        })().then(done, done.fail);
    });

    it('honors a call delay received during the cooldown', (done) => {
        (async() => {
            const first = throttled();

            await delay(COOLDOWN_MS / 2);
            const second = throttled(COOLDOWN_MS);

            deferreds[0].resolve('one');
            expect(await first).toBe('one');

            await delay(COOLDOWN_MS * 0.75);
            expect(callCount).toBe(1);

            await delay(COOLDOWN_MS);
            expect(callCount).toBe(2);

            deferreds[1].resolve('two');
            expect(await second).toBe('two');
        })().then(done, done.fail);
    });

    it('propagates a rejection to that cycle and recovers afterwards', (done) => {
        (async() => {
            const first = throttled();
            const second = throttled();
            let caught;

            deferreds[0].reject('oops');
            try {
                await first;
            } catch (error) {
                caught = error;
            }
            expect(caught).toBe('oops');

            await delay(COOLDOWN_MS * 2);
            expect(callCount).toBe(2);

            deferreds[1].resolve('two');
            expect(await second).toBe('two');
        })().then(done, done.fail);
    });

    describe('delayed notifications', () => {
        beforeEach(() => {
            jasmine.clock().install();
            jasmine.clock().mockDate();
            throttled = throttlePromise(() => Promise.resolve(++callCount), 1000);
        });

        afterEach(() => {
            jasmine.clock().uninstall();
        });

        it('keeps the pending deadline and queues newer notifications separately from searches', (done) => {
            (async() => {
                const first = throttled(1000);

                await Promise.resolve();
                jasmine.clock().tick(500);
                const second = throttled(1000);
                const search = throttled();

                expect(second).not.toBe(first);
                expect(search).toBe(first);

                jasmine.clock().tick(499);
                expect(callCount).toBe(0);
                jasmine.clock().tick(1);
                expect(await first).toBe(1);
                expect(await search).toBe(1);

                jasmine.clock().tick(999);
                expect(callCount).toBe(1);
                jasmine.clock().tick(1);
                expect(await second).toBe(2);
            })().then(done, done.fail);
        });

        it('continues reloading during a sustained notification stream', (done) => {
            (async() => {
                let next = throttled(1000);

                await Promise.resolve();
                for (let cycle = 0; cycle < 3; cycle++) {
                    let following: Promise<number>;

                    for (let notification = 0; notification < 3; notification++) {
                        jasmine.clock().tick(250);
                        following = throttled(1000);
                    }

                    jasmine.clock().tick(250);
                    expect(await next).toBe(cycle + 1);
                    expect(callCount).toBe(cycle + 1);
                    next = following;
                }

                jasmine.clock().tick(1000);
                expect(await next).toBe(4);
            })().then(done, done.fail);
        });

        it('runs a queued notification even when the pending reload fails', (done) => {
            (async() => {
                throttled = throttlePromise(() => {
                    callCount++;

                    return callCount === 1 ? Promise.reject('oops') : Promise.resolve(callCount);
                }, 1000);
                const first = throttled(1000);

                await Promise.resolve();
                jasmine.clock().tick(500);
                const second = throttled(1000);
                let caught;

                jasmine.clock().tick(500);
                try {
                    await first;
                } catch (error) {
                    caught = error;
                }
                expect(caught).toBe('oops');

                jasmine.clock().tick(1000);
                expect(await second).toBe(2);
            })().then(done, done.fail);
        });
    });
});
