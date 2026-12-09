
const { Worker } = require('worker_threads');

class PoolExecution {
    constructor(size) {
        this.freeWorkers = [];
        this.queue = [];

        for (let i = 0; i < size; i++) {
            this.freeWorkers.push(new Worker('./node_exp/workers/worker.js'));
        }
    }

    runTask(data) {
        return new Promise((resolve, reject) => {
            const task = { data, resolve, reject };

            if (this.freeWorkers.length > 0) {
                this.execute(this.freeWorkers.pop(), task);
            } else {
                this.queue.push(task);
            }
        });
    }

    execute(worker, task) {
        const onMessage = (result) => {
            cleanup();
            task.resolve(result);

            if (this.queue.length > 0) {
                this.execute(worker, this.queue.shift());
            } else {
                this.freeWorkers.push(worker);
            }
        };

        const onError = (error) => {
            cleanup();
            task.reject(error);

            // Replace the failed worker
            const newWorker = new Worker('./node_exp/workers/worker.js');

            if (this.queue.length > 0) {
                this.execute(newWorker, this.queue.shift());
            } else {
                this.freeWorkers.push(newWorker);
            }
        };

        const cleanup = () => {
            worker.off('message', onMessage);
            worker.off('error', onError);
        };

        worker.on('message', onMessage);
        worker.on('error', onError);

        worker.postMessage(task.data);
    }

    async shutdown() {
    await Promise.all(
        this.freeWorkers.map(worker => worker.terminate())
    );

    this.freeWorkers = [];
    console.log("All workers terminated");
}
}

const pool = new PoolExecution(2);

async function main() {
    const tasks = [];

    for (let i = 1; i < 5; i++) {
        tasks.push(
            pool.runTask(i).then(res => {
                console.log(`Task ${i} result`, res);
            })
        );
    }

    await Promise.allSettled(tasks);

    await pool.shutdown();
}

main();
