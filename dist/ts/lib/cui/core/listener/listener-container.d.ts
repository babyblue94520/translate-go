export declare class ListenerContainer<Listener extends Function = Function> {
    private readonly listenerMap;
    private listeners;
    addListener(listener: Listener, target?: object): Listener;
    addOnceListener(listener: Listener, target?: object): Listener;
    removeListener(listener: Listener): void;
    removeAllListener(target: object): void;
    dispatch(...args: any[]): Promise<any[]>;
    dispatchIgnoreTarget(target: any, ...args: any[]): Promise<any[]>;
    count(): number;
    clear(): void;
    private mark;
    private clearMark;
}
