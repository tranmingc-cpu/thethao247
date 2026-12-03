export function firstSuccess<T>(tasks: Promise<T>[]): Promise<T> {
    return new Promise<T>((resolve, reject) => {
        if (tasks.length === 0) {
            reject(new Error("không có nguồn nào"));
            return;
        }
        let pending = tasks.length;
        const errors: string[] = [];
        tasks.forEach((task, index) => {
            task.then(resolve, (error: unknown) => {
                errors[index] = error instanceof Error ? error.message : String(error);
                pending--;
                if (pending === 0) {
                    reject(new Error(errors.filter(Boolean).join("; ")));
                }
            });
        });
    });
}
