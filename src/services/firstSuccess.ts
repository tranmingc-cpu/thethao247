export function firstSuccess<T>(tasks: Promise<T>[]): Promise<T> {
    // Chạy song song nhiều nguồn, lấy kết quả của nguồn nào xong trước (và thành công).
    // Nếu tất cả đều lỗi thì báo gộp lỗi của các nguồn.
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
