export declare class EventListenerContainer<Event extends string | number = string, Listener extends Function = Function> {
    private readonly eventListeners;
    addListener(event: Event, listener: Listener, target?: object): Listener;
    addOnceListener(event: Event, listener: Listener, target?: object): Listener;
    removeListener(event: Event, listener: Listener): Listener;
    removeAllEventListener(event: Event): void;
    removeAllListener(target: object): void;
    dispatch(name: Event, ...args: any[]): Promise<any[]>;
    count(name: Event): number;
    clear(): void;
}
